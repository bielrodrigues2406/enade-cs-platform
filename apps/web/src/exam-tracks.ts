/**
 * Contrato tipado e roteamento puro das trilhas multiexame (ADR-017/018, PR 2b).
 * Não mantém lista fixa de exames nem de áreas: os dados vêm de GET /api/tracks.
 */

export type ExamFamilySummary = {
  id: string;
  slug: string;
  name: string;
  fullName: string;
  authorCredit: string;
};

export type TrackCounts = {
  official: number;
  authored: number;
  generated: number;
  discursive: number;
  editions: number;
  fullExams: number;
};

export type ExamTrack = {
  id: string;
  path: string;
  name: string;
  description: string;
  family: ExamFamilySummary;
  course: { slug: string; name: string };
  counts: TrackCounts;
  available: boolean;
};

export type TrackArea = {
  slug: string;
  name: string;
  scope: "FAMILY" | "COURSE";
  official: number;
  authored: number;
  generated: number;
};

export type TrackFormatBlock = {
  label: string;
  first: number;
  last: number;
};

export type TrackFormat = {
  id: string;
  yearFrom: number;
  yearTo: number;
  modality: string | null;
  minutes: number;
  questionCount: number | null;
  optionCount: number;
  blocks: TrackFormatBlock[];
};

export type TrackEdition = {
  id: string;
  year: number;
  modality: string;
  area: string;
  title: string;
  officialUrl: string;
  objectives: number;
  general: number;
  discursive: number;
  fullExam: boolean;
  minutes: number | null;
  questionCount: number | null;
};

export type TrackDossier = {
  track: ExamTrack;
  areas: TrackArea[];
  formats: TrackFormat[];
  editions: TrackEdition[];
  years: { first: number; last: number } | null;
};

const RESERVED_ROOTS = new Set([
  "questoes",
  "gabarito-2026",
  "caderno",
  "treino",
  "provas",
  "discursivas",
  "flashcards",
  "biblioteca",
  "conquistas",
  "perfil",
  "curadoria",
  "administracao",
  "aulas",
  "api",
]);

const SEGMENT = "[a-z][a-z0-9-]{1,39}";
const TRACK_PATH = new RegExp(`^/(${SEGMENT})(?:/(${SEGMENT}))?/?$`);

export type ParsedTrackPath = {
  canonicalPath: string;
  familySlug: string;
  courseSlug: string | null;
};

/**
 * Reconhece caminhos públicos de trilha (/<família> ou /<família>/<curso>),
 * rejeitando rotas internas da aplicação e caminhos malformados.
 */
export function parseTrackPath(path: string): ParsedTrackPath | null {
  if (!path || path.length > 100) return null;
  const match = TRACK_PATH.exec(path);
  if (!match) return null;
  const [, familySlug, courseSlug = null] = match;
  if (RESERVED_ROOTS.has(familySlug)) return null;
  if (familySlug.includes("--") || courseSlug?.includes("--")) return null;
  if (familySlug.endsWith("-") || courseSlug?.endsWith("-")) return null;
  const canonicalPath = courseSlug ? `/${familySlug}/${courseSlug}` : `/${familySlug}`;
  return { canonicalPath, familySlug, courseSlug };
}

/** Localiza uma trilha publicada pelo caminho canônico (ignorando barra final). */
export function findTrackByPath(tracks: readonly ExamTrack[], path: string): ExamTrack | null {
  const parsed = parseTrackPath(path);
  if (!parsed) return null;
  return tracks.find((track) => track.path === parsed.canonicalPath) ?? null;
}

/** Acrescenta ?track=... (ou &track=...) apenas quando há uma trilha ativa selecionada. */
export function withTrackParam(endpoint: string, trackId: string | null | undefined): string {
  if (!trackId) return endpoint;
  const separator = endpoint.includes("?") ? "&" : "?";
  return `${endpoint}${separator}track=${encodeURIComponent(trackId)}`;
}

const MODALITIES: Record<string, string> = {
  BACHARELADO: "Bacharelado",
  LICENCIATURA: "Licenciatura",
  CST: "Curso superior de tecnologia",
  COMUM: "Caderno compartilhado",
  POS_GRADUACAO: "Pós-graduação",
  DOCENTE: "Docente",
};

/** Rótulo legível de todas as modalidades oficiais (nunca achatadas, D22). */
export function modalityLabel(modality: string): string {
  return MODALITIES[modality] ?? modality;
}

const FAMILY_NAMES: Record<string, string> = {
  ENADE: "ENADE",
  POSCOMP: "POSCOMP",
  PND: "PND",
};

/** Nome curto da família de exame para cabeçalhos e metadados de edição. */
export function examFamilyLabel(family: string | null | undefined): string {
  if (!family) return "ENADE";
  return FAMILY_NAMES[family] ?? family;
}

/** Duração legível a partir dos minutos do exam_blueprint (ex.: 240 -> "4 h"). */
export function formatMinutesLabel(minutes: number | null | undefined): string {
  const total = minutes && minutes > 0 ? minutes : 240;
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

/** Slug usado no atributo [data-exam] do shell para o token --color-exam-spine. */
export function trackSpineSlug(track: Pick<ExamTrack, "family"> | null | undefined): string {
  return track?.family.slug || "enade";
}

/** O simulado no formato ENADE 2026 pertence exclusivamente à trilha ENADE Computação (API.md). */
export function supportsEnade2026Format(trackId: string | null | undefined): boolean {
  return !trackId || trackId === "enade-computacao";
}
