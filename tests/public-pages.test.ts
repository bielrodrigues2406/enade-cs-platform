import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { insertExam, insertOfficial, type Family } from "./fixtures/official-questions.js";

// Páginas públicas de edição e de questão oficial (ADR-019) contra o
// PostgreSQL: o que entra e o que fica fora, o canonical da questão repetida, o
// 404 abaixo da trilha, os recortes sem sessão, a API pública e o sitemap da
// trilha. Como na produção, o POSCOMP fica desligado neste processo. O ano 2094
// não é usado por outras suítes, que rodam em paralelo: as asserções olham só
// para as fixtures daqui.
process.env.EXAM_FAMILIES = "ENADE,PND";
process.env.APP_ORIGIN = "https://caderno.example";
const web = mkdtempSync(join(tmpdir(), "public-pages-web-"));
copyFileSync("tests/fixtures/test-only-shell.html", join(web, "index.html"));
process.env.WEB_DIST = web;
const assetDir = mkdtempSync(join(tmpdir(), "public-pages-assets-"));
process.env.QUESTION_ASSET_DIR = assetDir;
const coverDir = mkdtempSync(join(tmpdir(), "public-pages-covers-"));
process.env.EXAM_COVER_DIR = coverDir;
const mapDir = mkdtempSync(join(tmpdir(), "public-pages-maps-"));
process.env.PAGE_MAP_DIR = mapDir;
const { createApp, db } = await import("../apps/api/src/main.js");
const { storeAsset } = await import("../apps/api/src/question-images.js");

const ORIGIN = "https://caderno.example";
const YEAR = 2094;
const AREA = "Interação humano-computador";
const BACH = `/enade/computacao/${YEAR}-bacharelado`;
const LIC = `/enade/computacao/${YEAR}-licenciatura`;
const CODE_PROMPT = "TEST ONLY PUBLIC enunciado com <script>alert(1)</script> & código:\n```c\nint x = 1;\n```\nQual é o valor de x?";
// Só ASCII: a comparação usa lower() do banco, que depende da localidade fora do ASCII.
const REPEATED_PROMPT = "TEST ONLY PUBLIC Formacao Geral repetida nas provas de bacharelado e licenciatura do mesmo ano.";
const SECRET_TEXTS = ["TEST ONLY explicação", "TEST ONLY comentário"];

const sources: string[] = [];
const images = { published: "", draft: "", disabled: "" };
const covers = { published: "", disabled: "" };
let withdrawnParent = "", firstVersion = "";
let app: Awaited<ReturnType<typeof createApp>>, base: string;

const sha256 = (bytes: Buffer | string) => createHash("sha256").update(bytes).digest("hex");

/**
 * Capa de teste para cada prova: o manifesto liga a imagem ao PDF pelo hash
 * (o da fixture é o SHA-256 do id da fonte), como scripts/render-exam-covers.mjs.
 */
async function writeCovers(exams: Record<keyof typeof covers, string>) {
  const entries = [];
  for (const [name, examId] of Object.entries(exams)) {
    const bytes = await uniqueWebp();
    writeFileSync(join(coverDir, `${name}-300.webp`), bytes);
    covers[name as keyof typeof covers] = sha256(bytes);
    entries.push({ document: `test-only-${name}`, pdfSha256: sha256(examId), titlePage: true,
      images: [{ file: `${name}-300.webp`, width: 300, height: 424, sha256: sha256(bytes) }] });
  }
  writeFileSync(join(coverDir, "manifest.json"), JSON.stringify({ covers: entries }));
}

/** Mapa da página de cada recorte (ADR-024), como scripts/build-page-maps.mjs grava. */
const pageMapOf = (crop: string) => ({ question: "Q3", crop, width: 8, height: 8, xHeight: 2, blocks: [{ kind: "figure", box: [0, 0, 8, 8] }] });
const pageMapUrl = (crop: string) => `/api/page-maps/${sha256(JSON.stringify(pageMapOf(crop)))}.json`;

