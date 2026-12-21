import { programEditions } from "./study-program.js";
import { Controller, Get, Query } from "@nestjs/common";
import { fail } from "./api-error.js";
import { db } from "./database.js";
import { collectionQuestion, publicCatalog, type PublicCatalog } from "./public-catalog.js";
import { withoutMarkers } from "./public-page-html.js";
import { fold, isPartialQuery, searchTerms, termPattern } from "./search-terms.js";

// Busca "Isso já caiu?" da página inicial (GET /api/search, docs/API.md). O
// índice guarda o texto normalizado de cada questão das páginas públicas
// (enunciado, área, assunto e alternativas) e é refeito quando o catálogo é refeito, a
// cada 60 s. A resposta diz onde o assunto caiu (edições e números), sem o
// texto da questão, que fica na página dela.

export const MAX_QUERY_LENGTH = 80;
export const MAX_TERMS = 8;
/**
 * Assuntos para testar sob a busca, na ordem em que aparecem. São todos de
 * Computação, os cursos com questões hoje; voltam só os que acham questão no escopo.
 */
const SUGGESTIONS = ["recursão", "árvore", "grafo", "complexidade", "pilha", "autômato", "TCP", "SQL", "compilador"];

const PAGE_SIZE = 12;
type SearchRow = { label: string; question: ReturnType<typeof collectionQuestion> };
type IndexedQuestion = { trackId: string; editionPath: string; text: string; row: SearchRow };
type Suggestion = { term: string; total: number };

export type SearchIndex = {
  /** Trilhas públicas, na ordem do catálogo. */
  trackIds: string[];
  /** Na ordem do catálogo: trilha, edição e número. */
  questions: IndexedQuestion[];
  /** Sugestões já contadas, por trilha e filtro de resolução. */
  suggestions: Map<string, Suggestion[]>;
};

export type SearchResult = {
  /** O texto buscado, sem espaços nas pontas: a web descarta respostas de buscas antigas. */
  query: string;
  track: string | null;
  /** Última palavra com até duas letras: a web mantém o resultado anterior enquanto se digita. */
  partial: boolean;
  /** Questões com todos os termos, no escopo. */
  total: number;
  /** Edições com resultado no escopo, na ordem do catálogo, com os números em ordem. */
  editions: { path: string; numbers: number[] }[];
  /** Quantas questões em cada trilha, no acervo inteiro, da trilha com mais para a com menos. */
  tracks: { id: string; total: number }[];
  suggestions: Suggestion[];
  page?: { items: SearchRow[]; next: string | null };
};

type TextRow = { versionId: string; prompt: string; options: string };

const TEXT_SQL = `
  SELECT q.id AS "versionId", q.prompt, COALESCE(string_agg(o.text, ' ' ORDER BY o.position), '') AS options
  FROM question_version q LEFT JOIN question_option o ON o.question_id=q.id
  WHERE q.id=ANY($1::text[])
  GROUP BY q.id`;

/** Lê o texto das questões do catálogo e monta o índice na mesma ordem. */
export async function buildSearchIndex(catalog: PublicCatalog): Promise<SearchIndex> {
  const refs = catalog.tracks.flatMap((track) => track.editions.flatMap((edition) =>
    edition.questions.map((question) => ({ edition, question }))));
  const rows = (await db.query<TextRow>(TEXT_SQL, [refs.map(({ question }) => question.versionId)])).rows;
  const texts = new Map(rows.map((row) => [row.versionId, row]));
  const questions = refs.flatMap(({ edition, question }) => {
    const source = texts.get(question.versionId);
    if (!source) return [];
    const text = fold(`${withoutMarkers(source.prompt)} ${question.topic} ${question.subject ?? ""} ${source.options}`);
    const row = { label: edition.label, question: collectionQuestion(question) };
    return [{ trackId: edition.trackId, editionPath: edition.path, text, row }];
  });
  return { trackIds: catalog.tracks.map((track) => track.id), questions, suggestions: new Map() };
}

let current: { catalog: PublicCatalog; index: Promise<SearchIndex> } | null = null;

/** Índice do catálogo em cache; uma falha ao montar não fica guardada. */
export async function searchIndex(): Promise<SearchIndex> {
  const catalog = await publicCatalog();
  if (current?.catalog === catalog) return current.index;
  const entry = { catalog, index: buildSearchIndex(catalog) };
  current = entry;
  entry.index.catch(() => { if (current === entry) current = null; });
  return entry.index;
}

/** Questões com todos os termos, na ordem do índice; sem termos, nenhuma. */
export function findQuestions(index: SearchIndex, terms: readonly string[], trackId: string | null, resolved = false): IndexedQuestion[] {
  if (!terms.length) return [];
  const patterns = terms.map(termPattern);
  return index.questions.filter((question) =>
    (!resolved || question.row.question.hasResolution) && (trackId === null || question.trackId === trackId)
    && patterns.every((pattern) => pattern.test(question.text)));
}

