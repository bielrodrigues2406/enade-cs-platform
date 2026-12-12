import { test } from "node:test";
import assert from "node:assert/strict";
import { findQuestions, searchView, type SearchIndex } from "../apps/api/src/public-search.js";
import { fold, isPartialQuery, searchTerms, termPattern } from "../apps/api/src/search-terms.js";

// Busca "Isso já caiu?" sem banco: como o texto digitado vira termos, o que
// cada termo acha e a forma da resposta. O endpoint, com o catálogo real, fica
// em public-search.test.ts.

const matches = (term: string, text: string) => termPattern(term).test(fold(text));

test("fold drops accents and case", () => {
  assert.equal(fold("Recursão ÁRVORE Autômato Çç"), "recursao arvore automato cc");
});

test("search terms drop single letters, linking words and edge punctuation, but keep C++ and C#", () => {
  assert.deepEqual(searchTerms("A árvore de busca, em (pilha)"), ["arvore", "busca", "pilha"]);
  assert.deepEqual(searchTerms("C++ e C#"), ["c++", "c#"]);
  assert.deepEqual(searchTerms("  de para  "), []);
});

test("a query is partial while its last word has up to two letters", () => {
  assert.equal(isPartialQuery("árvore b"), true);
  assert.equal(isPartialQuery("IP"), true);
  assert.equal(isPartialQuery("TCP"), false);
  assert.equal(isPartialQuery("árvore "), false);
  assert.equal(isPartialQuery(""), false);
});

test("a term matches the start of a word, with a simple stem", () => {
  for (const text of ["Recursão", "uma função recursiva", "as RECURSÕES", "pré-recursivo"]) assert.ok(matches("recursao", text), text);
  assert.equal(matches("recursao", "os recursos da máquina"), false, "recursão não é recurso");
  assert.ok(matches("grafos", "um grafo"), "plural acha o singular");
  assert.equal(matches("arvore", "a subárvore esquerda"), false, "só no começo da palavra");
  assert.ok(matches("ip", "o endereço IP."));
  for (const text of ["IPv6", "o tipo"]) assert.equal(matches("ip", text), false, `${text}: duas letras, palavra exata`);
  assert.ok(matches("c++", "escrito em C++ e Java"), "caracteres especiais escapados");
});

const question = (trackId: string, editionPath: string, number: number, text: string, hasResolution = true) =>
  ({ trackId, editionPath, number, text: fold(text), hasResolution });

function index(): SearchIndex {
  return {
    trackIds: ["enade-computacao", "poscomp"],
    questions: [
      question("enade-computacao", "/enade/computacao/2021-bacharelado", 3, "pilha e fila"),
      question("enade-computacao", "/enade/computacao/2021-bacharelado", 9, "a pilha de chamadas recursivas", false),
      question("enade-computacao", "/enade/computacao/2017-bacharelado", 12, "árvore AVL"),
      question("poscomp", "/poscomp/2024", 5, "pilha"),
      question("poscomp", "/poscomp/2024", 40, "pilha"),
      question("poscomp", "/poscomp/2023", 2, "pilhas e filas"),
    ],
    suggestions: new Map(),
  };
}

test("the search requires every term", () => {
  const found = findQuestions(index(), searchTerms("pilha fila"), null);
  assert.deepEqual(found.map((item) => item.number), [3, 2]);
  assert.deepEqual(findQuestions(index(), [], null), [], "sem termos, nenhuma questão");
});

test("the result groups numbers by edition and counts every track, whatever the scope", () => {
  const all = searchView(index(), "pilha", null);
  assert.equal(all.total, 5);
  assert.deepEqual(all.editions, [
    { path: "/enade/computacao/2021-bacharelado", numbers: [3, 9] },
    { path: "/poscomp/2024", numbers: [5, 40] },
    { path: "/poscomp/2023", numbers: [2] },
  ]);
  assert.deepEqual(all.tracks, [{ id: "poscomp", total: 3 }, { id: "enade-computacao", total: 2 }], "da trilha com mais para a com menos");

  const enade = searchView(index(), "pilha", "enade-computacao");
  assert.deepEqual([enade.track, enade.total, enade.editions.length], ["enade-computacao", 2, 1]);
  assert.deepEqual(enade.tracks, all.tracks);
});

test("an empty query finds nothing and still brings the suggestions with questions in the scope", () => {
  const searchIndex = index();
  const empty = searchView(searchIndex, "", null);
  assert.deepEqual([empty.total, empty.editions, empty.tracks, empty.partial], [0, [], [], false]);
  assert.deepEqual(empty.suggestions, [{ term: "recursão", total: 1 }, { term: "árvore", total: 1 }, { term: "pilha", total: 5 }]);
  assert.deepEqual(searchView(searchIndex, "", "poscomp").suggestions, [{ term: "pilha", total: 3 }]);
  assert.equal(searchIndex.suggestions.size, 2, "contadas uma vez por escopo");
});

test("as sugestões com resolução têm contagens próprias no cache", () => {
  const searchIndex = index();
  const all = searchView(searchIndex, "", "enade-computacao");
  const resolved = searchView(searchIndex, "", "enade-computacao", true);
  assert.deepEqual(resolved.suggestions, [{ term: "árvore", total: 1 }, { term: "pilha", total: 1 }]);
  assert.equal(all.suggestions.find(({ term }) => term === "pilha")?.total, 2);
  assert.deepEqual(searchView(searchIndex, "", "enade-computacao"), all);
});