/** Recorte com bytes únicos: o mesmo arquivo publicado por outra suíte não deixa este público. */
async function uniqueWebp(): Promise<Buffer> {
  const fixture = await readFile("tests/fixtures/test-only-question.webp");
  const padding = Buffer.concat([Buffer.from("TEST", "latin1"), Buffer.from([16, 0, 0, 0]), randomBytes(16)]);
  const bytes = Buffer.concat([fixture, padding]);
  bytes.writeUInt32LE(bytes.length - 8, 4);
  return bytes;
}

before(async () => {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    for (const name of Object.keys(images) as (keyof typeof images)[])
      images[name] = (await storeAsset(client, await uniqueWebp())).sha256;
    const exam = async (family: Family, modality?: string) => {
      const created = await insertExam(client, family, YEAR, "computacao", modality);
      sources.push(created.id, created.key);
      return created;
    };
    const bach = await exam("ENADE"), lic = await exam("ENADE", "LICENCIATURA");
    firstVersion = await insertOfficial(client, bach, 1, AREA, CODE_PROMPT, { subject: "TEST ONLY programação" });
    await insertOfficial(client, bach, 2, AREA, REPEATED_PROMPT, { explanation: "" });
    await insertOfficial(client, bach, 3, AREA, "TEST ONLY PUBLIC recorte", { imageSha: images.published });
    await insertOfficial(client, bach, 4, AREA, "TEST ONLY PUBLIC rascunho", { draft: true, imageSha: images.draft });
    // A mesma questão, com caixa e espaços diferentes, na prova de licenciatura.
    await insertOfficial(client, lic, 2, AREA, `\n${REPEATED_PROMPT.toUpperCase().replaceAll(" ", "  ")}\n`);
    await insertOfficial(client, lic, 7, AREA, "TEST ONLY PUBLIC questão só da licenciatura, com texto próprio.");
    await insertOfficial(client, lic, 8, AREA, "TEST ONLY PUBLIC questão que sai do ar depois do cache.");
    withdrawnParent = `test-only-official-${lic.id}-8`;
    // Dois tipos da PND no mesmo ano cairiam no mesmo endereço: nenhum fica público.
    for (const variant of [1, 2]) await insertOfficial(client, await exam("PND"), 1, AREA, `TEST ONLY PUBLIC PND tipo ${variant}`);
    // POSCOMP desligado: fica no banco, fora das páginas e das imagens públicas.
    const poscomp = await exam("POSCOMP");
    await insertOfficial(client, poscomp, 1, AREA, "TEST ONLY PUBLIC POSCOMP", { imageSha: images.disabled });
    await writeCovers({ published: bach.id, disabled: poscomp.id });
    writeFileSync(join(mapDir, "test-only.json"), JSON.stringify({ pages: Object.values(images).map(pageMapOf) }));
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
  app = await createApp(); await app.listen(0, "127.0.0.1"); base = await app.getUrl();
});

after(async () => {
  try {
    await db.query("DELETE FROM editorial_question WHERE official_exam_id=ANY($1::uuid[])", [sources]);
    await db.query("DELETE FROM source_document WHERE id=ANY($1::uuid[])", [sources]);
    await db.query("DELETE FROM question_asset WHERE sha256=ANY($1::text[])", [Object.values(images)]);
  } finally {
    await app?.close(); await db.end();
    rmSync(web, { recursive: true, force: true }); rmSync(assetDir, { recursive: true, force: true });
    rmSync(coverDir, { recursive: true, force: true }); rmSync(mapDir, { recursive: true, force: true });
  }
});

/** HTML de um caminho da web; nenhuma página pública cria sessão (robôs não viram visitantes). */
async function page(path: string, status = 200): Promise<string> {
  const response = await fetch(base + path);
  assert.equal(response.status, status, path);
  assert.equal(response.headers.get("set-cookie"), null, `${path}: sem sessão`);
  return response.text();
}

async function json(path: string): Promise<any> {
  const response = await fetch(base + path);
  assert.equal(response.status, 200, path);
  assert.equal(response.headers.get("set-cookie"), null, `${path}: sem sessão`);
  return response.json();
}

