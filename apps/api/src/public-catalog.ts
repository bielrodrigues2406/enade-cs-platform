import { db } from "./database.js";
import { BLUEPRINT_KEY } from "./exam-blueprint.js";
import type { ExamFamilyId } from "./exam-families.js";
import { siblingAreaSlug } from "./exam-courses.js";
import { eligible } from "./practice-eligibility.js";
import { ttlCache } from "./ttl-cache.js";

// Catálogo das páginas públicas de edição e de questão oficial (ADR-019).
// Lê as questões oficiais publicadas das trilhas servidas, dá a cada edição o
// seu segmento de URL, deixa de fora as variantes que dividiriam um endereço e
// aponta as questões repetidas para a primeira ocorrência (canonical).

/** Modalidades com uma prova por ano na trilha: o segmento é só o ano. */
const YEAR_ONLY_MODALITIES = new Set(["COMUM", "POS_GRADUACAO", "DOCENTE", "CST"]);
/** Preferência do canonical entre modalidades do mesmo ano (ADR-019, item 8). */
const MODALITY_ORDER = ["COMUM", "BACHARELADO", "LICENCIATURA", "CST", "POS_GRADUACAO", "DOCENTE"];
const MODALITY_LABELS: Record<string, string> = { BACHARELADO: "Bacharelado", LICENCIATURA: "Licenciatura" };
/** Enunciado normalizado mais curto que isso (recorte sem transcrição) não é comparado. */
export const MIN_COMPARABLE_PROMPT = 40;
const CATALOG_TTL_MS = 60_000;

/** Uma questão oficial publicada, como sai da consulta do catálogo. */
export type CatalogRow = {
  trackId: string; trackPath: string; trackName: string; trackPosition: number;
  familyId: ExamFamilyId; sourceId: string; year: number; modality: string; area: string;
  examTitle: string; examUrl: string; examSha256: string;
  questionCount: number | null; hasResolution: boolean;
  keyTitle: string; keyUrl: string; keyFinality: string | null;
  versionId: string; number: number; title: string; topic: string; subject: string | null;
  /** Início do enunciado como está no banco; summary() tira os marcadores e faz a linha da lista. */
  excerpt: string;
  /** md5 do enunciado e das alternativas normalizados. */
  fingerprint: string; promptLength: number;
  publishedAt: Date | null;
  /** Recortes mostrados na página (só na apresentação em imagem). */
  imageHashes: string[];
};

export type PublicQuestionRef = {
  versionId: string; number: number; title: string; topic: string; subject: string | null; excerpt: string;
  hasResolution: boolean;
  path: string;
  /** Igual a `path`, salvo quando a mesma questão aparece antes em outra edição. */
  canonicalPath: string;
  publishedAt: Date | null;
  imageHashes: string[];
};

/** Referência pública enxuta. Nunca enviar o texto do índice, excertos ou a chave. */
export function collectionQuestion({ number, topic, subject, path, versionId, hasResolution }: PublicQuestionRef) {
  return { number, topic, subject, path, versionId, hasResolution };
}

export type PublicEdition = {
  trackId: string; sourceId: string; familyId: ExamFamilyId;
  segment: string; path: string;
  /** "ENADE Computação 2021 · Bacharelado", "POSCOMP 2024". */
  label: string;
  /** Sem o nome da trilha ("2021 · Bacharelado"): o item da edição no caminho de navegação. */
  shortLabel: string;
  year: number; modality: string; area: string;
  /** Quantidade de objetivas no formato oficial, mesmo quando só parte está publicada. */
  questionCount: number | null;
  exam: { title: string; url: string };
  /** SHA-256 do PDF da prova: identifica a capa (exam-covers.ts). */
  examSha256: string;
  answerKey: { title: string; url: string; finality: string | null };
  /** Em ordem de número oficial. */
  questions: PublicQuestionRef[];
};

export type PublicTrack = { id: string; path: string; name: string; editions: PublicEdition[] };

export type PublicCatalog = {
  /** Só trilhas com ao menos uma edição pública. */
  tracks: PublicTrack[];
  editionsByPath: ReadonlyMap<string, PublicEdition>;
  questionsByPath: ReadonlyMap<string, { edition: PublicEdition; index: number }>;
};

