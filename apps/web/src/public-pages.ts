import type { ExamTrack } from "./exam-tracks";

/**
 * Páginas públicas de edição e de questão oficial (ADR-019): contrato da API
 * e leitura do endereço. O servidor entrega a mesma página em HTML (a prévia,
 * ver page-preview.ts); a web a troca pela versão em que se responde.
 */

/** D10: null é o gabarito definitivo verificado antes da regra; ONLY_PUBLISHED, o único publicado, sem se declarar definitivo. */
export type KeyFinality = "DECLARED" | "ONLY_PUBLISHED" | null;
export type PublicKey = { title: string; url: string; finality: KeyFinality };
export type PublicTrackRef = { id: string; path: string; name: string };
export type PublicFamily = { id: string; name: string; fullName: string; authorCredit: string };

export type PublicEditionSummary = {
  path: string;
  segment: string;
  /** "ENADE Computação 2021 · Bacharelado", "POSCOMP 2024". */
  label: string;
  /** Sem o nome da trilha ("2021 · Bacharelado"), para o caminho de navegação. */
  shortLabel: string;
  year: number;
  modality: string;
  area: string;
  exam: { title: string; url: string };
  answerKey: PublicKey;
  questionCount: number;
};

export type PublicEditionQuestion = {
  number: number;
  path: string;
  canonicalPath: string;
  title: string;
  topic: string;
  /** Início do enunciado em uma linha, o mesmo da prévia. */
  excerpt: string;
};

/** GET /api/tracks/:trackId/editions/:segment. */
export type PublicEdition = PublicEditionSummary & {
  pageTitle: string;
  track: PublicTrackRef;
  family: PublicFamily;
  /** Id da prova em /provas; só vale com `fullExam`. */
  editionId: string;
  fullExam: boolean;
  minutes: number | null;
  questions: PublicEditionQuestion[];
  firstImage?: { url: string; byteSize: number } | null;
};

export type PublicQuestionLink = { number: number; path: string; title: string };

/**
 * GET /api/tracks/:trackId/editions/:segment/questions/:number, só os campos
 * que a web usa. O recorte público adianta a leitura. A versão exibida vem da sessão
 * (GET /api/questions/:versionId), a mesma do banco, que guarda a resposta.
 */
export type PublicQuestion = {
  presentation: "TEXT" | "IMAGE";
  images?: { url: string; width: number; height: number; page: number; byteSize?: number }[];
  coverUrl?: string | null;
  path: string;
  canonicalPath: string;
  pageTitle: string;
  number: number;
  versionId: string;
  title: string;
  track: PublicTrackRef;
  edition: PublicEditionSummary;
  family: PublicFamily;
  officialAnswer: { letter: string; key: PublicKey & { page: number } };
  /** Posição na edição, a partir de 1, entre `total` questões publicadas. */
  position: number;
  total: number;
  previous: PublicQuestionLink | null;
  next: PublicQuestionLink | null;
};

/** Endereço abaixo de uma trilha: edição, questão ou inexistente (404 no servidor). */
export type PublicAddress =
  | { kind: "edition"; track: ExamTrack; segment: string; path: string }
  | { kind: "question"; track: ExamTrack; segment: string; number: number; path: string }
  | { kind: "missing"; track: ExamTrack; path: string };

/** Ano, com modalidade ou área irmã (`2021-sistemas-de-informacao`); igual em apps/api/src/public-pages.ts. */
const SEGMENT = /^\d{4}(?:-[a-z]{3,20}(?:-[a-z]{1,20}){0,5})?$/;
const QUESTION = /^q([1-9]\d{0,2})$/;

/**
 * Lê /enade/computacao/2021-bacharelado ou …/q14. Qualquer outro caminho
 * abaixo de uma trilha disponível é "missing", como no servidor; fora delas,
 * null. A trilha mais específica vence (/poscomp/x antes de /poscomp).
 */
export function parsePublicAddress(tracks: readonly ExamTrack[], pathname: string): PublicAddress | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const track = tracks
    .filter((candidate) => candidate.available && path.startsWith(`${candidate.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0];
  if (!track) return null;
  const [segment, question, ...rest] = path.slice(track.path.length + 1).split("/");
  if (rest.length || !SEGMENT.test(segment)) return { kind: "missing", track, path };
  if (question === undefined) return { kind: "edition", track, segment, path };
  const number = QUESTION.exec(question)?.[1];
  return number ? { kind: "question", track, segment, number: Number(number), path } : { kind: "missing", track, path };
}

export function editionEndpoint(trackId: string, segment: string): string {
  return `/api/tracks/${encodeURIComponent(trackId)}/editions/${encodeURIComponent(segment)}`;
}

export function questionEndpoint(trackId: string, segment: string, number: number): string {
  return `${editionEndpoint(trackId, segment)}/questions/${number}`;
}

/** Mesmo rótulo da prévia: o gabarito é o único publicado (D10) ou definitivo. */
export function keyLabel(finality: KeyFinality | undefined): string {
  return finality === "ONLY_PUBLISHED" ? "Gabarito publicado" : "Gabarito definitivo";
}

/** Clique comum num link: Ctrl, Cmd, Shift ou o botão do meio abrem outra aba, como o navegador faria. */
export function isPlainClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

/** Título da página não encontrada: o mesmo do servidor (pageTitles.missing em page-head.ts). */
export const MISSING_PAGE_TITLE = "Página não encontrada · Caderno";
/** Título do index.html, das telas sem página pública. */
export const DEFAULT_PAGE_TITLE = "Caderno · provas oficiais com gabarito, questão por questão";
