import { SECTION_PATHS, type StudyCapabilities } from "./study-navigation";

/**
 * Contrato tipado e roteamento puro das trilhas multiexame (ADR-017/018, PR 2b).
 * Não mantém lista fixa de exames nem de áreas: os dados vêm de GET /api/tracks.
 */

export type ExamFamilySummary = {
  id: string;
  slug: string;
  name: string;
  fullName: string;
  category?: string;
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

export type Program = { id: string; name: string; degree: string | null; paths: string[] };

/** "Ciência da Computação · Bacharelado", "Redes de Computadores". */
export const programLabel = (program: Program) => [program.name, program.degree].filter(Boolean).join(" · ");

/** As palavras de um texto sem acento nem maiúscula, para comparar com o que a pessoa digitou. */
export const plainWords = (text: string) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().split(/\s+/).filter(Boolean);

export type ExamTrack = {
  programs?: Program[];
  id: string;
  path: string;
  name: string;
  description: string;
  family: ExamFamilySummary;
  course: { slug: string; name: string };
  counts: TrackCounts;
  /** Anos da primeira e da última edição, ou null sem edição. */
  years: { first: number; last: number } | null;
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
  /** Página pública da edição (ADR-019), ou null quando ela não tem endereço próprio. */
  path: string | null;
};

export type TrackDossier = {
  track: ExamTrack;
  /** Título da página da trilha, o mesmo do HTML do servidor. */
  pageTitle: string;
  areas: TrackArea[];
  formats: TrackFormat[];
  editions: TrackEdition[];
  years: { first: number; last: number } | null;
};

const RESERVED_ROOTS = new Set([
  ...Object.values(SECTION_PATHS).map((path) => path.replace(/^\//, "")).filter(Boolean),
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
export function withTrackParam(endpoint: string, trackId: string | null | undefined, program?: string | null): string {
  if (!trackId) return endpoint;
  const separator = endpoint.includes("?") ? "&" : "?";
  return `${endpoint}${separator}track=${encodeURIComponent(trackId)}` + (program ? "&program=" + encodeURIComponent(program) : "");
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

/**
 * O que distingue um caderno dos outros do mesmo ano: o nome do curso. Em Ciência
 * da Computação quem distingue é a habilitação, e fora da graduação, a modalidade.
 */
export function courseLabel(modality: string, area?: string | null): string {
  const named = area && area !== "Ciência da Computação" && ["BACHARELADO", "LICENCIATURA", "CST"].includes(modality);
  return named ? area : modalityLabel(modality);
}

/** Duração legível a partir dos minutos do exam_blueprint (ex.: 240 -> "4 h"), ou null quando ausente. */
export function formatMinutesLabel(minutes: number | null | undefined): string | null {
  if (!minutes || minutes <= 0) return null;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

/** Formato vigente da trilha: o de início mais recente que tem blocos de questões. */
export function latestFormat(formats: readonly TrackFormat[]): TrackFormat | null {
  return formats.filter((format) => format.blocks.length > 0).reduce<TrackFormat | null>(
    (latest, format) => (!latest || format.yearFrom > latest.yearFrom ? format : latest),
    null,
  );
}

const blockSize = (block: TrackFormatBlock) => block.last - block.first + 1;
const questionsLabel = (count: number) => `${count} ${count === 1 ? "questão" : "questões"}`;

/** "70 questões · 4 h · 4 alternativas", só com o que o formato informa. */
export function formatFactsLabel(format: TrackFormat): string {
  const questions = format.questionCount ?? format.blocks.reduce((total, block) => total + blockSize(block), 0);
  return [questionsLabel(questions), formatMinutesLabel(format.minutes), `${format.optionCount} alternativas`]
    .filter(Boolean)
    .join(" · ");
}

/** Descrição do mapa de blocos para leitores de tela. */
export function formatMapLabel(format: TrackFormat): string {
  const parts = format.blocks.map((block) => `${questionsLabel(blockSize(block))} de ${block.label}`);
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} e ${parts.at(-1)}` : parts[0] ?? "";
  return `Mapa da prova: ${list}.`;
}

/** Uma família na estante de provas, com as trilhas dela na ordem da API. */
export type ShelfFamily = { family: ExamFamilySummary; tracks: ExamTrack[] };

/**
 * Agrupa as trilhas por família, na ordem em que a API as entrega. As
 * disponíveis vêm antes das que ainda estão em preparação, dentro de cada
 * família; a família sem nenhuma disponível vai para o fim da estante.
 */
export function shelfFamilies(tracks: readonly ExamTrack[]): ShelfFamily[] {
  const byFamily = new Map<string, ShelfFamily>();
  for (const track of tracks) {
    const group = byFamily.get(track.family.id) ?? { family: track.family, tracks: [] };
    group.tracks.push(track);
    byFamily.set(track.family.id, group);
  }
  const groups = [...byFamily.values()].map((group) => ({
    family: group.family,
    tracks: [...group.tracks.filter((track) => track.available), ...group.tracks.filter((track) => !track.available)],
  }));
  const hasAvailable = (group: ShelfFamily) => group.tracks.some((track) => track.available);
  return [...groups.filter(hasAvailable), ...groups.filter((group) => !hasAvailable(group))];
}

/** Busca na estante por família, nome completo, curso ou banca, sem acento e sem caixa. */
export function matchesShelfQuery(track: ExamTrack, query: string): boolean {
  const terms = plainWords(query);
  if (!terms.length) return true;
  const haystack = plainWords([track.name, track.family.name, track.family.fullName, track.family.category, track.family.authorCredit, track.course.name].join(" ")).join(" ");
  return terms.every((term) => haystack.includes(term));
}

/** "246 questões oficiais", no singular quando é uma. */
export function officialCountLabel(track: ExamTrack): string {
  const official = track.counts.official;
  return `${official.toLocaleString("pt-BR")} ${official === 1 ? "questão oficial" : "questões oficiais"}`;
}

/** "9 edições", no singular quando é uma. */
export function editionsCountLabel(track: ExamTrack): string {
  const editions = track.counts.editions;
  return `${editions} ${editions === 1 ? "edição" : "edições"}`;
}

/** "2005–2021", "2024" com um ano só, ou null sem edição. */
export function yearsLabel(track: Pick<ExamTrack, "years">): string | null {
  const years = track.years;
  if (!years) return null;
  return years.first === years.last ? String(years.first) : `${years.first}–${years.last}`;
}

/** Linha da estante abaixo do curso: "9 edições · 2005–2021 · 8 provas completas · 39 discursivas". */
export function shelfMetaLabel(track: ExamTrack): string {
  const { fullExams, discursive } = track.counts;
  return [
    editionsCountLabel(track),
    yearsLabel(track),
    fullExams ? `${fullExams} ${fullExams === 1 ? "prova completa" : "provas completas"}` : null,
    discursive ? `${discursive} ${discursive === 1 ? "discursiva" : "discursivas"}` : null,
  ].filter(Boolean).join(" · ");
}

/** "520 questões oficiais com gabarito", somando as provas disponíveis da estante. */
export function officialTotalLabel(tracks: readonly ExamTrack[]): string {
  const total = tracks.filter((track) => track.available).reduce((sum, track) => sum + track.counts.official, 0);
  return `${total.toLocaleString("pt-BR")} ${total === 1 ? "questão oficial" : "questões oficiais"} com gabarito`;
}

/**
 * Capacidades da trilha aberta. Sem trilha (lista ainda não carregada ou
 * instalação sem trilhas), tudo fica disponível, como antes do multiexame.
 * Biblioteca e flashcards vêm do núcleo de Computação, que vale para as
 * trilhas desse curso.
 */
export function trackCapabilities(track: ExamTrack | null | undefined): StudyCapabilities {
  return {
    discursive: !track || track.counts.discursive > 0,
    answerKey2026: supportsEnade2026Format(track?.id),
    library: !track || track.course.slug === "computacao",
  };
}

/** Slug usado no atributo [data-exam] do shell para o token --color-exam-spine. */
export function trackSpineSlug(track: Pick<ExamTrack, "family"> | null | undefined): string {
  return track?.family.slug || "enade";
}

/** O simulado no formato ENADE 2026 pertence exclusivamente à trilha ENADE Computação (API.md). */
export function supportsEnade2026Format(trackId: string | null | undefined): boolean {
  return !trackId || trackId === "enade-computacao";
}
