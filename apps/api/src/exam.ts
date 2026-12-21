import { programSources } from "./study-program.js";
import { randomUUID } from "node:crypto";
import { Body, Controller, Get, HttpCode, Param, Post, Put, Req } from "@nestjs/common";
import type { PoolClient } from "pg";
import { db } from "./database.js";
import { fail } from "./api-error.js";
import { requireIdentity } from "./session.js";
import { trackAreas } from "./question-areas.js";
import { trackParam } from "./tracks.js";
import { imageView, type QuestionImage } from "./question-images.js";
import { noReading, readingsForVersions } from "./question-reading-view.js";
import type { QuestionReadingView } from "./question-reading.js";
import { publicExam, sourceFields, type Source } from "./source-store.js";
import { errorCounts } from "./progress.js";
import { eligible, SEEN, PRACTICE_SOURCES, type PracticeSource } from "./practice-eligibility.js";
import { formatDiscursiveSummary } from "./practice-discursive.js";
import { blockOf, blueprintForSource, MAX_EDITION_QUESTIONS, type BlueprintBlock } from "./exam-blueprint.js";
import { publicExplanationCredit } from "./public-explanation-credit.js";
import { allowsExplanation, enabledFamilies } from "./exam-families.js";
import type { ApiRequest } from "./http-request.js";

/** Texto mostrado no lugar de uma questão cuja família foi desligada (ADR-017). */
export const WITHDRAWN_PROMPT = "Questão retirada do acervo. A tentativa e as respostas continuam registradas.";

const UUID = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const SIZES = [3, 10, 20, 30];
/** Treino de uma área: também 5 questões ou todas as publicadas dela (até 30). */
const AREA_SIZES = [3, 5, 10, 20, 30];
/** Treino cronometrado: tempo médio por objetiva numa prova de 4 h. */
const MINUTES_PER_QUESTION = 4;
type RetryPart = "INCORRECT" | "UNANSWERED" | null;
export type Attempt = {
  id: string; size: number; area: string | null; state: "IN_PROGRESS" | "COMPLETED";
  createdAt: Date; finishedAt: Date | null; answered: number; summary: Result | null;
  kind: "PARTIAL" | "EDITION" | "FORMAT"; formatYear: number | null; examSourceId: string | null; deadlineAt: Date | null;
  pausedAt: Date | null; remainingMs: number | null;
  /** ERRORS: erros do caderno prontos para revisão; RETRY: erradas de outro treino. */
  focus: "ERRORS" | "RETRY" | null;
  fromCatalog: boolean;
  retryPart: RetryPart;
  retryOf: string | null;
  /** De onde vêm as questões do treino parcial: oficiais, geradas por IA ou misturadas. */
  source: PracticeSource;
  /** Trilha do treino parcial (ADR-018); null sem trilha e nas provas completas. */
  track: string | null;
};
type Counts = { total: number; correct: number; incorrect: number; unanswered: number };
type Result = Counts & {
  official: number; author: number; demonstration: number;
  /** Questões geradas por IA no treino; no misturado, o acerto aparece separado. */
  generated: number;
  byOrigin?: { official: Counts; generated: Counts };
  byTopic: (Counts & { topic: string })[];
  /** Formação Geral e componente específico, como no boletim do ENADE. */
  byBlock: { general: Counts; specific: Counts };
  /**
   * Prova completa cujo formato define blocos por número de questão (POSCOMP:
   * Matemática, Fundamentos, Tecnologia). Ausente nos demais treinos.
   */
  byBlueprintBlock?: (Counts & BlueprintBlock)[];
};
type Item = {
  position: number; optionId: string | null; marked: boolean; revision: number;
  id: string; title: string; topic: string; prompt: string; origin: string;
  authorCredit: string; demonstration: boolean; versionNumber: number;
  presentation: "TEXT" | "IMAGE"; reviewOrigin: string;
  examSourceId: string | null; keySourceId: string | null;
  sourcePage: number | null; sourceQuestionNumber: number | null; keyPage: number | null;
  correctOptionId: string; explanation: string; explanationCredit: string | null;
  subject: string | null; reviewNote: string | null;
};
// Tolerância para a última gravação feita no limite do prazo chegar ao servidor.
const DEADLINE_GRACE = "15 seconds";
export const ATTEMPT_FIELDS = `p.id,p.size,p.area,p.state,p.created_at AS "createdAt",p.finished_at AS "finishedAt",p.summary,
  p.from_catalog AS "fromCatalog",p.kind,p.format_year AS "formatYear",p.focus,p.retry_part AS "retryPart",p.retry_of AS "retryOf",p.source,p.track_id AS track,p.exam_source_id AS "examSourceId",p.paused_at AS "pausedAt",
  p.deadline_at + p.paused_ms * interval '1 millisecond' AS "deadlineAt",
  CASE WHEN p.deadline_at IS NOT NULL AND p.state='IN_PROGRESS' THEN GREATEST(0, extract(epoch FROM
    p.deadline_at + p.paused_ms * interval '1 millisecond' - COALESCE(p.paused_at, clock_timestamp())) * 1000)::integer END AS "remainingMs",
  (SELECT count(*)::integer FROM practice_item i WHERE i.attempt_id=p.id AND i.option_id IS NOT NULL) AS answered`;

