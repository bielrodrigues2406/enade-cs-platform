import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { insertExam, insertOfficial, type Family } from "./fixtures/official-questions.js";

// GET /api/search contra o PostgreSQL: o índice acompanha o catálogo das
// páginas públicas (rascunho e família desligada ficam fora), olha enunciado,
// área e alternativas, e responde só com endereços e números. As palavras
// "xerbus…", "xarpa…" e "quorvex" não existem em outras suítes, que rodam em
// paralelo no mesmo banco: por isso as contagens podem ser exatas. O ano 2093
// é só desta suíte.
process.env.EXAM_FAMILIES = "ENADE,PND";
const { createApp, db } = await import("../apps/api/src/main.js");

const YEAR = 2093;
const AREA = "TEST ONLY Algoritmos";
const ENADE = `/enade/computacao/${YEAR}-bacharelado`;
const PND = `/pnd/computacao/${YEAR}`;
const PROMPT_MARK = "TEST ONLY BUSCA";

const sources: string[] = [];
let app: Awaited<ReturnType<typeof createApp>>, base: string;

before(async () => {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const exam = async (family: Family) => {
      const created = await insertExam(client, family, YEAR);
      sources.push(created.id, created.key);
      return created;
    };
    const enade = await exam("ENADE");
    await insertOfficial(client, enade, 1, AREA, `${PROMPT_MARK} Uma função xerbusiva chama a si mesma.\n[figura]\n\`\`\`c\nint x;\n\`\`\``);
    await insertOfficial(client, enade, 2, AREA, `${PROMPT_MARK} As XERBUSÕES e as xarpas.`, { explanation: "" });
    await insertOfficial(client, enade, 3, AREA, `${PROMPT_MARK} Os xerbusos não contam.`,
      { optionTexts: ["TEST ONLY A", "TEST ONLY quorvex ZQ"] });
    await insertOfficial(client, enade, 4, AREA, `${PROMPT_MARK} rascunho xerbusão`, { draft: true });
    await insertOfficial(client, enade, 5, "TEST ONLY Xarpologia", `${PROMPT_MARK} sem o termo no enunciado`,
      { subject: "TEST ONLY quorsubject" });
    await insertOfficial(client, await exam("PND"), 1, AREA, `${PROMPT_MARK} Pilha xerbusiva na PND.`, { explanation: " \n" });
    // POSCOMP desligado neste processo: fica no banco e fora da busca.
    await insertOfficial(client, await exam("POSCOMP"), 1, AREA, `${PROMPT_MARK} xerbusão no POSCOMP`);
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
  app = await createApp(); await app.listen(0, "127.0.0.1"); base = await app.getUrl();
});

after(async () => {
  try {
    await db.query("DELETE FROM editorial_question WHERE official_exam_id=ANY($1::uuid[])", [sources]);
    await db.query("DELETE FROM source_document WHERE id=ANY($1::uuid[])", [sources]);
  } finally { await app?.close(); await db.end(); }
});

async function search(query: string, status = 200): Promise<any> {
  const response = await fetch(`${base}/api/search?${query}`);
  assert.equal(response.status, status, query);
  assert.equal(response.headers.get("set-cookie"), null, `${query}: sem sessão`);
  return response.json();
}

const q = (text: string, track?: string) => new URLSearchParams(track ? { q: text, track } : { q: text }).toString();

test("a term finds published questions of the served families, grouped by edition", async () => {
  const result = await search(q("  Xerbusão  "));
  assert.deepEqual([result.query, result.track, result.partial, result.total], ["Xerbusão", null, false, 3]);
  assert.deepEqual(result.editions, [{ path: ENADE, numbers: [1, 2] }, { path: PND, numbers: [1] }],
    "recursivo e plural entram; 'xerbusos', o rascunho e o POSCOMP desligado ficam fora");
  assert.deepEqual(result.tracks, [{ id: "enade-computacao", total: 2 }, { id: "pnd-computacao", total: 1 }]);
  assert.ok(!JSON.stringify(result).includes(PROMPT_MARK), "sem o texto das questões");
});

test("a track narrows the result, and the count by track still covers the whole collection", async () => {
  const result = await search(q("xerbusão", "pnd-computacao"));
  assert.deepEqual([result.track, result.total, result.editions], ["pnd-computacao", 1, [{ path: PND, numbers: [1] }]]);
  assert.deepEqual(result.tracks.map((track: any) => track.id), ["enade-computacao", "pnd-computacao"]);
  assert.ok(result.suggestions.some((item: any) => item.term === "pilha" && item.total >= 1), "sugestão com questão na trilha");
  assert.ok(result.suggestions.every((item: any) => item.total > 0));
});