const previewOf = (html: string) => /<div id="page-preview"[\s\S]*<\/article><\/div>/.exec(html)?.[0] ?? "";
const canonicalOf = (html: string) => /<link rel="canonical" href="([^"]+)" \/>/.exec(html)?.[1];
const breadcrumbOf = (html: string) => {
  const data = JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(html)![1]);
  assert.equal(data["@type"], "BreadcrumbList");
  return data.itemListElement.map((item: { name: string; item: string }) => [item.name, item.item]);
};
const noSecrets = (text: string, where: string) => {
  for (const secret of SECRET_TEXTS) assert.ok(!text.includes(secret), `${where}: ${secret}`);
};

test("the track page gives one row to each course, with a link per year", async () => {
  const html = await page("/enade/computacao");
  const preview = previewOf(html);
  assert.match(preview, /<h1><span class="pp-family">ENADE Computação<\/span> Qual é o seu curso\?<\/h1>/);
  const rows = preview.match(/<ul class="pp-ledger pp-courses">(.*?)<\/ul>/s)![1].split("</li>");
  for (const [path, degree] of [[BACH, "Bacharelado"], [LIC, "Licenciatura"]]) {
    const row = rows.find((candidate) => candidate.includes(`href="${path}"`))!;
    assert.ok(row.includes(`<small>${degree}</small>`), degree);
    assert.ok(row.includes(`<a href="${path}" aria-label="ENADE Computação ${YEAR} · ${degree}, 3 questões objetivas">${YEAR}</a>`), degree);
  }
  assert.deepEqual(breadcrumbOf(html), [["Caderno", `${ORIGIN}/`], ["ENADE Computação", `${ORIGIN}/enade/computacao`]]);
  assert.match(html, /<app-root ngCspNonce="[^"]+" hidden><\/app-root>/, "a web carrega oculta, atrás da prévia");
});

test("an edition page lists only its published official questions", async () => {
  const html = await page(BACH);
  assert.ok(html.includes(`<title>ENADE Computação ${YEAR} · Bacharelado: prova oficial com gabarito · Caderno</title>`));
  assert.equal(canonicalOf(html), ORIGIN + BACH);
  assert.deepEqual(breadcrumbOf(html).map(([name]: string[]) => name), ["Caderno", "ENADE Computação", `ENADE Computação ${YEAR} · Bacharelado`]);
  const preview = previewOf(html);
  const questions = [...preview.matchAll(/<a href="([^"]+)"><span class="pp-number">/g)].map((match) => match[1]);
  assert.deepEqual(questions, [`${BACH}/q1`, `${BACH}/q2`, `${BACH}/q3`], "o rascunho fica fora");
  assert.deepEqual([...preview.matchAll(/<li><a href="[^"]+" aria-label="Questão (\d+), [^"]+">/g)].map((match) => match[1]), ["1", "2", "3"],
    "o mapa segue a numeração da prova");
  assert.ok(preview.includes(`<a class="pp-start" href="${BACH}/q1">Começar na questão 01 →</a>`));
  assert.ok(preview.includes('<span class="pp-note">TEST ONLY PUBLIC enunciado com &lt;script&gt;alert(1)&lt;/script&gt; &amp; código: int x = 1; Qual é o valor de x?</span>'),
    "o trecho da lista tira o marcador de código e escapa o texto");
  assert.ok(preview.includes("Gabarito publicado (PDF)"), "o gabarito TEST ONLY é o único publicado");
  assert.ok(!html.includes("TEST ONLY PUBLIC rascunho"));
  noSecrets(html, BACH);
});

