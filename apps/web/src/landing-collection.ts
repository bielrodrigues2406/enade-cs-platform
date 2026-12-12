import type { ExamTrack } from "./exam-tracks";

// Acervo da página inicial (PORT-1d): as estantes por trilha vêm de
// GET /api/collection e os nomes, de GET /api/tracks; a busca "Isso já caiu?"
// é GET /api/search. Aqui ficam só as regras puras (estantes, leque, textos e a
// linha de contagem), testadas em tests/landing-collection.test.ts.

export type CoverImage = { url: string; width: number; height: number };
export type CollectionQuestion = {
  versionId: string;
  number: number;
  topic: string;
  subject: string | null;
  path: string;
  hasResolution: boolean;
};
export type CollectionEdition = {
  path: string;
  shortLabel: string;
  year: number;
  questionCount: number | null;
  cover: { titlePage: boolean; images: CoverImage[] } | null;
  questions: CollectionQuestion[];
};
export type Collection = { tracks: { id: string; editions: CollectionEdition[] }[] };

export type SearchResult = {
  query: string;
  track: string | null;
  partial: boolean;
  total: number;
  editions: { path: string; numbers: number[] }[];
  tracks: { id: string; total: number }[];
  suggestions: { term: string; total: number }[];
};

/** Capa de uma prova na estante: a página 1 do PDF oficial, em duas larguras. */
export type BookCover = { small: string; large: string; titlePage: boolean };
export type ShelfBook = {
  path: string;
  year: number;
  /** "Bacharelado", "Licenciatura" ou null quando a edição não tem modalidade no nome. */
  degree: string | null;
  numbers: number[];
  firstPath: string;
  cover: BookCover | null;
};
export type Shelf = { track: ExamTrack; books: ShelfBook[]; questions: number; first: number; last: number };
export type CollectionFacts = { editions: number; questions: number; first: number; last: number };

/** Leque da página inicial, escolhido a dedo: os dois exames e as capas de cor mais marcada. */
export const HOME_FAN = [
  "/enade/computacao/2021-bacharelado",
  "/enade/computacao/2017-bacharelado",
  "/poscomp/2025",
  "/enade/computacao/2014-bacharelado",
  "/enade/computacao/2005",
];
/** O leque abre no máximo cinco cadernos, sempre em número ímpar (um no centro). */
const FAN_SIZE = 5;
/** Cursos fora do escopo citados, no máximo, quando o assunto não caiu no escopo. */
const ELSEWHERE_LIMIT = 3;

/** Gênero do nome da prova, para o artigo: "do ENADE", "na PND" (a Prova Nacional Docente). */
const FEMININE_FAMILIES = new Set(["PND"]);
/** Artigo antes da banca: "gabarito do Inep", "gabarito da SBC". */
const CREDIT_ARTICLE: Record<string, string> = { Inep: "do", SBC: "da" };

export const plural = (count: number, one: string, many: string) =>
  `${count.toLocaleString("pt-BR")} ${count === 1 ? one : many}`;

/** "ENADE Computação e POSCOMP", "A, B e C". */
export const joinNames = (names: readonly string[]) =>
  names.length > 1 ? `${names.slice(0, -1).join(", ")} e ${names.at(-1)}` : names[0] ?? "";

const feminine = (track: ExamTrack) => FEMININE_FAMILIES.has(track.family.id);
/** "do ENADE Computação", "da PND Computação". */
export const ofTrack = (track: ExamTrack) => `${feminine(track) ? "da" : "do"} ${track.name}`;
/** "no POSCOMP", "na PND Computação". */
export const inTrack = (track: ExamTrack) => `${feminine(track) ? "na" : "no"} ${track.name}`;
export const ofCredit = (credit: string) => `${CREDIT_ARTICLE[credit] ?? "de"} ${credit}`;

/** "2021 · Bacharelado" → "Bacharelado"; "2026" → null. */
export function degreeOf(shortLabel: string): string | null {
  const [, degree] = shortLabel.split(" · ");
  return degree?.trim() || null;
}