export function closed(body: unknown, keys: string[]) {
  if (!body || typeof body !== "object" || Array.isArray(body)
    || Object.keys(body).some((key) => !keys.includes(key))) fail("Dados do treino inválidos.", 400);
  return body as Record<string, unknown>;
}
function noQuery(req: ApiRequest, allowed: readonly string[] = []) {
  if (Object.keys(req.query ?? {}).some((key) => !allowed.includes(key))) fail("Filtro de treino inválido.", 400);
}
export function attemptId(value: string) {
  if (!UUID.test(value)) fail("Treino não encontrado.", 404);
  return value.toLowerCase();
}
function attemptSummary(row: Attempt) {
  return {
    id: row.id, state: row.state, size: row.size, area: row.area,
    createdAt: row.createdAt, finishedAt: row.finishedAt, answered: row.answered,
    fromCatalog: row.fromCatalog, kind: row.kind, formatYear: row.formatYear, focus: row.focus, retryPart: row.retryPart, source: row.source, track: row.track,
    deadlineAt: row.deadlineAt, pausedAt: row.pausedAt, remainingMs: row.remainingMs,
  };
}
export async function owned(client: PoolClient, id: string, owner: string, lock = false) {
  const row = (await client.query<Attempt>(
    `SELECT ${ATTEMPT_FIELDS} FROM practice_attempt p WHERE p.id=$1 AND p.owner_id=$2 ${lock ? "FOR UPDATE OF p" : ""}`,
    [id, owner],
  )).rows[0];
  return row ?? fail("Treino não encontrado.", 404);
}

async function items(client: PoolClient, id: string): Promise<Item[]> {
  return (await client.query<Item>(
    `SELECT i.position,i.option_id AS "optionId",i.marked,i.revision,
      q.id,q.title,q.topic,q.prompt,q.origin,q.author_credit AS "authorCredit",q.demonstration,
      q.version_number AS "versionNumber",q.presentation,q.review_origin AS "reviewOrigin",
      q.exam_source_id AS "examSourceId",q.key_source_id AS "keySourceId",
      q.source_page AS "sourcePage",q.source_question_number AS "sourceQuestionNumber",q.key_page AS "keyPage",
      q.correct_option_id AS "correctOptionId",q.explanation,q.explanation_credit AS "explanationCredit",
      q.subject,q.review_note AS "reviewNote"
    FROM practice_item i JOIN question_version q ON q.id=i.version_id
    WHERE i.attempt_id=$1 ORDER BY i.position`, [id],
  )).rows;
}
function result(rows: Item[], blocks: readonly BlueprintBlock[] = []): Result {
  const counts = (): Counts => ({ total: 0, correct: 0, incorrect: 0, unanswered: 0 });
  const summary = { ...counts(), official: 0, author: 0, demonstration: 0, generated: 0 };
  const byOrigin = { official: counts(), generated: counts() };
  const topics = new Map<string, Counts>();
  const byBlock = { general: counts(), specific: counts() };
  const byBlueprintBlock = new Map(blocks.map((block) => [block, counts()]));
  for (const row of rows) {
    const topic = topics.get(row.topic) ?? counts();
    const block = byBlock[row.topic === "Formação Geral" ? "general" : "specific"];
    const outcome = row.optionId === null ? "unanswered" : row.optionId === row.correctOptionId ? "correct" : "incorrect";
    summary.total++; summary[outcome]++; topic.total++; topic[outcome]++; block.total++; block[outcome]++;
    topics.set(row.topic, topic);
    const numberedBlock = blockOf(blocks, row.sourceQuestionNumber);
    const numbered = numberedBlock && byBlueprintBlock.get(numberedBlock);
    if (numbered) { numbered.total++; numbered[outcome]++; }
    const origin = byOrigin[row.origin === "AI_GENERATED" ? "generated" : "official"];
    origin.total++; origin[outcome]++;
    if (row.origin === "OFFICIAL") summary.official++;
    else if (row.origin === "AI_GENERATED") summary.generated++;
    else if (row.demonstration) summary.demonstration++;
    else summary.author++;
  }
  return {
    ...summary,
    byOrigin,
    byBlock,
    ...(blocks.length ? { byBlueprintBlock: [...byBlueprintBlock].map(([block, values]) => ({ ...block, ...values })) } : {}),
    byTopic: [...topics].sort(([a], [b]) => a.localeCompare(b, "pt-BR"))
      .map(([topic, values]) => ({ topic, ...values })),
  };
}
/** Discursivas publicadas da prova de uma tentativa de edição. */
async function editionDiscursive(client: PoolClient, attempt: Attempt) {
  if (attempt.kind !== "EDITION") return [];
  return (await client.query<{ id: string; number: number }>(
    "SELECT id,number FROM discursive_question WHERE exam_source_id=$1 ORDER BY number", [attempt.examSourceId],
  )).rows;
}

