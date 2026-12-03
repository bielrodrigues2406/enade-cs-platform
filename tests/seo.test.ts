import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { insertExam, insertOfficial } from "./fixtures/official-questions.js";

// SEO no servidor (ADR-018, decisão 8): cabeçalho próprio no endereço de cada
// trilha disponível, robots.txt e sitemap.xml. As variáveis valem só neste
// processo; o POSCOMP fica desligado, como na produção.
process.env.EXAM_FAMILIES = "ENADE,PND";
process.env.APP_ORIGIN = "https://caderno.example";
const web = mkdtempSync(join(tmpdir(), "seo-web-"));
copyFileSync("tests/fixtures/test-only-shell.html", join(web, "index.html"));
process.env.WEB_DIST = web;
const { createApp, db } = await import("../apps/api/src/main.js");
const { availableTracks, withHead } = await import("../apps/api/src/seo.js");
const { webShell } = await import("../apps/api/src/web-shell.js");

const ORIGIN = "https://caderno.example";
const sources: string[] = [];
let app: Awaited<ReturnType<typeof createApp>>, base: string;

before(async () => {
  // Uma oficial publicada no ENADE e uma na PND deixam as duas trilhas
  // disponíveis. A área não é usada por outras suítes, que rodam em paralelo.
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const enade = await insertExam(client, "ENADE", 2095);
    const pnd = await insertExam(client, "PND", 2095);
    sources.push(enade.id, enade.key, pnd.id, pnd.key);
    await insertOfficial(client, enade, 1, "Interação humano-computador", "TEST ONLY SEO ENADE");
    await insertOfficial(client, pnd, 1, "Interação humano-computador", "TEST ONLY SEO PND");
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
  app = await createApp(); await app.listen(0, "127.0.0.1"); base = await app.getUrl();
});

after(async () => {
  try {
    await db.query("DELETE FROM editorial_question WHERE official_exam_id=ANY($1::uuid[])", [sources]);
    await db.query("DELETE FROM source_document WHERE id=ANY($1::uuid[])", [sources]);
  } finally {
    await app?.close(); await db.end(); rmSync(web, { recursive: true, force: true });
  }
});

async function page(path: string) {
  const response = await fetch(base + path);
  assert.equal(response.status, 200, path);
  return response.text();
}

test("a track address is served with its own title, description, canonical and Open Graph", async () => {
  const html = await page("/enade/computacao");
  const title = "ENADE Computação: questões oficiais com gabarito · CadernoCC";
  assert.equal(html.match(/<title>/g)?.length, 1);
  assert.ok(html.includes(`<title>${title}</title>`));
  assert.ok(html.includes(`<meta property="og:title" content="${title}" />`));
  assert.match(html, /<meta name="description" content="Questões oficiais do ENADE de Computação com o gabarito do Inep, [^"]+" \/>/);
  assert.ok(html.includes(`<link rel="canonical" href="${ORIGIN}/enade/computacao" />`));
  assert.ok(html.includes(`<meta property="og:url" content="${ORIGIN}/enade/computacao" />`));
  assert.ok(html.includes('<meta property="og:locale" content="pt_BR" />'));
  assert.ok(!html.includes("__CSP_NONCE__"));
  // A barra final leva ao mesmo endereço canônico.
  assert.ok((await page("/pnd/computacao/")).includes(`<link rel="canonical" href="${ORIGIN}/pnd/computacao" />`));
});

test("other addresses and tracks of disabled families keep the default head", async () => {
  for (const path of ["/", "/questoes", "/poscomp", "/enade", "/enade/computacao/extra"]) {
    const html = await page(path);
    assert.match(html, /<title>shell<\/title>/, path);
    assert.doesNotMatch(html, /name="description"|rel="canonical"/, path);
  }
});

test("robots.txt and sitemap.xml list only public pages and available tracks", async () => {
  const robots = await fetch(`${base}/robots.txt`);
  assert.equal(robots.status, 200);
  assert.match(robots.headers.get("content-type") ?? "", /^text\/plain/);
  const rules = await robots.text();
  for (const path of ["/api/", "/caderno", "/treino", "/conquistas", "/perfil", "/curadoria", "/administracao"])
    assert.ok(rules.split("\n").includes(`Disallow: ${path}`), path);
  for (const line of ["User-agent: *", `Sitemap: ${ORIGIN}/sitemap.xml`]) assert.ok(rules.split("\n").includes(line), line);
  assert.doesNotMatch(rules, /Disallow: \/(questoes|provas|discursivas|biblioteca|enade|pnd)/, "conteúdo público fica indexável");

  const sitemap = await fetch(`${base}/sitemap.xml`);
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get("content-type") ?? "", /^application\/xml/);
  const locations = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(locations, ["/", "/gabarito-2026", "/enade/computacao", "/pnd/computacao"].map((path) => ORIGIN + path));
  assert.equal((await fetch(`${base}/sitemap.xml`, { method: "HEAD" })).status, 200);
  assert.ok((await fetch(`${base}/sitemap.xml`, { method: "POST" })).status >= 400, "só GET e HEAD");
});

test("head values are escaped, the track list is cached and a failed lookup keeps the default head", async () => {
  const html = withHead('<head><title>x</title>\n<meta name="description" content="antiga">\n</head>', {
    title: "<script>alert(1)</script>", description: '" onfocus="x', url: `${ORIGIN}/a?b=1&c=2`,
  });
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("<title>&lt;script&gt;alert(1)&lt;/script&gt;</title>"));
  assert.ok(html.includes('content="&quot; onfocus=&quot;x"'));
  assert.ok(html.includes(`href="${ORIGIN}/a?b=1&amp;c=2"`));
  assert.equal(html.match(/name="description"/g)?.length, 1, "a descrição antiga sai");

  let calls = 0, down = true;
  const tracks = availableTracks(async () => {
    calls++;
    if (down) throw new Error("banco fora do ar");
    return [];
  });
  await assert.rejects(tracks(), /banco fora do ar/);
  down = false;
  assert.deepEqual(await tracks(), [], "o erro não fica em cache");
  assert.deepEqual(await tracks(), []);
  assert.equal(calls, 2);

  const shell = webShell(web, async () => { throw new Error("banco fora do ar"); });
  const sent = await new Promise<string>((resolve) => {
    const res: any = { setHeader: () => res, type: () => res, send: (body: string) => resolve(body) };
    shell({ method: "GET", path: "/enade/computacao" }, res, () => resolve("next"));
  });
  assert.match(sent, /<title>shell<\/title>/);
});