/** Ano, modalidade e área do caderno: o que identifica a edição na trilha. */
export type EditionKey = { year: number; modality: string; area: string };

/** Caderno de área irmã (SI, ADS…) leva a área no segmento; os demais seguem a regra da modalidade. */
export function editionSegment({ year, modality, area }: EditionKey): string {
  const sibling = siblingAreaSlug(area);
  if (sibling) return `${year}-${sibling}`;
  return YEAR_ONLY_MODALITIES.has(modality) ? String(year) : `${year}-${modality.toLowerCase()}`;
}

export function editionShortLabel({ year, modality, area }: EditionKey): string {
  const qualifier = siblingAreaSlug(area) ? area : MODALITY_LABELS[modality];
  return `${year}${qualifier ? ` · ${qualifier}` : ""}`;
}

export function editionLabel(trackName: string, edition: EditionKey): string {
  return `${trackName} ${editionShortLabel(edition)}`;
}

type Occurrence = { row: CatalogRow; edition: PublicEdition; question: PublicQuestionRef };

/** Monta o catálogo a partir das linhas já ordenadas por trilha, ano, modalidade e número. */
export function buildCatalog(rows: readonly CatalogRow[]): PublicCatalog {
  const tracks = new Map<string, PublicTrack>();
  const editions = new Map<string, PublicEdition>();
  const occurrences: Occurrence[] = [];
  for (const row of rows) {
    const edition = editions.get(row.sourceId) ?? addEdition(row, tracks, editions);
    const path = `${edition.path}/q${row.number}`;
    const question: PublicQuestionRef = {
      versionId: row.versionId, number: row.number, title: row.title, topic: row.topic, subject: row.subject,
      // Uma referência bibliográfica solta não identifica a questão no índice.
      // O enunciado original permanece intacto. SSR e Angular recebem o mesmo trecho.
      excerpt: /https?:\/\/|www\./i.test(row.excerpt) ? row.subject || row.title : row.excerpt,
      hasResolution: row.hasResolution, path, canonicalPath: path, publishedAt: row.publishedAt, imageHashes: row.imageHashes,
    };
    edition.questions.push(question);
    occurrences.push({ row, edition, question });
  }
  const published = dropSharedSegments([...tracks.values()]);
  pointRepeatsToFirst(occurrences.filter((item) => published.has(item.edition)));
  const publicTracks = [...tracks.values()].filter((track) => track.editions.length);
  const editionsByPath = new Map<string, PublicEdition>();
  const questionsByPath = new Map<string, { edition: PublicEdition; index: number }>();
  for (const edition of published) {
    editionsByPath.set(edition.path, edition);
    edition.questions.forEach((question, index) => questionsByPath.set(question.path, { edition, index }));
  }
  return { tracks: publicTracks, editionsByPath, questionsByPath };
}

function addEdition(row: CatalogRow, tracks: Map<string, PublicTrack>, editions: Map<string, PublicEdition>) {
  const segment = editionSegment(row);
  const edition: PublicEdition = {
    trackId: row.trackId, sourceId: row.sourceId, familyId: row.familyId,
    segment, path: `${row.trackPath}/${segment}`,
    label: editionLabel(row.trackName, row),
    shortLabel: editionShortLabel(row),
    year: row.year, modality: row.modality, area: row.area, questionCount: row.questionCount,
    exam: { title: row.examTitle, url: row.examUrl },
    examSha256: row.examSha256,
    answerKey: { title: row.keyTitle, url: row.keyUrl, finality: row.keyFinality },
    questions: [],
  };
  editions.set(row.sourceId, edition);
  const track = tracks.get(row.trackId) ?? { id: row.trackId, path: row.trackPath, name: row.trackName, editions: [] };
  tracks.set(row.trackId, track);
  track.editions.push(edition);
  return edition;
}

/**
 * Variantes (tipos da PND, Provas das Licenciaturas 2024) cairiam no mesmo
 * endereço: nenhuma delas fica pública até existir a regra de variante.
 */
function dropSharedSegments(tracks: PublicTrack[]): Set<PublicEdition> {
  const kept = new Set<PublicEdition>();
  for (const track of tracks) {
    const uses = new Map<string, number>();
    for (const edition of track.editions) uses.set(edition.segment, (uses.get(edition.segment) ?? 0) + 1);
    track.editions = track.editions.filter((edition) => uses.get(edition.segment) === 1);
    for (const edition of track.editions) kept.add(edition);
  }
  return kept;
}