/**
 * Finaliza uma vez: resumo imutável e, na prova da edição, envio dos
 * rascunhos das discursivas dela (o padrão de resposta aparece depois).
 */
async function complete(client: PoolClient, attempt: Attempt, owner: string) {
  const blocks = attempt.kind === "EDITION" && attempt.examSourceId
    ? (await blueprintForSource(attempt.examSourceId, client))?.blocks ?? [] : [];
  const summary = result(await items(client, attempt.id), blocks);
  await client.query("UPDATE practice_attempt SET state='COMPLETED',finished_at=clock_timestamp(),summary=$2::jsonb,paused_at=NULL WHERE id=$1",
    [attempt.id, JSON.stringify(summary)]);
  if (attempt.focus === "ERRORS") await reviewErrorsInStudy(client, attempt.id, owner);
  const discursive = (await editionDiscursive(client, attempt)).map((row) => row.id);
  if (discursive.length)
    await client.query(
      `UPDATE discursive_response SET submitted_at=clock_timestamp(),revision=revision+1,updated_at=clock_timestamp()
       WHERE owner_id=$1 AND question_id=ANY($2::text[]) AND submitted_at IS NULL AND btrim(body)<>''`,
      [owner, discursive],
    );
}

/**
 * "Treinar meus erros" é a revisão do caderno: ao finalizar, cada resposta dada
 * vira a resposta atual do estudo livre, então o acerto tira a questão do
 * caderno e o erro reinicia o intervalo. Os outros treinos não tocam no estudo.
 */
async function reviewErrorsInStudy(client: PoolClient, attemptId: string, owner: string) {
  const answered = (await client.query<{ versionId: string; optionId: string; correct: boolean }>(
    `SELECT i.version_id AS "versionId",i.option_id AS "optionId",i.option_id=v.correct_option_id AS correct
     FROM practice_item i JOIN question_version v ON v.id=i.version_id
     WHERE i.attempt_id=$1 AND i.option_id IS NOT NULL`, [attemptId],
  )).rows;
  for (const row of answered) {
    await client.query(
      `INSERT INTO answer(owner_id,question_id,option_id,revision,updated_at) VALUES($1,$2,$3,1,clock_timestamp())
       ON CONFLICT(owner_id,question_id) DO UPDATE SET option_id=EXCLUDED.option_id,revision=answer.revision+1,updated_at=clock_timestamp()`,
      [owner, row.versionId, row.optionId]);
    await client.query("INSERT INTO answer_event(owner_id,version_id,option_id,correct,origin) VALUES($1,$2,$3,$4,'STUDY')",
      [owner, row.versionId, row.optionId, row.correct]);
  }
}

/** Questões de um treino montado do histórico: erros prontos ou erradas de uma tentativa, dentro da trilha. */
async function focusSelection(
  client: PoolClient, owner: string, focus: "ERRORS" | "RETRY", retryOf: string | null, track: string | null, retryPart: RetryPart, sources: string[] | null,
) {
  if (focus === "ERRORS")
    return (await client.query<{ id: string; question_id: string }>(
      `WITH eligible AS (${eligible("OFFICIAL", "$2", "$3")}), latest AS (
         SELECT DISTINCT ON (v.question_id) v.question_id,a.option_id=v.correct_option_id AS correct,a.updated_at
         FROM answer a JOIN question_version v ON v.id=a.question_id
         WHERE a.owner_id=$1 AND v.editorial_status='PUBLISHED'
         ORDER BY v.question_id,a.updated_at DESC,v.version_number DESC,v.id)
       SELECT e.id,e.question_id FROM eligible e JOIN latest l ON l.question_id=e.question_id
       WHERE NOT l.correct AND l.updated_at <= now() - interval '1 day' ORDER BY l.updated_at,e.id LIMIT 30`, [owner, track, sources],
    )).rows;
  // Refazer as erradas inclui as geradas de um treino misturado ou só de IA.
  return (await client.query<{ id: string; question_id: string }>(
    `WITH eligible AS (${eligible("MIXED", "$3", "$5")})
     SELECT e.id,e.question_id FROM practice_item i
     JOIN practice_attempt p ON p.id=i.attempt_id
     JOIN question_version v ON v.id=i.version_id
     JOIN eligible e ON e.question_id=i.question_id
     WHERE p.id=$2 AND p.owner_id=$1 AND p.state='COMPLETED'
       AND CASE $4::text
         WHEN 'INCORRECT' THEN i.option_id<>v.correct_option_id
         WHEN 'UNANSWERED' THEN i.option_id IS NULL
         ELSE i.option_id IS NULL OR i.option_id<>v.correct_option_id
       END
     ORDER BY i.position LIMIT 30`, [owner, retryOf, track, retryPart, sources],
  )).rows;
}