test("a question page shows the statement and source without the answer or explanation", async () => {
  const html = await page(`${BACH}/q1`);
  assert.equal(canonicalOf(html), `${ORIGIN}${BACH}/q1`);
  assert.ok(html.includes(`<title>ENADE Computação ${YEAR} · Bacharelado · Questão 1 · Caderno</title>`));
  assert.match(html, /<meta name="description" content="TEST ONLY PUBLIC enunciado com &lt;script&gt;alert\(1\)&lt;\/script&gt; &amp; código: int x = 1; Qual é o valor de x\?" \/>/);
  assert.ok(!html.includes("<script>alert(1)"), "o enunciado chega escapado");
  const preview = previewOf(html);
  assert.ok(preview.includes('<p class="pp-prompt">TEST ONLY PUBLIC enunciado com &lt;script&gt;alert(1)&lt;/script&gt; &amp; código:</p>'));
  assert.ok(preview.includes('<pre class="pp-code"><code>int x = 1;</code></pre>'));
  assert.ok(preview.includes('<ol class="pp-options"><li><span class="pp-letter">A</span> TEST ONLY A</li><li><span class="pp-letter">B</span> TEST ONLY B</li></ol>'));
  assert.doesNotMatch(preview, /pp-key|gabarito|Alternativa <strong>/i);
  assert.match(preview, /Oficial · Inep · <a [^>]+>PDF, p\. 1<\/a>/);
  assert.ok(preview.includes("conferida por agentes, sem revisão humana"), "mesma ressalva da web");
  assert.ok(preview.includes(`<a rel="next" href="${BACH}/q2">Questão 2 →</a>`));
  assert.ok(!preview.includes('rel="prev"'));
  assert.ok(preview.includes(`<a href="${BACH}">Todas as 3 questões</a>`));
  assert.ok(preview.includes(`<li><a href="${BACH}">${YEAR} · Bacharelado</a></li><li aria-current="page">Questão 1</li>`),
    "o caminho visível usa o rótulo curto; os dados estruturados, o completo");
  assert.ok(preview.includes('<nav class="pp-trail" aria-label="Você está em"><ol><li><a href="/">Início</a></li>'),
    "o caminho começa em Início, como na aplicação; o JSON-LD leva o nome do site");
  assert.ok(preview.includes("Ajuste de crédito ou retirada"));
  noSecrets(html, `${BACH}/q1`);
});

test("a question repeated in another edition of the same year points its canonical to the first one", async () => {
  const repeated = await page(`${LIC}/q2`);
  assert.equal(canonicalOf(repeated), `${ORIGIN}${BACH}/q2`);
  assert.ok(repeated.includes(`<meta property="og:url" content="${ORIGIN}${BACH}/q2" />`));
  assert.equal(breadcrumbOf(repeated).at(-1)[1], `${ORIGIN}${LIC}/q2`, "a trilha de navegação continua sendo a da página");
  assert.equal(canonicalOf(await page(`${BACH}/q2`)), `${ORIGIN}${BACH}/q2`);
  assert.equal(canonicalOf(await page(`${LIC}/q7`)), `${ORIGIN}${LIC}/q7`);
});

test("an image question shows the official crop, and only published official crops leave without a session", async () => {
  const url = `/api/question-images/${images.published}.webp`;
  const preview = previewOf(await page(`${BACH}/q3`));
  assert.match(preview, new RegExp(`<img src="${url}" width="\\d+" height="\\d+" alt="Questão 3 da prova ENADE Computação ${YEAR} · Bacharelado, recortada da página 1 do PDF oficial\\. Transcrição em Ler em texto\\." />`));
  assert.match(preview, /<details class="pp-transcription"><summary>Ler em texto<\/summary><p class="pp-disclosure">[^<]+sem revisão humana[^<]*<\/p><p class="pp-prompt">TEST ONLY PUBLIC recorte<\/p>/);
  assert.doesNotMatch(preview, /pp-key|gabarito|Alternativa <strong>/i);
  const image = await fetch(base + url);
  assert.equal(image.status, 200);
  assert.equal(image.headers.get("content-type"), "image/webp");
  assert.equal(image.headers.get("cache-control"), "public, max-age=86400");
  assert.equal(image.headers.get("set-cookie"), null);
  for (const sha of [images.draft, images.disabled])
    assert.equal((await fetch(`${base}/api/question-images/${sha}.webp`)).status, 401, "rascunho e família desligada pedem sessão");
});