/** A mesma questão na mesma família e ano (Formação Geral) aponta o canonical para a primeira ocorrência. */
function pointRepeatsToFirst(occurrences: Occurrence[]): void {
  const groups = new Map<string, Occurrence[]>();
  for (const item of occurrences) {
    if (item.row.promptLength < MIN_COMPARABLE_PROMPT) continue;
    const key = `${item.row.familyId}|${item.row.year}|${item.row.fingerprint}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const [first] = [...group].sort(canonicalOrder);
    for (const item of group) item.question.canonicalPath = first.question.path;
  }
}

function canonicalOrder(a: Occurrence, b: Occurrence): number {
  return a.row.trackPosition - b.row.trackPosition
    || modalityRank(a.row.modality) - modalityRank(b.row.modality)
    || a.row.number - b.row.number;
}

function modalityRank(modality: string): number {
  const rank = MODALITY_ORDER.indexOf(modality);
  return rank < 0 ? MODALITY_ORDER.length : rank;
}

// Mesma seleção do treino (`eligible`), restrita à origem oficial e às trilhas
// das famílias servidas. A versão é sempre a atual da questão.
const CATALOG_SQL = `
  SELECT t.id AS "trackId",t.path AS "trackPath",t.name AS "trackName",t.position AS "trackPosition",
    s.exam_family_id AS "familyId",s.id AS "sourceId",s.year,s.modality,s.area,
    s.title AS "examTitle",s.official_url AS "examUrl",s.sha256 AS "examSha256",
    k.title AS "keyTitle",k.official_url AS "keyUrl",k.key_finality AS "keyFinality",
    q.id AS "versionId",q.source_question_number AS number,q.title,q.topic,btrim(q.subject) AS subject,
    b.question_count AS "questionCount",
    -- D26: o ENEM continua sem resolução até a liberação editorial por área.
    (s.exam_family_id <> 'ENEM' AND q.explanation ~ '[^[:space:]]') AS "hasResolution",
    -- Sem juntar as linhas: os marcadores de código e de figura ocupam linhas próprias.
    left(q.prompt, 600) AS excerpt,
    md5(normalized.prompt || '|' || normalized.options) AS fingerprint,
    char_length(normalized.prompt) AS "promptLength",
    COALESCE((SELECT max(ev.created_at) FROM editorial_event ev
      WHERE ev.version_id=q.id AND ev.event_type='PUBLISHED'), q.reviewed_at) AS "publishedAt",
    -- Só a questão apresentada como imagem mostra os recortes na página.
    CASE WHEN q.presentation='IMAGE' THEN ARRAY(SELECT i.asset_sha256 FROM question_version_image i
      WHERE i.version_id=q.id ORDER BY i.position) ELSE '{}' END AS "imageHashes"
  FROM (${eligible("OFFICIAL")}) e
  JOIN question_version q ON q.id=e.id AND q.origin='OFFICIAL'
  JOIN source_document s ON s.id=q.exam_source_id
  JOIN source_document k ON k.id=q.key_source_id
  JOIN exam_track t ON t.exam_family_id=s.exam_family_id AND t.course_slug=s.course_slug
  LEFT JOIN LATERAL exam_blueprint_for(${BLUEPRINT_KEY}) b ON TRUE
  CROSS JOIN LATERAL (
    SELECT btrim(lower(regexp_replace(q.prompt, '\\s+', ' ', 'g'))) AS prompt,
      COALESCE((SELECT string_agg(btrim(lower(regexp_replace(o.text, '\\s+', ' ', 'g'))), '|' ORDER BY o.position)
        FROM question_option o WHERE o.question_id=q.id), '') AS options
  ) normalized
  ORDER BY t.position,s.year DESC,s.modality,q.source_question_number`;

export async function loadCatalog(): Promise<PublicCatalog> {
  return buildCatalog((await db.query<CatalogRow>(CATALOG_SQL)).rows);
}

/** Catálogo com cache de 60 s, compartilhado pelo HTML do servidor, pelo sitemap e pela API. */
export const publicCatalog = ttlCache(loadCatalog, CATALOG_TTL_MS);