/** Prazo da prova vencido: finaliza com o que foi salvo. Pausada, não vence. Devolve se finalizou. */
export async function expire(client: PoolClient, attempt: Attempt, owner: string) {
  if (attempt.state !== "IN_PROGRESS" || !attempt.deadlineAt || attempt.pausedAt) return false;
  const late = (await client.query(`SELECT $1::timestamptz + interval '${DEADLINE_GRACE}' < clock_timestamp() AS late`,
    [attempt.deadlineAt])).rows[0].late;
  if (late) await complete(client, attempt, owner);
  return late as boolean;
}

type AttemptResources = {
  options: { questionId: string; id: string; text: string }[];
  images: (QuestionImage & { versionId: string })[];
  readings: Map<string, QuestionReadingView>;
  bySource: Map<string, Source & { finality: string | null }>;
  edition: Source | null;
};

async function loadAttemptResources(client: PoolClient, attempt: Attempt, rows: Item[]): Promise<AttemptResources> {
  const ids = rows.map((row) => row.id);
  const options = (await client.query<{ questionId: string; id: string; text: string }>(
    'SELECT question_id AS "questionId",id,text FROM question_option WHERE question_id=ANY($1::text[]) ORDER BY position', [ids],
  )).rows;
  const images = (await client.query<QuestionImage & { versionId: string }>(
    `SELECT i.version_id AS "versionId",i.asset_sha256 AS sha256,i.source_page AS page,a.width,a.height
      FROM question_version_image i JOIN question_asset a ON a.sha256=i.asset_sha256
      WHERE i.version_id=ANY($1::text[]) ORDER BY i.position`, [ids],
  )).rows;
  const complete = attempt.state === "COMPLETED";
  const sourceIds = [...new Set(rows.flatMap((row) => [row.examSourceId, ...(complete ? [row.keySourceId] : [])]).filter(Boolean))];
  const sources = (await client.query<Source & { finality: string | null }>(
    `SELECT ${sourceFields},key_finality AS finality FROM source_document WHERE id=ANY($1::uuid[])`, [sourceIds],
  )).rows;
  const edition = attempt.examSourceId
    ? (await client.query<Source>(`SELECT ${sourceFields} FROM source_document WHERE id=$1`, [attempt.examSourceId])).rows[0]
    : null;
  const readings = await readingsForVersions(ids, client);
  return { options, images, readings, bySource: new Map(sources.map((source) => [source.id, source])), edition };
}

function formatAttemptItem(row: Item, complete: boolean, resources: AttemptResources, enabled: string[]) {
  const exam = row.examSourceId ? resources.bySource.get(row.examSourceId) : null;
  const key = row.keySourceId ? resources.bySource.get(row.keySourceId) : null;
  const withdrawn = exam ? !enabled.includes(exam.examFamily) : false;
  const comment = !withdrawn && allowsExplanation(exam?.examFamily);
  return {
    position: row.position,
    // Explicit projection prevents study answers and editorial keys from
    // leaking into an in-progress attempt, even when already studied.
    question: {
      id: row.id, title: row.title, topic: row.topic, subject: row.subject,
      prompt: withdrawn ? WITHDRAWN_PROMPT : row.prompt,
      origin: row.origin, authorCredit: row.authorCredit, demonstration: row.demonstration,
      versionNumber: row.versionNumber,
      options: resources.options.filter((option) => option.questionId === row.id)
        .map(({ id, text }) => ({ id, text: withdrawn ? "" : text })),
      presentation: withdrawn ? "TEXT" : row.presentation,
      images: withdrawn ? [] : resources.images.filter((image) => image.versionId === row.id).map(imageView),
      reading: withdrawn ? noReading() : resources.readings.get(row.id) ?? noReading(),
      ...(withdrawn ? { withdrawn: true } : {}),
      reviewOrigin: row.reviewOrigin,
      provenance: exam ? { exam: publicExam(exam), page: row.sourcePage, questionNumber: row.sourceQuestionNumber } : null,
    },
    answer: { optionId: row.optionId, marked: row.marked, revision: row.revision },
    ...(complete ? { result: {
      correct: row.optionId === null ? null : row.optionId === row.correctOptionId,
      correctOptionId: row.correctOptionId, explanation: comment ? row.explanation : "", reviewNote: comment ? row.reviewNote : null,
      explanationCredit: allowsExplanation(exam?.examFamily) ? publicExplanationCredit(row.explanationCredit || row.authorCredit) : null,
      ...(key ? { answerKey: {
        id: key.id, title: key.title, officialUrl: key.officialUrl, sha256: key.sha256,
        page: row.keyPage, finality: key.finality,
      } } : {}),
    } } : {}),
  };
}