test("the page map follows the access rules and the cache of the crop it describes", async () => {
  const map = await fetch(base + pageMapUrl(images.published));
  assert.equal(map.status, 200);
  assert.equal(map.headers.get("content-type"), "application/json; charset=utf-8");
  assert.equal(map.headers.get("cache-control"), "public, max-age=86400");
  assert.equal(map.headers.get("set-cookie"), null);
  assert.deepEqual(await map.json(), pageMapOf(images.published));
  for (const crop of [images.draft, images.disabled])
    assert.equal((await fetch(base + pageMapUrl(crop))).status, 401, "o mapa de um recorte restrito pede sessão, como o recorte");
  for (const name of [`${"0".repeat(64)}.json`, `${images.published}.json`, "..%2Ftest-only.json"])
    assert.equal((await fetch(`${base}/api/page-maps/${name}`)).status, 404, name);
});

test("addresses under an available track that are not pages answer 404 outside the index", async () => {
  const missing = [`${BACH}/q4`, `${BACH}/q99`, `${BACH}/q01`, `/enade/computacao/${YEAR}`,
    `/enade/computacao/${YEAR}-BACHARELADO`, "/enade/computacao/extra", `/pnd/computacao/${YEAR}`];
  for (const path of missing) {
    const html = await page(path, 404);
    assert.ok(html.includes('<meta name="robots" content="noindex" />'), path);
    assert.ok(!html.includes('id="page-preview"'), path);
    assert.match(html, /<app-root ngCspNonce="[^"]+"><\/app-root>/, `${path}: a web abre visível`);
  }
  for (const path of [`/poscomp/${YEAR}`, `/poscomp/${YEAR}/q1`, "/enade", "/questoes"]) {
    const html = await page(path);
    assert.match(html, /<title>shell<\/title>/, path);
    assert.equal(canonicalOf(html), undefined, path);
  }
});

test("the public API reads editions and questions without a session and never returns the explanation", async () => {
  const edition = await json(`/api/tracks/enade-computacao/editions/${YEAR}-bacharelado`);
  assert.equal(edition.firstImage, null);
  assert.deepEqual([edition.label, edition.shortLabel], [`ENADE Computação ${YEAR} · Bacharelado`, `${YEAR} · Bacharelado`]);
  assert.equal(edition.pageTitle, `ENADE Computação ${YEAR} · Bacharelado: prova oficial com gabarito · Caderno`);
  assert.deepEqual([edition.track.id, edition.family.id, edition.questionCount, edition.answerKey.finality],
    ["enade-computacao", "ENADE", 3, "ONLY_PUBLISHED"]);
  // Três objetivas não fazem prova completa; os minutos vêm do formato do ENADE até 2025.
  assert.deepEqual([edition.editionId, edition.fullExam, edition.minutes], [sources[0], false, 240]);
  assert.deepEqual(edition.questions.map((question: any) => [question.number, question.path, question.canonicalPath]),
    [1, 2, 3].map((n) => [n, `${BACH}/q${n}`, `${BACH}/q${n}`]));
  assert.equal(edition.questions[0].excerpt, "TEST ONLY PUBLIC enunciado com <script>alert(1)</script> & código: int x = 1; Qual é o valor de x?",
    "texto puro: a web escapa ao mostrar");

  const question = await json(`/api/tracks/enade-computacao/editions/${YEAR}-licenciatura/questions/2`);
  assert.deepEqual([question.path, question.canonicalPath, question.position, question.total], [`${LIC}/q2`, `${BACH}/q2`, 1, 3]);
  assert.equal(question.pageTitle, `ENADE Computação ${YEAR} · Licenciatura · Questão 2 · Caderno`);
  assert.equal(question.source.page, 1);
  assert.doesNotMatch(JSON.stringify(question), /officialAnswer|correctOptionId|answerKey|keyPage/);
  assert.deepEqual(question.options.map((option: any) => option.letter), ["A", "B"]);
  assert.equal(question.reviewOrigin, "ASSISTED");
  assert.deepEqual([question.previous, question.next?.path], [null, `${LIC}/q7`]);
  assert.ok(!("explanation" in question));
  noSecrets(JSON.stringify([edition, question]), "API");

  const image = await json(`/api/tracks/enade-computacao/editions/${YEAR}-bacharelado/questions/3`);
  assert.equal(image.coverUrl, `/api/exam-covers/${covers.published}.webp`);
  assert.equal(question.coverUrl, null, "licenciatura sem capa própria não herda a de bacharelado");
  assert.equal(image.presentation, "IMAGE");
  assert.equal(image.images[0].byteSize, (await (await fetch(base + image.images[0].url)).arrayBuffer()).byteLength);
  assert.deepEqual(image.images.map((item: any) => item.url), [`/api/question-images/${images.published}.webp`]);
  assert.deepEqual(image.images.map((item: any) => item.map), [pageMapUrl(images.published)]);

  const missing = [`enade-computacao/editions/${YEAR}`, `ENADE/editions/${YEAR}-bacharelado`, `poscomp/editions/${YEAR}-bacharelado`,
    `pnd-computacao/editions/${YEAR}`, `enade-computacao/editions/${YEAR}-bacharelado/questions/4`,
    `enade-computacao/editions/${YEAR}-bacharelado/questions/0`, `enade-computacao/editions/${YEAR}-bacharelado/questions/x`];
  for (const path of missing) assert.equal((await fetch(`${base}/api/tracks/${path}`)).status, 404, path);
});

