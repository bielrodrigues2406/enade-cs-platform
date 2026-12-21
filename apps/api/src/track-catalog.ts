import { db } from "./database.js";
import { fail } from "./api-error.js";
import { EXAM_FAMILIES, enabledFamilies, familyEnabledSql, type ExamFamilyId } from "./exam-families.js";
import { BLUEPRINT_KEY, type BlueprintBlock } from "./exam-blueprint.js";
import { pageTitles } from "./page-head.js";
import { eligible } from "./practice-eligibility.js";
import { publicCatalog } from "./public-catalog.js";
import { trackAreas, type AreaScope } from "./question-areas.js";
import { discursiveInTrackSql } from "./tracks.js";

// Leitura das trilhas para o seletor, a página de cada trilha e o SEO
// (ADR-018, contrato em docs/API.md). Só entram trilhas de famílias ligadas
// em EXAM_FAMILIES. As contagens usam a mesma seleção do treino.

/** Abaixo disso a edição não vira prova completa (mesmo corte de GET /editions). */
export const MIN_FULL_EXAM_OBJECTIVES = 10;

export type TrackCounts = {
  official: number; authored: number; generated: number;
  discursive: number; editions: number; fullExams: number;
};

export type Track = {
  id: string;
  /** Endereço público da trilha (/enade/computacao, /poscomp). */
  path: string;
  name: string;
  description: string;
  family: { id: ExamFamilyId; slug: string; name: string; fullName: string; category: string; authorCredit: string };
  course: { slug: string; name: string };
  counts: TrackCounts;
  /** Anos da primeira e da última edição, ou null sem edição. */
  years: { first: number; last: number } | null;
  /** Tem ao menos uma questão oficial publicada, objetiva ou discursiva. */
  available: boolean;
};

export type TrackArea = {
  slug: string; name: string; scope: AreaScope;
  official: number; authored: number; generated: number;
};

export type TrackFormat = {
  id: string; yearFrom: number; yearTo: number; modality: string | null;
  minutes: number; questionCount: number | null; optionCount: number; blocks: BlueprintBlock[];
};

export type TrackEdition = {
  id: string; year: number; modality: string; area: string; title: string; officialUrl: string;
  objectives: number;
  /** Objetivas de área da família (Formação Geral do ENADE). */
  general: number;
  discursive: number;
  /** A prova completa da edição está disponível (formato cadastrado e objetivas suficientes). */
  fullExam: boolean;
  minutes: number | null;
  questionCount: number | null;
};

/** Edição no dossiê: `path` é a página pública dela, ou null (variante sem endereço, só discursivas). */
export type DossierEdition = TrackEdition & { path: string | null };

export type TrackDossier = {
  track: Track;
  /** Título da página da trilha, o mesmo do HTML do servidor. */
  pageTitle: string;
  areas: TrackArea[];
  formats: TrackFormat[];
  editions: DossierEdition[];
  years: { first: number; last: number } | null;
};

type TrackRow = Omit<Track, "family" | "course" | "counts" | "years" | "available"> & TrackCounts & {
  familyId: ExamFamilyId; courseSlug: string; courseName: string; firstYear: number | null; lastYear: number | null;
};

/**
 * Provas da família e do curso da trilha com ao menos uma questão publicada,
 * objetiva ou discursiva. `track` é um parâmetro ($1) ou uma coluna (t.id).
 */