function bookCover(edition: CollectionEdition): BookCover | null {
  const images = [...(edition.cover?.images ?? [])].sort((a, b) => a.width - b.width);
  if (!edition.cover || !images.length) return null;
  return { small: images[0].url, large: images.at(-1)!.url, titlePage: edition.cover.titlePage };
}

/**
 * Uma estante por trilha disponível que tenha edições no acervo, na ordem de
 * GET /api/tracks; as provas na ordem do catálogo (a mais recente primeiro).
 */
export function buildShelves(tracks: readonly ExamTrack[], collection: Collection): Shelf[] {
  const editionsByTrack = new Map(collection.tracks.map((track) => [track.id, track.editions]));
  return tracks.flatMap((track) => {
    const editions = (editionsByTrack.get(track.id) ?? []).filter((edition) => edition.questions.length);
    if (!track.available || !editions.length) return [];
    const books = editions.map((edition) => ({
      path: edition.path,
      year: edition.year,
      degree: degreeOf(edition.shortLabel),
      numbers: edition.questions.map((question) => question.number),
      firstPath: edition.questions[0].path,
      cover: bookCover(edition),
    }));
    const years = books.map((book) => book.year);
    return [{
      track,
      books,
      questions: books.reduce((sum, book) => sum + book.numbers.length, 0),
      first: Math.min(...years),
      last: Math.max(...years),
    }];
  });
}

export function collectionFacts(shelves: readonly Shelf[]): CollectionFacts | null {
  if (!shelves.length) return null;
  return {
    editions: shelves.reduce((sum, shelf) => sum + shelf.books.length, 0),
    questions: shelves.reduce((sum, shelf) => sum + shelf.questions, 0),
    first: Math.min(...shelves.map((shelf) => shelf.first)),
    last: Math.max(...shelves.map((shelf) => shelf.last)),
  };
}

/**
 * Cadernos do leque, da frente para trás: os escolhidos que estão no acervo e
 * têm capa de verdade (o POSCOMP 2026 começa na questão 1), completados pelos
 * mais recentes; em número ímpar, até cinco.
 */
export function fanPaths(shelves: readonly Shelf[], preferred: readonly string[] = HOME_FAN): string[] {
  const covered = shelves.flatMap((shelf) => shelf.books).filter((book) => book.cover?.titlePage).map((book) => book.path);
  const picked = [...preferred.filter((path) => covered.includes(path)), ...covered.filter((path) => !preferred.includes(path))]
    .slice(0, FAN_SIZE);
  return picked.length % 2 ? picked : picked.slice(0, -1);
}

/**
 * "As provas oficiais do ENADE Computação e do POSCOMP, questão por questão…",
 * com as trilhas que já têm questões: sai de GET /api/tracks, já carregado,
 * para o texto não mudar quando o acervo chega.
 */
export function leadText(tracks: readonly ExamTrack[]): string {
  const names = joinNames(tracks.filter((track) => track.available).map(ofTrack));
  const exams = names ? `As provas oficiais ${names}` : "As provas oficiais";
  return `${exams}, questão por questão, com o gabarito da banca. Resolva no navegador, confira cada resposta e volte ao que errou.`;
}

/** "9 provas, 2005–2021, gabarito do Inep". */
export function shelfNote(shelf: Shelf): string {
  const years = shelf.first === shelf.last ? String(shelf.first) : `${shelf.first}–${shelf.last}`;
  return `${plural(shelf.books.length, "prova", "provas")}, ${years}, gabarito ${ofCredit(shelf.track.family.authorCredit)}`;
}

/** "320 do ENADE, 292 do POSCOMP": quanto do achado vem de cada exame, sem quebrar o par. */
export function splitText(split: readonly { label: string; total: number }[]): string {
  return split.map((part) => `${part.total.toLocaleString("pt-BR")} ${part.label}`.replaceAll(" ", "\u00a0")).join(", ");
}

/** Números das questões achadas, pelo endereço da prova. */
export function hitsByEdition(result: SearchResult | null): ReadonlyMap<string, readonly number[]> {
  return new Map((result?.editions ?? []).map((edition) => [edition.path, edition.numbers]));
}

