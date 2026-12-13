import { examCovers, type CoverImage } from "./exam-covers.js";
import { publicCatalog } from "./public-catalog.js";
import { randomUUID } from "node:crypto";
import { Body, Controller, Get, Param, Post, Req } from "@nestjs/common";
import { db } from "./database.js";
import { fail } from "./api-error.js";
import { requireIdentity } from "./session.js";
import { ATTEMPT_FIELDS, closed, owned, view, type Attempt } from "./exam.js";
import { ELIGIBLE } from "./practice-eligibility.js";
import { BLUEPRINT_KEY, blueprintForSource, MAX_EDITION_QUESTIONS } from "./exam-blueprint.js";
import { trackParam } from "./tracks.js";
import type { ApiRequest } from "./http-request.js";

// Prova completa da edição (SIM-1, ADR-014): as objetivas publicadas de uma
// prova oficial, na ordem original, com o tempo da prova. Usa a mesma
// tentativa do treino parcial; só a seleção e o prazo são próprios. Tempo e
// tamanho vêm do formato da edição (exam_blueprint, ADR-017); edição sem
// formato cadastrado não é oferecida.

const UUID = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
/**
 * Duração das provas do ENADE de 2004 a 2026: quatro horas. Mantida no topo da
 * listagem por compatibilidade; o tempo de cada edição vem do formato dela.
 */
export const EDITION_MINUTES = 240;
/** Abaixo disso não vale como prova: a edição não é oferecida (2008 tem 16 de Computação). */
export const MIN_OBJECTIVES = 10;

type Edition = {
  id: string; year: number; modality: string; title: string; officialUrl: string;
  examFamily: string;
  /** Trilha da família e do curso da prova (ADR-018). */
  track: string | null;
  minutes: number; questionCount: number | null;
  objectives: number; general: number; discursive: number; numbers: number[];
};

/** Números de 1 ao maior publicado que não estão publicados (anuladas ou pendentes). */
export function missingNumbers(numbers: number[]) {
  const present = new Set(numbers);
  return Array.from({ length: Math.max(0, ...numbers) }, (_, i) => i + 1).filter((n) => !present.has(n));
}

async function editions(track: string | null): Promise<Edition[]> {
  return (await db.query<Edition>(
    `WITH eligible AS (${ELIGIBLE})
     SELECT s.id,s.year,s.modality,s.title,s.official_url AS "officialUrl",s.exam_family_id AS "examFamily",
       t.id AS track,b.minutes,b.question_count AS "questionCount",
       count(*)::int AS objectives,count(*) FILTER (WHERE e.topic='Formação Geral')::int AS general,
       (SELECT count(*)::int FROM discursive_question d WHERE d.exam_source_id=s.id) AS discursive,
       array_agg(e.source_question_number ORDER BY e.source_question_number) AS numbers
     FROM eligible e JOIN source_document s ON s.id=e.exam_source_id
     LEFT JOIN exam_track t ON t.exam_family_id=s.exam_family_id AND t.course_slug=s.course_slug
     CROSS JOIN LATERAL exam_blueprint_for(${BLUEPRINT_KEY}) b
     WHERE e.origin='OFFICIAL' AND ($2::text IS NULL OR t.id=$2)
     GROUP BY s.id,t.id,b.minutes,b.question_count HAVING count(*) >= $1
     ORDER BY s.year DESC,s.modality`, [MIN_OBJECTIVES, track],
  )).rows;
}

type LastResult = { attemptId: string; correct: number; total: number; finishedAt: string };

/** Última prova finalizada pela pessoa em cada edição, para mostrar no cartão. */
async function lastResults(owner: string): Promise<Map<string, LastResult>> {
  const rows = (await db.query<LastResult & { source: string }>(
    `SELECT DISTINCT ON (exam_source_id) exam_source_id AS source,id AS "attemptId",
       (summary->>'correct')::int AS correct,(summary->>'total')::int AS total,finished_at AS "finishedAt"
     FROM practice_attempt WHERE owner_id=$1 AND kind='EDITION' AND state='COMPLETED'
     ORDER BY exam_source_id,finished_at DESC,id DESC`, [owner],
  )).rows;
  return new Map(rows.map(({ source, ...result }) => [source, result]));
}