const trackEditionsSql = (track: string) => `
  SELECT s.id,s.year,s.modality,s.area,s.title,s.official_url AS "officialUrl",
    count(e.id)::int AS objectives,
    count(e.id) FILTER (WHERE family_area.name IS NOT NULL)::int AS general,
    (SELECT count(*)::int FROM discursive_question d WHERE d.exam_source_id=s.id) AS discursive,
    (b.id IS NOT NULL AND count(e.id) >= ${MIN_FULL_EXAM_OBJECTIVES}) AS "fullExam",
    b.minutes,b.question_count AS "questionCount"
  FROM exam_track edition_track
  JOIN source_document s ON s.kind='EXAM'
    AND s.exam_family_id=edition_track.exam_family_id AND s.course_slug=edition_track.course_slug
  LEFT JOIN (${eligible("OFFICIAL")}) e ON e.exam_source_id=s.id AND e.origin='OFFICIAL'
  LEFT JOIN question_area family_area ON family_area.exam_family_id=s.exam_family_id AND family_area.name=e.topic
  LEFT JOIN LATERAL exam_blueprint_for(${BLUEPRINT_KEY}) b ON TRUE
  WHERE edition_track.id=${track}
  GROUP BY s.id,b.id,b.minutes,b.question_count
  HAVING count(e.id) > 0 OR EXISTS(SELECT 1 FROM discursive_question d WHERE d.exam_source_id=s.id)`;

// A categoria orienta a descoberta. A procedência e as permissões continuam na família.
const CATEGORY: Record<ExamFamilyId, string> = {
  ENADE: "Graduação",
  PND: "Docência",
  POSCOMP: "Pós-graduação",
};

function toTrack(row: TrackRow): Track {
  const { familyId, courseSlug, courseName, official, authored, generated, discursive, editions, fullExams, firstYear, lastYear, ...base } = row;
  const category = CATEGORY[familyId];
  const { slug, name, fullName, authorCredit } = EXAM_FAMILIES[familyId];
  return {
    ...base,
    family: { id: familyId, slug, name, fullName, category, authorCredit },
    course: { slug: courseSlug, name: courseName },
    counts: { official, authored, generated, discursive, editions, fullExams },
    years: firstYear === null || lastYear === null ? null : { first: firstYear, last: lastYear },
    available: official + discursive > 0,
  };
}

/** Trilhas das famílias ligadas, em ordem de posição; com `id`, só aquela. */
export async function listTracks(id: string | null = null): Promise<Track[]> {
  const rows = (await db.query<TrackRow>(
    `WITH tracks AS (
       SELECT t.id,t.path,t.name,t.description,t.position,t.exam_family_id AS "familyId",
         c.slug AS "courseSlug",c.name AS "courseName"
       FROM exam_track t JOIN exam_course c ON c.slug=t.course_slug
       WHERE t.exam_family_id=ANY($1::text[]) AND ($2::text IS NULL OR t.id=$2))
     SELECT t.id,t.path,t.name,t.description,t."familyId",t."courseSlug",t."courseName",
       objective_counts.official,objective_counts.authored,objective_counts.generated,
       discursive_counts.discursive,edition_counts.editions,edition_counts."fullExams",
       edition_counts."firstYear",edition_counts."lastYear"
     FROM tracks t
     CROSS JOIN LATERAL (
       SELECT count(*) FILTER (WHERE e.origin='OFFICIAL')::int AS official,
         count(*) FILTER (WHERE e.origin='AUTHOR_CREATED' AND NOT v.demonstration)::int AS authored,
         count(*) FILTER (WHERE e.origin='AI_GENERATED')::int AS generated
       FROM (${eligible("MIXED", "t.id")}) e JOIN question_version v ON v.id=e.id
     ) objective_counts
     CROSS JOIN LATERAL (
       SELECT count(*)::int AS discursive FROM discursive_question d
       WHERE ${familyEnabledSql("d")} AND ${discursiveInTrackSql("t.id", "d")}
     ) discursive_counts
     CROSS JOIN LATERAL (
       SELECT count(*)::int AS editions,count(*) FILTER (WHERE x."fullExam")::int AS "fullExams",
         min(x.year)::int AS "firstYear",max(x.year)::int AS "lastYear"
       FROM (${trackEditionsSql("t.id")}) x
     ) edition_counts
     ORDER BY t.position`, [enabledFamilies(), id],
  )).rows;
  return rows.map(toTrack);
}