test("a folha pública respeita versão, ordem e lacunas da própria edição", async () => {
  const path = `/api/tracks/enade-computacao/editions/${YEAR}-licenciatura/answer-sheet`;
  const sheet = await json(path);
  assert.equal(sheet.editionId, sources[2]);
  assert.deepEqual(sheet.items.map((item: any) => item.number), [2, 7, 8]);
  for (const item of sheet.items) {
    const q = await json(path.replace("answer-sheet", `questions/${item.number}`));
    assert.ok(!("officialAnswer" in q));
    assert.deepEqual(item, { versionId: q.versionId, number: q.number, path: q.path,
      letters: q.options.map((option: any) => option.letter).join(""), answer: "A" });
  }
  noSecrets(JSON.stringify(sheet), "folha");
  assert.equal((await fetch(base + path.replace("licenciatura", "inexistente"))).status, 404);
});

test("the collection lists each published official question by track and edition, without its text", async () => {
  const { tracks } = await json("/api/collection");
  assert.equal(tracks.some((track: any) => track.id === "poscomp"), false, "família desligada fica de fora");
  const enade = tracks.find((track: any) => track.id === "enade-computacao");
  const bachelor = enade.editions.find((edition: any) => edition.path === BACH);
  assert.deepEqual(Object.keys(bachelor).sort(), ["cover", "path", "questionCount", "questions", "shortLabel", "year"]);
  assert.equal(bachelor.questionCount, 45, "formato da prova, mesmo quando só parte está publicada");
  assert.deepEqual([bachelor.shortLabel, bachelor.year], [`${YEAR} · Bacharelado`, YEAR]);
  assert.deepEqual(bachelor.questions.map((question: any) => [question.number, question.path]),
    [1, 2, 3].map((n) => [n, `${BACH}/q${n}`]));
  assert.deepEqual(Object.keys(bachelor.questions[0]).sort(), ["hasResolution", "number", "path", "subject", "topic", "versionId"]);
  assert.deepEqual(bachelor.questions.map((q: any) => q.subject), ["TEST ONLY programação", null, null]);
  assert.equal(bachelor.questions[0].versionId, firstVersion);
  assert.deepEqual(bachelor.questions.map((q: any) => q.hasResolution), [true, false, true]);
  noSecrets(JSON.stringify(tracks), "coleção");
});

