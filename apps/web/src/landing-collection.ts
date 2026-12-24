import { HOME_FAN } from "../../api/src/home-fan";
import { programLabel, type ExamTrack } from "./exam-tracks";

// Acervo da página inicial (PORT-1d): as estantes por trilha vêm de
// GET /api/collection/index e os nomes, de GET /api/tracks; a busca "Isso já caiu?"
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
  /** Endereço do caderno para folhear, quando as páginas da prova já existem. */
  booklet?: string | null;
  questions: CollectionQuestion[];
};
export type Collection = { tracks: { id: string; editions: CollectionEdition[] }[] };

export type ShelfEdition = Omit<CollectionEdition, "questions"> & { firstPath: string | null; numbers: number[] };
export type ShelfIndex = { tracks: { id: string; editions: ShelfEdition[] }[] };

export type SearchResult = {
  query: string;
  track: string | null;
  partial: boolean;
  total: number;
  editions: { path: string; numbers: number[] }[];
  tracks: { id: string; total: number }[];
  suggestions: { term: string; total: number }[];
};

export type SearchPage = SearchResult & {
  page: { items: { label: string; question: CollectionQuestion }[]; next: string | null };
};

/** O caminho pode vir de um marcador local. Só enviar o caminho público da edição. */
export function editionMapUrl(path: string) {
  const edition = path.replace(/\/q[1-9]\d{0,2}$/, "");
  if (!/^\/(?:[a-z0-9-]+\/)+\d{4}(?:-[a-z]{3,20}(?:-[a-z]{1,20}){0,5})?$/.test(edition)) throw new Error("Endereço de prova inválido.");
  return "/api/collection/edition?path=" + encodeURIComponent(edition);
}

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

export function editionCourse(track: ExamTrack, path: string, label: string) {
  const program = track.programs?.find(p => p.paths.includes(path));
  return program ? programLabel(program) : degreeOf(label);
}

function bookCover(edition: ShelfEdition): BookCover | null {
  const images = [...(edition.cover?.images ?? [])].sort((a, b) => a.width - b.width);
  if (!edition.cover || !images.length) return null;
  return { small: images[0].url, large: images.at(-1)!.url, titlePage: edition.cover.titlePage };
}

/**
 * Uma estante por trilha disponível que tenha edições no acervo, na ordem de
 * GET /api/tracks; as provas na ordem do catálogo (a mais recente primeiro).
 */
export function buildShelves(tracks: readonly ExamTrack[], collection: ShelfIndex): Shelf[] {
  const editionsByTrack = new Map(collection.tracks.map((track) => [track.id, track.editions]));
  return tracks.flatMap((track) => {
    const editions = (editionsByTrack.get(track.id) ?? []).filter(edition => edition.numbers.length && edition.firstPath);
    if (!track.available || !editions.length) return [];
    const books = editions.map((edition) => ({
      path: edition.path,
      year: edition.year,
      degree: editionCourse(track, edition.path, edition.shortLabel),
      numbers: edition.numbers,
      firstPath: edition.firstPath!,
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

/** Uma linha da estante: um curso da trilha, os cadernos divididos ou a trilha inteira. */
export type ShelfLine = { id: string; name: string; detail: string | null; path: string | null; books: readonly ShelfBook[] };

/**
 * As provas de uma trilha separadas por curso, na ordem de GET /api/tracks. Os
 * cadernos que vários cursos dividiam vêm no fim. Sem divisão por curso, a
 * trilha é uma linha só, sem nome próprio.
 */
export function shelfLines({ track, books }: Shelf): ShelfLine[] {
  const programs = track.programs ?? [];
  if (!programs.length) return [{ id: track.id, name: "", detail: null, path: null, books }];
  const lines: ShelfLine[] = programs.map((program) => ({
    id: program.id,
    name: program.name,
    detail: program.degree,
    path: `${track.path}?curso=${program.id}`,
    books: books.filter((book) => program.paths.includes(book.path)),
  }));
  const common = books.filter((book) => !programs.some((program) => program.paths.includes(book.path)));
  if (common.length) lines.push({ id: "comuns", name: "Cadernos comuns", detail: "Uma prova para vários cursos", path: null, books: common });
  return lines.filter((line) => line.books.length);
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

/** Um curso que a entrada oferece e as provas dele que têm capa de verdade. */
export type ExamChoice = { id: string; label: string; paths: readonly string[] };

const coveredPaths = (books: readonly ShelfBook[]) => books.filter((book) => book.cover?.titlePage).map((book) => book.path);

/** Os cursos de cada exame, na ordem da estante. O leque mostra as capas do escolhido. */
export function examChoices(shelves: readonly Shelf[]): { exam: string; choices: ExamChoice[] }[] {
  return shelves.map((shelf) => ({
    exam: shelf.track.name,
    choices: shelfLines(shelf).map((line) => ({
      id: `${shelf.track.id}/${line.id}`,
      label: line.path ? [line.name, line.detail].filter(Boolean).join(" · ") : line.name || shelf.track.name,
      paths: coveredPaths(line.books),
    })).filter((choice) => choice.paths.length),
  })).filter((group) => group.choices.length);
}

/**
 * Cadernos do leque, da frente para trás: os escolhidos que estão no acervo e
 * têm capa de verdade (o POSCOMP 2026 começa na questão 1), completados pelos
 * mais recentes; em número ímpar, até cinco.
 */
export function fanPaths(shelves: readonly Shelf[], preferred: readonly string[] = HOME_FAN): string[] {
  const covered = shelves.flatMap((shelf) => coveredPaths(shelf.books));
  const picked = [...new Set([...preferred, ...covered])].filter((path) => covered.includes(path)).slice(0, FAN_SIZE);
  return picked.length % 2 ? picked : picked.slice(0, -1);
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
export function searchUrl(query: string, scope: string | null, resolved = false, after?: string): string {
  const params = new URLSearchParams({ q: query });
  if (scope) params.set("track", scope);
  if (resolved) params.set("resolved", "1");
  params.set("page", "1");
  if (after) params.set("after", after);
  return `/api/search?${params}`;
}