/** Linha abaixo do campo de busca, como dados; o modelo decide a marcação. */
export type CountLine =
  | { kind: "idle"; questions: number; editions: number }
  | { kind: "found"; query: string; total: number; editions: number; ofEditions: number; split: { label: string; total: number }[] }
  | { kind: "none"; query: string; where: string; elsewhere: { trackId: string; label: string; total: number }[]; more: number };

/**
 * `scope` é a trilha escolhida, ou null para o acervo inteiro. `shown` é o
 * assunto mostrado: vazio enquanto a palavra mal começou e não há resultado.
 */
export function countLine(shelves: readonly Shelf[], scope: string | null, shown: string, result: SearchResult | null): CountLine {
  const inScope = scope ? shelves.filter((shelf) => shelf.track.id === scope) : shelves;
  const facts = collectionFacts(inScope) ?? { editions: 0, questions: 0, first: 0, last: 0 };
  if (!shown || !result) return { kind: "idle", questions: facts.questions, editions: facts.editions };
  if (!result.total) {
    const scopeShelf = scope ? shelves.find((shelf) => shelf.track.id === scope) : null;
    const others = scope
      ? result.tracks.filter((track) => track.id !== scope && track.total > 0).sort((a, b) => b.total - a.total)
      : [];
    const named = others.slice(0, ELSEWHERE_LIMIT).map((track) => ({
      trackId: track.id,
      label: `${plural(track.total, "questão", "questões")} ${trackLabel(shelves, track.id)}`,
      total: track.total,
    }));
    return { kind: "none", query: shown, where: scopeShelf ? inTrack(scopeShelf.track) : "no acervo", elsewhere: named, more: others.length - named.length };
  }
  const split = !scope && shelves.length > 1
    ? shelves.map((shelf) => ({
      label: `${feminine(shelf.track) ? "da" : "do"} ${shelf.track.family.name}`,
      total: result.tracks.find((track) => track.id === shelf.track.id)?.total ?? 0,
    }))
    : [];
  return { kind: "found", query: shown, total: result.total, editions: result.editions.length, ofEditions: facts.editions, split };
}

function trackLabel(shelves: readonly Shelf[], trackId: string): string {
  const shelf = shelves.find((item) => item.track.id === trackId);
  return shelf ? ofTrack(shelf.track) : "";
}

/** Endereços e áreas vêm do acervo. A busca devolve só os números encontrados. */
export function searchRows(
  collection: Collection, tracks: readonly ExamTrack[], scope: string | null,
  hits: ReadonlyMap<string, readonly number[]> | null, resolved: boolean,
) {
  if (!hits && !resolved) return [];
  return collection.tracks.flatMap((track) => {
    if (scope && scope !== track.id) return [];
    const name = tracks.find((item) => item.available && item.id === track.id)?.name;
    if (!name) return [];
    return track.editions.flatMap((edition) => {
      const numbers = hits && new Set(hits.get(edition.path));
      return edition.questions
        .filter((question) => (!numbers || numbers.has(question.number)) && (!resolved || question.hasResolution))
        .map((question) => ({ question, label: `${name} ${edition.shortLabel}` }));
    });
  });
}

/** A numeração vem do PDF. Uma lacuna fica visível, sem criar um link falso. */
export function examMap(edition: CollectionEdition) {
  const byNumber = new Map(edition.questions.map((question) => [question.number, question]));
  const length = Math.max(edition.questionCount ?? 0, ...byNumber.keys());
  return Array.from({ length }, (_, index) => ({
    number: index + 1,
    question: byNumber.get(index + 1),
  }));
}

export function questionNumber(value: number): string {
  return String(value).padStart(2, "0");
}

/** Endereço da busca no servidor. */
export function searchUrl(query: string, scope: string | null, resolved = false): string {
  const params = new URLSearchParams({ q: query });
  if (scope) params.set("track", scope);
  if (resolved) params.set("resolved", "1");
  return `/api/search?${params}`;
}