function byEdition(found: readonly IndexedQuestion[]): SearchResult["editions"] {
  const numbers = new Map<string, number[]>();
  for (const { editionPath, row } of found) {
    const list = numbers.get(editionPath);
    if (list) list.push(row.question.number);
    else numbers.set(editionPath, [row.question.number]);
  }
  return [...numbers].map(([path, list]) => ({ path, numbers: list }));
}

function byTrack(index: SearchIndex, found: readonly IndexedQuestion[]): SearchResult["tracks"] {
  const counts = new Map<string, number>();
  for (const question of found) counts.set(question.trackId, (counts.get(question.trackId) ?? 0) + 1);
  return index.trackIds
    .map((id) => ({ id, total: counts.get(id) ?? 0 }))
    .filter((track) => track.total > 0)
    .sort((a, b) => b.total - a.total);
}

function suggestionsFor(index: SearchIndex, trackId: string | null, resolved: boolean): Suggestion[] {
  const key = `${trackId ?? ""}:${resolved}`;
  let list = index.suggestions.get(key);
  if (!list) {
    list = SUGGESTIONS
      .map((term) => ({ term, total: findQuestions(index, searchTerms(term), trackId, resolved).length }))
      .filter((suggestion) => suggestion.total > 0);
    index.suggestions.set(key, list);
  }
  return list;
}

/** A continuação parte da última versão realmente exibida, mesmo se novas edições surgirem antes dela. */
function searchPage(found: readonly IndexedQuestion[], after: string | null) {
  const start = after === null ? 0 : found.findIndex(q => q.row.question.versionId === after) + 1;
  if (after !== null && !start) fail("A lista mudou. Busque de novo.", 409);
  const items = found.slice(start, start + PAGE_SIZE).map(q => q.row);
  return { items, next: start + PAGE_SIZE < found.length ? items.at(-1)!.question.versionId : null };
}

/** Contrato de GET /api/search (docs/API.md). `query` já validada; `trackId`, uma trilha do índice ou null. */
export function searchView(index: SearchIndex, query: string, trackId: string | null, resolved = false,
  after?: string | null,
): SearchResult {
  const everywhere = after !== undefined && !query && resolved
    ? index.questions.filter(q => q.row.question.hasResolution)
    : findQuestions(index, searchTerms(query), null, resolved);
  const found = trackId === null ? everywhere : everywhere.filter((question) => question.trackId === trackId);
  return {
    query,
    track: trackId,
    partial: isPartialQuery(query),
    total: found.length,
    editions: byEdition(found),
    tracks: byTrack(index, everywhere),
    suggestions: suggestionsFor(index, trackId, resolved),
    ...(after !== undefined && { page: searchPage(found, after) }),
  };
}

function readQuery(value: unknown): string {
  if (value === undefined) return "";
  if (typeof value !== "string") return fail("Busca inválida.", 400);
  const query = value.trim();
  if (query.length > MAX_QUERY_LENGTH) fail(`Busque com até ${MAX_QUERY_LENGTH} caracteres.`, 400);
  if (searchTerms(query).length > MAX_TERMS) fail(`Busque com até ${MAX_TERMS} palavras.`, 400);
  return query;
}

function readTrack(index: SearchIndex, value: unknown): string | null {
  if (value === undefined || value === "") return null;
  if (typeof value === "string" && index.trackIds.includes(value)) return value;
  return fail("Trilha não encontrada.", 404);
}

/** Leitura pública, sem sessão, como GET /api/collection. */
@Controller("api/search")
export class SearchController {
  @Get() async search(
    @Query("q") q: unknown, @Query("track") track: unknown, @Query("resolved") resolved: unknown,
    @Query("page") page: unknown, @Query("after") after: unknown, @Query("program") program?: unknown,
  ): Promise<SearchResult> {
    const query = readQuery(q);
    if (resolved !== undefined && resolved !== "1") fail("Filtro de resolução inválido.", 400);
    if (page !== undefined && page !== "1") fail("Paginação inválida.", 400);
    if (after !== undefined && (page !== "1" || typeof after !== "string" || !after || after.length > 512)) {
      return fail("Referência de página inválida.", 400);
    }
    const index = await searchIndex();
    const cursor = page === "1" ? after ?? null : undefined;
    const id = readTrack(index, track);
    const editions = await programEditions(id, program);
    if (!editions) return searchView(index, query, id, resolved === "1", cursor);
    const paths = new Set(editions.map(e => e.path));
    const questions = index.questions.filter(q => paths.has(q.editionPath));
    return searchView({ ...index, questions, suggestions: new Map() }, query, id, resolved === "1", cursor);
  }
}