test("the search reads the area and the options, requires every word and skips the figure marker", async () => {
  assert.equal((await search(q("XARPOLOGIA"))).total, 1, "área");
  assert.deepEqual((await search(q("quorsubject"))).editions, [{ path: ENADE, numbers: [5] }], "assunto específico");
  assert.deepEqual((await search(q("quorvex"))).editions, [{ path: ENADE, numbers: [3] }], "alternativa");
  const acronym = await search(q("zq"));
  assert.deepEqual([acronym.total, acronym.partial], [1, true], "sigla de duas letras, palavra exata");
  assert.deepEqual((await search(q("xerbusão xarpa"))).editions, [{ path: ENADE, numbers: [2] }], "todas as palavras");
  assert.equal((await search(q("figura xerbusiva"))).total, 0, "a linha [figura] não é texto da questão");
});

test("linking words alone find nothing", async () => {
  const shortWord = await search(q("de"));
  assert.deepEqual([shortWord.total, shortWord.partial, shortWord.tracks], [0, true, []]);
  const longWord = await search(q("para"));
  assert.deepEqual([longWord.total, longWord.partial], [0, false]);
  const empty = await search("");
  assert.deepEqual([empty.query, empty.total, empty.editions], ["", 0, []]);
});

test("the search rejects long queries, repeated parameters and tracks out of the catalog", async () => {
  assert.equal((await search(q("x".repeat(81)), 400)).message, "Busque com até 80 caracteres.");
  assert.equal((await search(q("alfa beta gama delta épsilon zeta eta teta iota"), 400)).message, "Busque com até 8 palavras.");
  assert.equal((await search("q=a&q=b", 400)).message, "Busca inválida.");
  for (const track of ["poscomp", "nada", "ENADE-computacao"])
    assert.equal((await search(q("pilha", track), 404)).message, "Trilha não encontrada.", track);
});

test("Com resolução filtra antes de contar questões e trilhas, sem mandar o comentário", async () => {
  const result = await search(q("xerbusão") + "&resolved=1");
  assert.equal(result.total, 1);
  assert.deepEqual(result.editions, [{ path: ENADE, numbers: [1] }]);
  assert.deepEqual(result.tracks, [{ id: "enade-computacao", total: 1 }]);
  assert.ok(!JSON.stringify(result).includes("TEST ONLY"));
  const pnd = await search(q("xerbusão", "pnd-computacao") + "&resolved=1");
  assert.equal(pnd.total, 0);
  assert.deepEqual(pnd.tracks, result.tracks);
  assert.equal((await search(q("xerbusão"))).total, 3);
  for (const invalid of ["resolved=1&resolved=1", "resolved=sim", "resolved="])
    assert.equal((await search(invalid, 400)).message, "Filtro de resolução inválido.");
});

test("índice, mapa e página da busca concordam com as versões oficiais ativas", async () => {
  const index = await fetch(base + "/api/collection/index");
  assert.equal(index.status, 200);
  assert.equal(index.headers.get("set-cookie"), null);
  const { tracks } = await index.json();
  const shelf = tracks.find((t: any) => t.id === "enade-computacao").editions.find((e: any) => e.path === ENADE);
  assert.ok(!("questions" in shelf));
  assert.ok(!JSON.stringify(tracks).includes("versionId"));
  const map = await fetch(base + "/api/collection/edition?path=" + encodeURIComponent(ENADE));
  assert.equal(map.status, 200);
  assert.equal(map.headers.get("set-cookie"), null);
  const edition = await map.json();
  assert.deepEqual(shelf.numbers, edition.questions.map((item: any) => item.number));
  assert.equal(shelf.firstPath, edition.questions[0].path);
  assert.deepEqual(shelf.cover, edition.cover);
  const term = q("xerbusão", "enade-computacao");
  const old = await search(term);
  assert.ok(!("page" in old));
  const { page, ...summary } = await search(term + "&page=1");
  assert.deepEqual(summary, old);
  assert.deepEqual(page.items.map((item: any) => item.question), edition.questions.slice(0, 2));
  assert.equal(page.next, null);
  assert.ok(!JSON.stringify(page).includes(PROMPT_MARK));
  const tail = await search(term + "&page=1&after=" + encodeURIComponent(page.items[0].question.versionId));
  assert.deepEqual(tail.page.items, [page.items[1]]);
  await search(term + "&page=1&after=obsoleta", 409);
  for (const invalid of ["page=2", "after=1", "page=1&after=", "page=1&after=1&after=2"]) await search(invalid, 400);
  for (const suffix of ["", "?path=/poscomp/2093", "?path=//example.org", "?path=" + ENADE + "&path=" + PND])
    assert.equal((await fetch(base + "/api/collection/edition" + suffix)).status, 404);
});

test("Folhear recebe só os mapas da trilha pública escolhida", async () => {
  const collection = base + "/api/collection";
  const full = await (await fetch(collection)).json();
  const response = await fetch(collection + "?track=enade-computacao");
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("set-cookie"), null);
  const one = await response.json();
  assert.deepEqual(one.tracks.map((t: any) => t.id), ["enade-computacao"]);
  assert.deepEqual(one.tracks[0], full.tracks.find((t: any) => t.id === "enade-computacao"));
  for (const value of ["", "poscomp", "inexistente", "enade-computacao&track=pnd-computacao"]) {
    assert.equal((await fetch(collection + "?track=" + value)).status, 404);
  }
});
