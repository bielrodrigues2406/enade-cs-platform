import { programSources } from "./study-program.js";
import { fail } from "./api-error.js";
import { areaKeySql, disciplines } from "./disciplines.js";
import { familyEnabledSql } from "./exam-families.js";
import type { ApiRequest } from "./http-request.js";
import { trackAreas } from "./question-areas.js";
import { requireIdentity } from "./session.js";
import { catalogTracks, questionInTrackSql } from "./tracks.js";

const FILTERS = new Set(["q", "topic", "area", "year", "origin", "limit", "offset", "track", "tracks", "discipline", "program"]);
function text(value: unknown, max: number): string {
  if (value === undefined) return "";
  if (typeof value !== "string" || value.length > max)
    fail("Filtro inválido.", 400);
  return value as string;
}
export type QueryParams = Record<string, unknown>;

export async function catalogSelection(req: ApiRequest, query: QueryParams) {
  const user = await requireIdentity(req);
  if (Object.keys(query).some((key) => !FILTERS.has(key)))
    fail("Filtro inválido.", 400);
  const search = text(query.q, 120), topic = text(query.topic, 80),
    area = text(query.area, 80), yearText = text(query.year, 4);
  const track = await catalogTracks(query.track, query.tracks);
  const sources = await programSources(track?.length === 1 ? track[0] : null, query.program);
  const areas = await trackAreas(track);
  if (area && area !== "unclassified" && !areas.some((known) => known.name === area)) {
    // Ao restringir uma busca global, preserve o filtro e devolva zero, sem ampliar a busca.
    if (!query.tracks || !(await trackAreas(null)).some(known => known.name === area))
      fail("Área inválida.", 400);
  }
  if (yearText && (!/^\d{4}$/.test(yearText) || Number(yearText) < 2000 || Number(yearText) > 2100))
    fail("Ano inválido.", 400);
  const year = yearText ? Number(yearText) : null;
  // As geradas por IA ficam fora do banco padrão; só aparecem pedidas (origin=generated).
  const origin = text(query.origin, 12);
  if (origin && origin !== "generated") fail("Origem inválida.", 400);
  const discipline = disciplines.find(entry => entry.id === query.discipline);
  if (query.discipline !== undefined && (!discipline || origin)) fail("Disciplina inválida.", 400);
  return { owner: user.id, sources, search, topic, area, year, areas, origin, track, discipline };
}

export type CatalogSelection = Awaited<ReturnType<typeof catalogSelection>>;

/** A lista, a disciplina e o treino partem da mesma seleção de versões publicadas.
 * Só os marcadores do pg entram no SQL. Cada consulta acrescenta seus próprios valores. */
export function filteredQuestions(filters: CatalogSelection) {
  const values: unknown[] = [];
  const bind = (value: unknown) => `$${values.push(value)}` as const;
  const owner = bind(filters.owner);
  const areaNames = bind(filters.areas.map(area => area.name));
  const keys = bind(filters.discipline?.keys ?? null);
  const origin = bind(filters.origin);
  const tracks = bind(filters.track);
  const search = bind(filters.search);
  const topic = bind(filters.topic);
  const area = bind(filters.area);
  const year = bind(filters.year);
  const sources = bind(filters.sources);

  const sql = `WITH published AS (
      SELECT q.id,q.title,q.topic,COALESCE(q.subject,q.topic) AS subject,q.prompt,q.origin,q.author_credit AS "authorCredit",q.demonstration,
        q.version_number AS "versionNumber",q.source_question_number AS "questionNumber",
        CASE WHEN q.topic=ANY(${areaNames}::text[]) THEN q.topic ELSE NULL END AS area,
        s.year,s.modality,s.area AS course,s.id AS "editionId",s.exam_family_id AS "familyId",
        EXISTS(SELECT 1 FROM answer a WHERE a.question_id=q.id AND a.owner_id=${owner}) AS answered
      FROM editorial_question c
      JOIN question_version q ON q.id=c.current_version_id
      LEFT JOIN source_document s ON s.id=q.exam_source_id AND s.kind='EXAM'
      WHERE q.editorial_status='PUBLISHED' AND ${familyEnabledSql("q")}
        AND (${keys}::text[] IS NULL OR (q.origin='OFFICIAL' AND ${areaKeySql}=ANY(${keys}::text[])))
        AND (${sources}::uuid[] IS NULL OR q.exam_source_id=ANY(${sources}))
        AND (q.origin='AI_GENERATED')=(${origin}='generated') AND (${tracks}::text[] IS NULL OR EXISTS (
          SELECT 1 FROM unnest(${tracks}::text[]) AS scope(id) WHERE ${questionInTrackSql("scope.id", "q")}
        ))
    ), filtered AS (
      SELECT * FROM published
      WHERE (${search}='' OR strpos(lower(title),lower(${search}))>0 OR strpos(lower(prompt),lower(${search}))>0
          OR strpos(lower(subject),lower(${search}))>0 OR strpos(lower(topic),lower(${search}))>0)
        AND (${topic}='' OR subject=${topic})
        AND (${area}='' OR (${area}='unclassified' AND area IS NULL) OR area=${area})
        AND (${year}::integer IS NULL OR year=${year})
    )`;
  return { sql, values, owner, areaNames, bind };
}