/** Só a folha de rosto de edições públicas. Algumas provas começam na questão 1. */
async function titlePages(track: string | null) {
  const pages = new Map<string, CoverImage>();
  const [catalog, covers] = await Promise.all([publicCatalog(), examCovers()]);
  for (const course of catalog.tracks) {
    if (track && track !== course.id) continue;
    for (const exam of course.editions) {
      const cover = covers.byExam.get(exam.examSha256);
      if (cover?.titlePage && cover.images[0]) pages.set(exam.sourceId, cover.images[0]);
    }
  }
  return pages;
}

@Controller("api/editions")
export class EditionExamController {
  @Get() async list(@Req() req: ApiRequest) {
    const user = await requireIdentity(req);
    const track = await trackParam(req.query?.track);
    const [last, available, pages] = await Promise.all([
      lastResults(user.id), editions(track), titlePages(track).catch(() => null),
    ]);
    return {
      minutes: EDITION_MINUTES,
      editions: available.map(({ numbers, ...edition }) => ({
        ...edition,
        cover: pages?.get(edition.id) ?? null,
        // Caderno compartilhado tem questões de outros cursos: lacunas não dizem nada.
        missing: edition.modality === "COMUM" ? [] : missingNumbers(numbers),
        lastResult: last.get(edition.id) ?? null,
      })),
    };
  }

  @Post(":source/attempts") async start(@Req() req: ApiRequest, @Param("source") source: string, @Body() body: unknown) {
    await requireIdentity(req);
    const data = closed(body, ["requestId"]);
    if (!UUID.test(source) || typeof data.requestId !== "string" || !UUID.test(data.requestId))
      fail("Prova ou solicitação inválida.", 400);
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      const user = await requireIdentity(req, client, true);
      await client.query("SELECT id FROM study_identity WHERE id=$1 FOR UPDATE", [user.id]);
      // Repetição da mesma solicitação devolve a mesma prova.
      const previous = (await client.query<Attempt>(
        `SELECT ${ATTEMPT_FIELDS} FROM practice_attempt p WHERE p.owner_id=$1 AND p.request_id=$2`, [user.id, data.requestId],
      )).rows[0];
      if (previous) {
        if (previous.kind !== "EDITION" || previous.examSourceId !== source.toLowerCase())
          fail("Esta solicitação já iniciou outro treino.", 409);
        const dto = await view(client, previous);
        await client.query("COMMIT");
        return dto;
      }
      if ((await client.query("SELECT 1 FROM practice_attempt WHERE owner_id=$1 AND state='IN_PROGRESS'", [user.id])).rowCount)
        fail("Você já tem um treino em andamento. Retome-o ou finalize antes de começar a prova.", 409);
      const selected = (await client.query<{ id: string; question_id: string }>(
        `WITH eligible AS (${ELIGIBLE}) SELECT id,question_id FROM eligible
         WHERE exam_source_id=$1 AND origin='OFFICIAL' ORDER BY source_question_number,id`, [source],
      )).rows;
      const blueprint = (await blueprintForSource(source, client))
        ?? fail("Esta prova ainda não tem formato cadastrado.", 409);
      if (selected.length < MIN_OBJECTIVES)
        fail("Esta prova ainda não tem objetivas publicadas suficientes.", 409);
      if (selected.length > (blueprint.questionCount ?? MAX_EDITION_QUESTIONS))
        fail("Esta prova tem mais objetivas publicadas do que o formato da edição permite.", 409);
      const id = randomUUID();
      await client.query(
        `INSERT INTO practice_attempt(id,owner_id,request_id,size,kind,exam_source_id,deadline_at)
         VALUES($1,$2,$3,$4,'EDITION',$5,clock_timestamp() + make_interval(mins => $6))`,
        [id, user.id, data.requestId, selected.length, source, blueprint.minutes],
      );
      for (const [index, row] of selected.entries())
        await client.query("INSERT INTO practice_item(attempt_id,position,question_id,version_id) VALUES($1,$2,$3,$4)",
          [id, index + 1, row.question_id, row.id]);
      const dto = await view(client, await owned(client, id, user.id));
      await client.query("COMMIT");
      return dto;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}
