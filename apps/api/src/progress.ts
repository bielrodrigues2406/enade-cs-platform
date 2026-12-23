import { programSources } from "./study-program.js";
import { Controller, Get, Req } from "@nestjs/common";
import { db } from "./database.js";
import { requireIdentity } from "./session.js";
import { trackAreas } from "./question-areas.js";
import { eligible } from "./practice-eligibility.js";
import { familyEnabledSql } from "./exam-families.js";
import { questionInTrackSql, trackParam } from "./tracks.js";
import type { ApiRequest } from "./http-request.js";

// Desempenho da pessoa (o "Meu desempenho" da página inicial). Conta a
// primeira resposta a cada questão — no estudo livre ou em treino/prova
// finalizados — para que refazer até acertar não infle o acerto. Também traz o
// que está pendente: erros prontos para revisar e o treino em andamento.
// Questões geradas por IA não entram: o desempenho mede as provas reais.
// Com trilha (ADR-018), tudo se limita às questões dela.

export type AreaProgress = {
  area: string;
  slug: string;
  /** Questões da área que entram em treino (mesma contagem do simulado por área). */
  published: number;
  /** Questões da área já respondidas pela pessoa (estudo, treino ou prova). */
  firstAttempts: number;
  firstCorrect: number;
};

// Primeira resposta por questão editorial, juntando estudo livre e treinos
// finalizados. Usa $1 (pessoa) e $3 (trilha).
const FIRST_ANSWERS = `
  WITH answers AS (
    SELECT v.question_id,v.topic,e.correct,e.answered_at AS at,e.id AS ord
    FROM answer_event e JOIN question_version v ON v.id=e.version_id
    WHERE e.owner_id=$1 AND v.origin<>'AI_GENERATED' AND ${questionInTrackSql("$3", "v")}
      AND ($5::uuid[] IS NULL OR v.exam_source_id=ANY($5))
    UNION ALL
    SELECT v.question_id,v.topic,i.option_id=v.correct_option_id,p.finished_at,0
    FROM practice_item i JOIN practice_attempt p ON p.id=i.attempt_id
    JOIN question_version v ON v.id=i.version_id
    WHERE p.owner_id=$1 AND p.state='COMPLETED' AND i.option_id IS NOT NULL AND ${questionInTrackSql("$3", "v")}
      AND ($5::uuid[] IS NULL OR v.exam_source_id=ANY($5))
  )
  SELECT DISTINCT ON (question_id) question_id,topic,correct FROM answers ORDER BY question_id,at,ord`;

export async function areaProgress(owner: string, track: string | null = null, sources: string[] | null = null): Promise<AreaProgress[]> {
  const areas = await trackAreas(track);
  return (await db.query<AreaProgress>(
    `WITH first AS (${FIRST_ANSWERS}), published AS (${eligible("OFFICIAL", "$3", "$5")})
     SELECT a.name AS area,a.slug,
       (SELECT count(*)::int FROM published p WHERE p.topic=a.name) AS published,
       (SELECT count(*)::int FROM first f WHERE f.topic=a.name) AS "firstAttempts",
       (SELECT count(*)::int FROM first f WHERE f.topic=a.name AND f.correct) AS "firstCorrect"
     FROM unnest($2::text[],$4::text[]) WITH ORDINALITY a(name,slug,ord)
     ORDER BY a.ord`, [owner, areas.map((a) => a.name), track, areas.map((a) => a.slug), sources],
  )).rows.filter((row) => row.published > 0);
}

/** Erros do estudo livre (na trilha, se houver): total e os que já passaram do intervalo de revisão. */
export async function errorCounts(owner: string, track: string | null = null, sources: string[] | null = null) {
  return (await db.query<{ total: number; ready: number }>(
    `WITH latest AS (
       SELECT DISTINCT ON (v.question_id) a.option_id=v.correct_option_id AS correct,a.updated_at
       FROM answer a JOIN question_version v ON v.id=a.question_id
       WHERE a.owner_id=$1 AND v.editorial_status='PUBLISHED' AND ${familyEnabledSql("v")}
         AND ${questionInTrackSql("$2", "v")} AND ($3::uuid[] IS NULL OR v.exam_source_id=ANY($3))
       ORDER BY v.question_id,a.updated_at DESC,v.version_number DESC,v.id)
     SELECT count(*) FILTER (WHERE NOT correct)::int AS total,
       count(*) FILTER (WHERE NOT correct AND updated_at <= now() - interval '1 day')::int AS ready
     FROM latest`, [owner, track, sources],
  )).rows[0];
}

@Controller("api/me")
export class ProgressController {
  @Get("progress") async progress(@Req() req: ApiRequest) {
    const user = await requireIdentity(req);
    const track = await trackParam(req.query?.track);
    const sources = await programSources(track, req.query?.program);
    const [areas, errors, active] = await Promise.all([
      areaProgress(user.id, track, sources),
      errorCounts(user.id, track, sources),
      db.query(
        `SELECT p.id,p.kind,p.format_year AS "formatYear",p.size,p.area,p.track_id AS track,p.paused_at AS "pausedAt",
           (SELECT count(*)::int FROM practice_item i WHERE i.attempt_id=p.id AND i.option_id IS NOT NULL) AS answered
         FROM practice_attempt p WHERE p.owner_id=$1 AND p.state='IN_PROGRESS'`, [user.id],
      ),
    ]);
    return { areas, errors, active: active.rows[0] ?? null };
  }
}
