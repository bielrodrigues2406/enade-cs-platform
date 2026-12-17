// Node 24. Só leitura da API pública local. Sem cookies, contas ou buscas de alunos.
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";

const port = Number(process.argv[2] ?? 4300);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535);
const api = `http://127.0.0.1:${port}/api/`;

async function get(path, label) {
  const response = await fetch(api + path, { redirect: "error" });
  assert.equal(response.status, 200, path);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (label) console.log(label, bytes.length, gzipSync(bytes).length);
  return JSON.parse(bytes.toString("utf8"));
}

console.log("Recurso | bytes JSON | bytes gzip");
const all = await get("collection", "Acervo");
const index = await get("collection/index", "Estante");
const books = all.tracks.flatMap(track => track.editions);
assert.deepEqual(index.tracks, all.tracks.map(({ id, editions }) => ({
  id,
  editions: editions.map(({ questions, ...book }) => ({
    ...book,
    firstPath: questions[0]?.path ?? null,
    numbers: questions.map(q => q.number),
  })),
})));
for (const track of all.tracks) {
  for (const book of track.editions) {
    const sample = book.path === "/enade/computacao/2021-bacharelado";
    const map = await get("collection/edition?path=" + encodeURIComponent(book.path), sample ? book.path : null);
    assert.deepEqual(map, { trackId: track.id, ...book });
  }
}
console.log("Mapas idênticos", books.length);

for (const term of ["", "grafo", "algoritmo", "árvore", "Dijkstra", "ENADE 2021"]) {
  const query = "search?q=" + encodeURIComponent(term);
  const previous = await get(query);
  const request = query + "&page=1";
  const { page, ...summary } = await get(request, term || "Entrada");
  assert.deepEqual(summary, previous);
  const hits = new Map(previous.editions.map(e => [e.path, new Set(e.numbers)]));
  const expected = books.flatMap(e => e.questions.filter(q => hits.get(e.path)?.has(q.number)));
  const items = [];
  const cursors = new Set();
  let current = page;
  while (true) {
    assert.ok(current.items.length <= 12);
    items.push(...current.items.map(row => row.question));
    if (current.next === null) break;
    assert.equal(current.next, items.at(-1)?.versionId);
    assert.ok(!cursors.has(current.next));
    cursors.add(current.next);
    current = (await get(request + "&after=" + encodeURIComponent(current.next))).page;
  }
  assert.deepEqual(items, expected);
  console.log("Referências idênticas", items.length);
}
const resolved = await get("search?q=&resolved=1&page=1", "Com resolução");
assert.equal(resolved.total, books.flatMap(e => e.questions.filter(q => q.hasResolution)).length);