export async function view(client: PoolClient, attempt: Attempt) {
  const rows = await items(client, attempt.id);
  const complete = attempt.state === "COMPLETED";
  const resources = await loadAttemptResources(client, attempt, rows);
  // Família desligada: a tentativa continua utilizável, sem o conteúdo da prova.
  const enabled: string[] = enabledFamilies();
  return {
    ...attemptSummary(attempt), answered: rows.filter((row) => row.optionId !== null).length,
    summary: complete ? attempt.summary : null,
    edition: resources.edition ? publicExam(resources.edition) : null,
    discursive: attempt.kind === "FORMAT" ? await formatDiscursiveSummary(client, attempt) : await editionDiscursive(client, attempt),
    items: rows.map((row) => formatAttemptItem(row, complete, resources, enabled)),
  };
}

/** Pausa ou retoma o cronômetro (prova completa ou treino cronometrado). Pausado, não vence e não aceita respostas. */
async function setPaused(req: ApiRequest, rawId: string, paused: boolean) {
  const id = attemptId(rawId);
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const user = await requireIdentity(req, client, true);
    const attempt = await owned(client, id, user.id, true);
    if (!attempt.deadlineAt) fail("Este treino não tem cronômetro.", 400);
    if (!(await expire(client, attempt, user.id)) && attempt.state === "IN_PROGRESS")
      await client.query(paused
        ? "UPDATE practice_attempt SET paused_at=COALESCE(paused_at,clock_timestamp()) WHERE id=$1"
        : `UPDATE practice_attempt SET paused_ms=paused_ms+(extract(epoch FROM clock_timestamp()-paused_at)*1000)::bigint,
             paused_at=NULL WHERE id=$1 AND paused_at IS NOT NULL`, [id]);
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

type StartPracticeInput = {
  catalogIds: string[] | null;
  requestId: string;
  size: number;
  area: string | null;
  timed: boolean;
  focus: "ERRORS" | "RETRY" | null;
  retryOf: string | null;
  retryPart: RetryPart;
  source: PracticeSource;
};

function parseStartPracticeBody(data: Record<string, unknown>, areaNames: string[]): StartPracticeInput {
  const timed = data.timed === true;
  if (!(data.source === undefined || (PRACTICE_SOURCES as readonly unknown[]).includes(data.source)))
    return fail("Origem das questões inválida.", 400);
  const source = (data.source ?? "OFFICIAL") as PracticeSource;
  const focus = data.focus === "ERRORS" || data.focus === "RETRY" ? data.focus : null;
  if (data.focus !== undefined && (!focus || data.area !== null
    || (focus === "RETRY") !== (typeof data.retryOf === "string" && UUID.test(data.retryOf))))
    return fail("Treino de erros inválido.", 400);
  const part = data.retryPart;
  if (part !== undefined && (focus !== "RETRY" || (part !== "INCORRECT" && part !== "UNANSWERED")))
    return fail("Escolha as erradas ou as questões em branco.", 400);
  if (focus && source !== "OFFICIAL") return fail("Treino de erros usa as questões em que você errou.", 400);
  const ids = data.catalogIds;
  if (ids !== undefined && (source !== "OFFICIAL_ONLY" || focus || data.retryOf !== undefined
    || !Array.isArray(ids) || ids.length !== data.size || new Set(ids).size !== ids.length
    || ids.some(id => typeof id !== "string" || !id || id.length > 256 || id.includes("\0"))))
    return fail("Seleção de questões inválida.", 400);
  const rawSize = focus ? 1 : data.size; // o tamanho vem da seleção
  if (typeof data.requestId !== "string" || !UUID.test(data.requestId)
    || typeof rawSize !== "number" || !Number.isInteger(rawSize) || rawSize < 1 || rawSize > 30
    || !(data.timed === undefined || typeof data.timed === "boolean")
    || !(data.area === null || typeof data.area === "string" && areaNames.includes(data.area))
    || (data.area === null && !focus && !ids && !SIZES.includes(rawSize)))
    return fail("Escolha 3, 10, 20 ou 30 questões, ou uma área com a quantidade disponível.", 400);
  return {
    catalogIds: Array.isArray(ids) ? ids : null,
    requestId: data.requestId,
    size: rawSize,
    area: data.area as string | null,
    timed,
    focus,
    retryOf: focus === "RETRY" ? (data.retryOf as string).toLowerCase() : null,
    retryPart: part ?? null,
    source,
  };
}

/** Um reenvio da mesma chave não pode recuperar um treino de outro curso. */
async function sameProgram(client: PoolClient, attemptId: string, sources: string[]) {
  const { rows } = await client.query(
    `SELECT 1 FROM practice_item i JOIN question_version v ON v.id=i.version_id
     WHERE i.attempt_id=$1 AND (v.exam_source_id IS NULL OR NOT (v.exam_source_id=ANY($2::uuid[]))) LIMIT 1`,
    [attemptId, sources]);
  return rows.length === 0;
}

async function sameSelection(client: PoolClient, attemptId: string, ids: string[]) {
  const items = await client.query<{ version_id: string }>(
    "SELECT version_id FROM practice_item WHERE attempt_id=$1 ORDER BY position", [attemptId]);
  return items.rows.length === ids.length && items.rows.every((row, i) => row.version_id === ids[i]);
}

async function practiceSelection(client: PoolClient, owner: string, input: StartPracticeInput, track: string | null, sources: string[] | null) {
  if (input.focus) return focusSelection(client, owner, input.focus, input.retryOf, track, input.retryPart, sources);
  type Selected = { id: string; question_id: string };
  // Revalidar as versões na criação. Nunca substituir uma questão retirada por outra.
  if (input.catalogIds) {
    return (await client.query<Selected>(
      `WITH eligible AS (${eligible("OFFICIAL_ONLY", "$3", "$4")})
       SELECT e.id,e.question_id FROM unnest($1::text[]) WITH ORDINALITY picked(id,n)
       JOIN eligible e ON e.id=picked.id WHERE ($2::text IS NULL OR e.topic=$2) ORDER BY picked.n`,
      [input.catalogIds, input.area, track, sources])).rows;
  }
  return (await client.query<Selected>(
    `WITH eligible AS (${eligible(input.source, "$4", "$5")}) SELECT e.id,e.question_id FROM eligible e
      WHERE ($1::text IS NULL OR e.topic=$1) ORDER BY ${SEEN.replaceAll("$OWNER", "$3")},random() LIMIT $2`,
    [input.area, input.size, owner, track, sources],
  )).rows;
}

// Mesma regra para total, inéditas e simulado por área. As tabelas são CTEs fixas.
function sourceCounts(table: "official_only" | "generated") {
  return `json_build_object(
          'total',(SELECT count(*)::integer FROM ${table}),
          'unseen',(SELECT count(*)::integer FROM ${table} e WHERE NOT ${SEEN.replaceAll("$OWNER", "$1")}),
          'areas',COALESCE((SELECT json_agg(json_build_object('name',a.name,'slug',a.slug,'count',
            (SELECT count(*)::integer FROM ${table} e WHERE e.topic=a.name),'unseen',
            (SELECT count(*)::integer FROM ${table} e WHERE e.topic=a.name AND NOT ${SEEN.replaceAll("$OWNER", "$1")}))
            ORDER BY a.ordinality)
            FROM unnest($2::text[],$4::text[]) WITH ORDINALITY a(name,slug,ordinality)),'[]'::json))`;
}

@Controller("api/practice")
export class PracticeController {
  @Get()
  async availability(@Req() req: ApiRequest) {
    const user = await requireIdentity(req); noQuery(req, ["track", "program"]);
    const track = await trackParam(req.query?.track);
    const sources = await programSources(track, req.query?.program);
    const areas = await trackAreas(track);
    const data = (await db.query(
      `WITH eligible AS (${eligible("OFFICIAL", "$3", "$5")}),
      official_only AS (SELECT * FROM eligible WHERE origin='OFFICIAL'),
      generated AS (${eligible("GENERATED", "$3", "$5")}), owned AS (
        SELECT ${ATTEMPT_FIELDS} FROM practice_attempt p WHERE p.owner_id=$1
      )
      SELECT json_build_object(
        'sizes',json_build_array(${SIZES.join(",")}),'areaSizes',json_build_array(${AREA_SIZES.join(",")}),'defaultSize',20,
        'minutesPerQuestion',${MINUTES_PER_QUESTION},
        'total',(SELECT count(*)::integer FROM eligible),
        'unseen',(SELECT count(*)::integer FROM eligible e WHERE NOT ${SEEN.replaceAll("$OWNER", "$1")}),
        'areas',COALESCE((SELECT json_agg(json_build_object('name',a.name,'slug',a.slug,'count',
          (SELECT count(*)::integer FROM eligible e WHERE e.topic=a.name),'unseen',
          (SELECT count(*)::integer FROM eligible e WHERE e.topic=a.name AND NOT ${SEEN.replaceAll("$OWNER", "$1")}))
          ORDER BY a.ordinality)
          FROM unnest($2::text[],$4::text[]) WITH ORDINALITY a(name,slug,ordinality)),'[]'::json),
        'officialOnly',${sourceCounts("official_only")},
        'generated',${sourceCounts("generated")},
        'active',(SELECT row_to_json(a) FROM (SELECT id,state,size,area,kind,"formatYear","fromCatalog",focus,"retryPart",source,track,"createdAt","finishedAt",answered FROM owned WHERE state='IN_PROGRESS') a),
        'recent',COALESCE((SELECT json_agg(a ORDER BY a."finishedAt" DESC,a.id DESC) FROM (
          SELECT id,state,size,area,kind,"formatYear","fromCatalog",focus,"retryPart",source,track,"createdAt","finishedAt",answered FROM owned
          WHERE state='COMPLETED' ORDER BY "finishedAt" DESC,id DESC LIMIT 5
        ) a),'[]'::json)
      ) AS availability`, [user.id, areas.map((a) => a.name), track, areas.map((a) => a.slug), sources],
    )).rows[0].availability;
    // Erros do estudo livre: os prontos viram um treino próprio ("Treinar meus erros").
    return { ...data, errors: await errorCounts(user.id, track, sources) };
  }

  @Post()
  async start(@Req() req: ApiRequest, @Body() body: unknown) {
    await requireIdentity(req); noQuery(req);
    const data = closed(body, ["requestId", "size", "area", "timed", "focus", "retryOf", "retryPart", "source", "track", "catalogIds", "program"]);
    const track = await trackParam(data.track);
    const sources = await programSources(track, data.program);
    const areaNames = (await trackAreas(track)).map((area) => area.name);
    const input = parseStartPracticeBody(data, areaNames);
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      const user = await requireIdentity(req, client, true);
      await client.query("SELECT id FROM study_identity WHERE id=$1 FOR UPDATE", [user.id]);
      const previous = (await client.query<Attempt>(
        `SELECT ${ATTEMPT_FIELDS} FROM practice_attempt p WHERE p.owner_id=$1 AND p.request_id=$2 FOR UPDATE OF p`, [user.id, input.requestId],
      )).rows[0];
      if (previous) {
        if ((!input.focus && (previous.size !== input.size || previous.area !== input.area))
          || previous.retryOf !== input.retryOf || previous.retryPart !== input.retryPart
          || previous.focus !== input.focus || previous.source !== input.source || Boolean(previous.deadlineAt) !== input.timed
          || previous.track !== track || previous.fromCatalog !== !!input.catalogIds
          || (sources && !await sameProgram(client, previous.id, sources))
          || (input.catalogIds && !await sameSelection(client, previous.id, input.catalogIds)))
          fail("Esta solicitação já iniciou um treino com outra configuração.", 409);
        const dto = await view(client, previous);
        await client.query("COMMIT");
        return dto;
      }
      if ((await client.query("SELECT 1 FROM practice_attempt WHERE owner_id=$1 AND state='IN_PROGRESS'", [user.id])).rowCount)
        fail("Você já tem um treino em andamento. Retome-o antes de iniciar outro.", 409);
      let targetSize = input.size;
      if (!input.catalogIds && !input.focus && input.area !== null && !AREA_SIZES.includes(targetSize)) {
        // Fora de 3/5/10/20/30, só vale "todas da área": o tamanho é o total publicado dela.
        const available = (await client.query(
          `WITH eligible AS (${eligible(input.source, "$2", "$3")}) SELECT count(*)::integer AS n FROM eligible WHERE topic=$1`,
          [input.area, track, sources])).rows[0].n;
        if (targetSize !== available) fail("Escolha 3, 5, 10, 20, 30 ou todas as questões da área.", 400);
      }
      const selected = await practiceSelection(client, user.id, input, track, sources);
      if (input.catalogIds && selected.length !== targetSize)
        fail("O acervo mudou. Atualize a seleção antes de começar.", 409);
      if (input.focus && !selected.length)
        fail(input.focus === "ERRORS" ? "Nenhum erro pronto para revisar agora." : "Nada para refazer neste treino.", 409);
      if (input.focus) targetSize = selected.length;
      if (selected.length !== targetSize)
        fail("Ainda não há questões publicadas suficientes para esse tamanho. Escolha outra quantidade ou área.", 409);
      const id = randomUUID();
      await client.query(
        `INSERT INTO practice_attempt(id,owner_id,request_id,size,area,deadline_at,focus,retry_of,source,track_id,retry_part,from_catalog)
         VALUES($1,$2,$3,$4,$5,CASE WHEN $6::boolean THEN clock_timestamp() + make_interval(mins => $4::integer * $7::integer) END,$8,$9,$10,$11,$12,$13)`,
        [id, user.id, input.requestId, targetSize, input.area, input.timed, MINUTES_PER_QUESTION, input.focus, input.retryOf, input.source, track, input.retryPart, !!input.catalogIds]);
      for (const [index, row] of selected.entries()) {
        await client.query("INSERT INTO practice_item(attempt_id,position,question_id,version_id) VALUES($1,$2,$3,$4)", [id, index + 1, row.question_id, row.id]);
      }
      const dto = await view(client, await owned(client, id, user.id));
      await client.query("COMMIT");
      return dto;
    } catch (error) {
      await client.query("ROLLBACK"); throw error;
    } finally { client.release(); }
  }

  @Get(":id")
  async get(@Req() req: ApiRequest, @Param("id") rawId: string) {
    const user = await requireIdentity(req); noQuery(req);
    const id = attemptId(rawId);
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      const attempt = await owned(client, id, user.id, true);
      const dto = await view(client, await expire(client, attempt, user.id) ? await owned(client, id, user.id) : attempt);
      await client.query("COMMIT"); return dto;
    } catch (error) {
      await client.query("ROLLBACK"); throw error;
    } finally { client.release(); }
  }

  @Put(":id/items/:position")
  async save(@Req() req: ApiRequest, @Param("id") rawId: string, @Param("position") rawPosition: string, @Body() body: unknown) {
    await requireIdentity(req); noQuery(req);
    const id = attemptId(rawId);
    const data = closed(body, ["optionId", "marked", "baseRevision"]);
    if (!/^[1-9][0-9]{0,2}$/.test(rawPosition) || Number(rawPosition) > MAX_EDITION_QUESTIONS
      || !(data.optionId === null || typeof data.optionId === "string" && data.optionId.length > 0 && data.optionId.length <= 100)
      || typeof data.marked !== "boolean" || !Number.isSafeInteger(data.baseRevision)
      || (data.baseRevision as number) < 0 || (data.baseRevision as number) > 1000000)
      fail("Alternativa, marcação ou revisão inválida.", 400);
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      const user = await requireIdentity(req, client, true);
      const attempt = await owned(client, id, user.id, true);
      if (await expire(client, attempt, user.id)) {
        await client.query("COMMIT");
        return fail("O tempo da prova acabou. O resultado foi registrado com o que estava salvo.", 409);
      }
      if (attempt.state !== "IN_PROGRESS") fail("Este treino já foi finalizado. Consulte o resultado.", 409);
      if (attempt.pausedAt) fail("A prova está pausada. Continue a prova para responder.", 409);
      const item = (await client.query<{ versionId: string; position: number; optionId: string | null; marked: boolean; revision: number }>(
        'SELECT version_id AS "versionId",position,option_id AS "optionId",marked,revision FROM practice_item WHERE attempt_id=$1 AND position=$2', [id, Number(rawPosition)],
      )).rows[0];
      if (!item) fail("Item não encontrado neste treino.", 404);
      if (data.optionId !== null && !(await client.query("SELECT 1 FROM question_option WHERE question_id=$1 AND id=$2", [item.versionId, data.optionId])).rowCount)
        fail("A alternativa não pertence a esta questão.", 400);
      if (item.revision === (data.baseRevision as number) + 1 && item.optionId === data.optionId && item.marked === data.marked) {
        await client.query("COMMIT");
        return { position: item.position, optionId: item.optionId, marked: item.marked, revision: item.revision };
      }
      if (item.revision !== data.baseRevision || item.revision >= 1000000)
        fail("Esta resposta mudou em outra aba. Reabra o treino para conferir antes de salvar.", 409);
      const saved = (await client.query(
        'UPDATE practice_item SET option_id=$3,marked=$4,revision=revision+1,updated_at=clock_timestamp() WHERE attempt_id=$1 AND position=$2 RETURNING position,option_id AS "optionId",marked,revision', [id, Number(rawPosition), data.optionId, data.marked],
      )).rows[0];
      await client.query("COMMIT"); return saved;
    } catch (error) {
      await client.query("ROLLBACK"); throw error;
    } finally { client.release(); }
  }

  @Post(":id/pause") @HttpCode(200)
  pause(@Req() req: ApiRequest, @Param("id") id: string) { return setPaused(req, id, true); }

  @Post(":id/resume") @HttpCode(200)
  resume(@Req() req: ApiRequest, @Param("id") id: string) { return setPaused(req, id, false); }

  @Post(":id/finish") @HttpCode(200)
  async finish(@Req() req: ApiRequest, @Param("id") rawId: string, @Body() body: unknown) {
    await requireIdentity(req); noQuery(req); closed(body, []);
    const id = attemptId(rawId), client = await db.connect();
    try {
      await client.query("BEGIN");
      const user = await requireIdentity(req, client, true);
      const attempt = await owned(client, id, user.id, true);
      if (attempt.state === "IN_PROGRESS") await complete(client, attempt, user.id);
      const dto = await view(client, await owned(client, id, user.id));
      await client.query("COMMIT"); return dto;
    } catch (error) {
      await client.query("ROLLBACK"); throw error;
    } finally { client.release(); }
  }

  /**
   * Cancela um treino ou prova em andamento: a tentativa e suas respostas
   * somem, sem resultado. Concluídos não podem ser cancelados.
   */
  @Post(":id/cancel") @HttpCode(200)
  async cancel(@Req() req: ApiRequest, @Param("id") rawId: string, @Body() body: unknown) {
    await requireIdentity(req); noQuery(req); closed(body, []);
    const id = attemptId(rawId), client = await db.connect();
    try {
      await client.query("BEGIN");
      const user = await requireIdentity(req, client, true);
      const attempt = await owned(client, id, user.id, true);
      if (attempt.state !== "IN_PROGRESS") fail("Treino já finalizado não pode ser cancelado.", 409);
      await client.query("DELETE FROM practice_attempt WHERE id=$1 AND owner_id=$2", [id, user.id]);
      await client.query("COMMIT");
      return { status: "CANCELLED" };
    } catch (error) {
      await client.query("ROLLBACK"); throw error;
    } finally { client.release(); }
  }
}