test("the collection gives each edition the cover of its exam, served only while the edition is public", async () => {
  const { tracks } = await json("/api/collection");
  const editions = tracks.find((track: any) => track.id === "enade-computacao").editions;
  const url = `/api/exam-covers/${covers.published}.webp`;
  assert.deepEqual(editions.find((edition: any) => edition.path === BACH).cover,
    { titlePage: true, images: [{ url, width: 300, height: 424 }] });
  assert.equal(editions.find((edition: any) => edition.path === LIC).cover, null, "prova sem capa no manifesto");

  const response = await fetch(base + url);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "image/webp");
  assert.equal(response.headers.get("cache-control"), "public, max-age=86400");
  assert.equal(response.headers.get("set-cookie"), null);
  assert.equal(sha256(Buffer.from(await response.arrayBuffer())), covers.published);
  // A capa do POSCOMP desligado está no manifesto, mas a edição não é pública.
  for (const file of [`${covers.disabled}.webp`, `${"0".repeat(64)}.webp`, `${covers.published}.png`, "capa.webp"])
    assert.equal((await fetch(`${base}/api/exam-covers/${file}`)).status, 404, file);
});

test("the track dossier links each edition to its public page; variants without an address get null", async () => {
  const enade = await json("/api/tracks/enade-computacao");
  assert.equal(enade.pageTitle, "ENADE Computação: questões oficiais com gabarito · Caderno");
  const mine = enade.editions.filter((edition: any) => edition.year === YEAR);
  assert.deepEqual(mine.map((edition: any) => [edition.modality, edition.path]), [["BACHARELADO", BACH], ["LICENCIATURA", LIC]]);
  const pnd = (await json("/api/tracks/pnd-computacao")).editions.filter((edition: any) => edition.year === YEAR);
  assert.deepEqual(pnd.map((edition: any) => edition.path), [null, null], "dois tipos da PND no mesmo ano: sem endereço");
});

test("the track sitemap lists editions and canonical questions with dates and crops", async () => {
  const index = await (await fetch(`${base}/sitemap.xml`)).text();
  assert.match(index, new RegExp(`<sitemap><loc>${ORIGIN}/sitemaps/enade-computacao\\.xml</loc><lastmod>\\d{4}-\\d{2}-\\d{2}</lastmod></sitemap>`));
  assert.ok(!index.includes("/sitemaps/poscomp.xml"));

  const response = await fetch(`${base}/sitemaps/enade-computacao.xml`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^application\/xml/);
  const sitemap = await response.text();
  assert.ok(sitemap.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'));
  const mine = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]).filter((loc) => loc.includes(`/${YEAR}-`));
  assert.deepEqual(mine, [BACH, `${BACH}/q1`, `${BACH}/q2`, `${BACH}/q3`, LIC, `${LIC}/q7`, `${LIC}/q8`].map((path) => ORIGIN + path),
    "a repetida da licenciatura e o rascunho ficam fora");
  assert.match(sitemap, new RegExp(`<url><loc>${ORIGIN}${BACH}/q3</loc><lastmod>\\d{4}-\\d{2}-\\d{2}</lastmod><image:image><image:loc>${ORIGIN}/api/question-images/${images.published}\\.webp</image:loc></image:image></url>`));
  assert.ok(!sitemap.includes(images.draft) && !sitemap.includes(images.disabled));
  for (const path of ["/sitemaps/poscomp.xml", "/sitemaps/nada.xml", "/sitemaps/ENADE-computacao.xml"])
    assert.equal((await fetch(base + path)).status, 404, path);
});

test("a question withdrawn after the catalog was cached stops being served", async () => {
  assert.ok((await page(`${LIC}/q8`)).includes("TEST ONLY PUBLIC questão que sai do ar"));
  await db.query("UPDATE editorial_question SET current_version_id=NULL WHERE id=$1", [withdrawnParent]);
  const html = await page(`${LIC}/q8`, 404);
  assert.ok(html.includes('<meta name="robots" content="noindex" />'));
  assert.equal((await fetch(`${base}/api/tracks/enade-computacao/editions/${YEAR}-licenciatura/questions/8`)).status, 404);
  assert.equal((await fetch(`${base}/api/tracks/enade-computacao/editions/${YEAR}-licenciatura/answer-sheet`)).status, 404);
});