async function areaCounts(track: string, sources: string[] | null): Promise<TrackArea[]> {
  const counts = (await db.query<{ topic: string; official: number; authored: number; generated: number }>(
    `SELECT e.topic,
       count(*) FILTER (WHERE e.origin='OFFICIAL')::int AS official,
       count(*) FILTER (WHERE e.origin='AUTHOR_CREATED' AND NOT v.demonstration)::int AS authored,
       count(*) FILTER (WHERE e.origin='AI_GENERATED')::int AS generated
     FROM (${eligible("MIXED", "$1", "$2")}) e JOIN question_version v ON v.id=e.id
     GROUP BY e.topic`, [track, sources],
  )).rows;
  const byTopic = new Map(counts.map((row) => [row.topic, row]));
  return (await trackAreas(track)).map((area) => {
    const count = byTopic.get(area.name);
    return { ...area, official: count?.official ?? 0, authored: count?.authored ?? 0, generated: count?.generated ?? 0 };
  });
}

async function formats(track: string): Promise<TrackFormat[]> {
  return (await db.query<TrackFormat>(
    `SELECT b.id,b.year_from AS "yearFrom",b.year_to AS "yearTo",b.modality,b.minutes,
       b.question_count AS "questionCount",b.option_count AS "optionCount",
       COALESCE((SELECT json_agg(json_build_object('label',k.label,'first',k.first_number,'last',k.last_number)
         ORDER BY k.position) FROM exam_blueprint_block k WHERE k.blueprint_id=b.id),'[]'::json) AS blocks
     FROM exam_blueprint b JOIN exam_track t ON t.exam_family_id=b.exam_family_id AND t.course_slug=b.course_slug
     WHERE t.id=$1 ORDER BY b.year_from DESC,b.modality NULLS LAST`, [track],
  )).rows;
}

async function editions(track: string): Promise<TrackEdition[]> {
  return (await db.query<TrackEdition>(
    `SELECT * FROM (${trackEditionsSql("$1")}) x ORDER BY x.year DESC,x.modality,x.title`, [track],
  )).rows;
}

/** Uma edição da trilha (prova pelo id da fonte), com os mesmos números do dossiê; null se não estiver nela. */
export async function trackEdition(track: string, sourceId: string): Promise<TrackEdition | null> {
  return (await db.query<TrackEdition>(
    `SELECT * FROM (${trackEditionsSql("$1")}) x WHERE x.id=$2`, [track, sourceId],
  )).rows[0] ?? null;
}

/** Endereço público de cada prova da trilha (ADR-019), pelo id da fonte. */
async function editionPaths(track: string): Promise<Map<string, string>> {
  const publicTrack = (await publicCatalog()).tracks.find((candidate) => candidate.id === track);
  return new Map(publicTrack?.editions.map((edition) => [edition.sourceId, edition.path]) ?? []);
}

/** Dossiê da página da trilha; 404 se não existir ou se a família estiver desligada. */
export async function trackDossier(id: string, sources: string[] | null = null): Promise<TrackDossier> {
  const [track] = await listTracks(id);
  if (!track) return fail("Trilha não encontrada.", 404);
  const [areas, trackFormats, trackEditions, paths] = await Promise.all([areaCounts(id, sources), formats(id), editions(id), editionPaths(id)]);
  const selected = trackEditions.filter(e => !sources || sources.includes(e.id));
  const years = selected.map(e => e.year);
  return {
    track,
    pageTitle: pageTitles.track(track.name),
    areas,
    formats: sources ? trackFormats.filter(f => selected.some(e =>
      e.year >= f.yearFrom && e.year <= f.yearTo && (!f.modality || f.modality === e.modality))) : trackFormats,
    editions: selected.map((edition) => ({ ...edition, path: paths.get(edition.id) ?? null })),
    years: sources && years.length ? { first: Math.min(...years), last: Math.max(...years) } : track.years,
  };
}
