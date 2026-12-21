import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildCatalog, editionLabel, editionSegment, editionShortLabel, MIN_COMPARABLE_PROMPT, type CatalogRow,
} from "../apps/api/src/public-catalog.js";
import { promptHtml, summary } from "../apps/api/src/public-page-html.js";

// Regras do catálogo público (ADR-019) sem banco: segmento e rótulo da edição,
// variantes fora, canonical da questão repetida; e o texto das páginas.

const ENADE = { trackId: "enade-computacao", trackPath: "/enade/computacao", trackName: "ENADE Computação", trackPosition: 1 };
const ENADE_SI = { trackId: "enade-si", trackPath: "/enade/sistemas", trackName: "ENADE Sistemas", trackPosition: 4 };
const PND = { trackId: "pnd-computacao", trackPath: "/pnd/computacao", trackName: "PND Computação", trackPosition: 3, familyId: "PND" as const };

function row(overrides: Partial<CatalogRow>): CatalogRow {
  return {
    ...ENADE, familyId: "ENADE", sourceId: "s", year: 2021, modality: "BACHARELADO", area: "Computação",
    examTitle: "Prova", examUrl: "https://download.inep.gov.br/enade/prova.pdf", examSha256: "0".repeat(64),
    keyTitle: "Gabarito", keyUrl: "https://download.inep.gov.br/enade/gabarito.pdf", keyFinality: "DECLARED",
    versionId: `v-${overrides.sourceId ?? "s"}-${overrides.number ?? 1}`, number: 1, title: "Questão", topic: "Redes",
    excerpt: "Enunciado", fingerprint: `f-${overrides.sourceId ?? "s"}-${overrides.number ?? 1}`, promptLength: 120,
    publishedAt: null, imageHashes: [], questionCount: null, hasResolution: true, subject: null,
    ...overrides,
  };
}

test("the edition segment is the year, plus the modality when the track has more than one per year", () => {
  const own = (year: number, modality: string) => ({ year, modality, area: "Ciência da Computação" });
  assert.equal(editionSegment(own(2021, "BACHARELADO")), "2021-bacharelado");
  assert.equal(editionSegment(own(2021, "LICENCIATURA")), "2021-licenciatura");
  for (const modality of ["COMUM", "POS_GRADUACAO", "DOCENTE", "CST"]) assert.equal(editionSegment(own(2024, modality)), "2024", modality);
  assert.equal(editionLabel("ENADE Computação", own(2021, "LICENCIATURA")), "ENADE Computação 2021 · Licenciatura");
  assert.equal(editionLabel("POSCOMP", { year: 2024, modality: "POS_GRADUACAO", area: "Computação" }), "POSCOMP 2024");
  assert.deepEqual([editionShortLabel(own(2021, "BACHARELADO")), editionShortLabel(own(2024, "POS_GRADUACAO"))], ["2021 · Bacharelado", "2024"]);
});

test("sibling-area notebooks carry the area in segment and label, next to Ciência da Computação", () => {
  const segment = (modality: string, area: string) => editionSegment({ year: 2021, modality, area });
  assert.equal(segment("BACHARELADO", "Sistemas de Informação"), "2021-sistemas-de-informacao");
  assert.equal(segment("CST", "Análise e Desenvolvimento de Sistemas"), "2021-analise-e-desenvolvimento-de-sistemas");
  assert.equal(segment("CST", "Redes de Computadores"), "2021-redes-de-computadores");
  assert.equal(segment("CST", "Gestão da Tecnologia da Informação"), "2021-gestao-da-tecnologia-da-informacao");
  assert.equal(editionSegment({ year: 2023, modality: "BACHARELADO", area: "Engenharia de Computação" }), "2023-engenharia-de-computacao");
  assert.equal(editionLabel("ENADE Computação", { year: 2021, modality: "CST", area: "Redes de Computadores" }),
    "ENADE Computação 2021 · Redes de Computadores");
  // Antes, SI caía em 2021-bacharelado e os três CST em 2021: todos sairiam do ar, inclusive Ciência da Computação.
  const catalog = buildCatalog([
    row({ sourceId: "cc", area: "Ciência da Computação" }),
    row({ sourceId: "si", area: "Sistemas de Informação" }),
    row({ sourceId: "ads", modality: "CST", area: "Análise e Desenvolvimento de Sistemas" }),
    row({ sourceId: "redes", modality: "CST", area: "Redes de Computadores" }),
    row({ sourceId: "gti", modality: "CST", area: "Gestão da Tecnologia da Informação" }),
  ]);
  assert.deepEqual(catalog.tracks[0].editions.map((edition) => edition.segment), [
    "2021-bacharelado", "2021-sistemas-de-informacao", "2021-analise-e-desenvolvimento-de-sistemas",
    "2021-redes-de-computadores", "2021-gestao-da-tecnologia-da-informacao",
  ]);
});

test("rows become editions with one address per question, in the order they arrive", () => {
  const catalog = buildCatalog([
    row({ sourceId: "a", number: 1 }), row({ sourceId: "a", number: 2 }),
    row({ sourceId: "b", modality: "LICENCIATURA", number: 3 }),
  ]);
  assert.deepEqual(catalog.tracks.map((track) => [track.id, track.editions.map((edition) => edition.path)]),
    [["enade-computacao", ["/enade/computacao/2021-bacharelado", "/enade/computacao/2021-licenciatura"]]]);
  const edition = catalog.editionsByPath.get("/enade/computacao/2021-bacharelado")!;
  assert.deepEqual(edition.questions.map((question) => question.path),
    ["/enade/computacao/2021-bacharelado/q1", "/enade/computacao/2021-bacharelado/q2"]);
  assert.equal(edition.label, "ENADE Computação 2021 · Bacharelado");
  assert.deepEqual(catalog.questionsByPath.get("/enade/computacao/2021-bacharelado/q2"), { edition, index: 1 });
});

test("variants that would share an address are left out, and a track with only variants disappears", () => {
  const catalog = buildCatalog([
    row({ ...PND, sourceId: "tipo-1", year: 2025, modality: "DOCENTE" }),
    row({ ...PND, sourceId: "tipo-2", year: 2025, modality: "DOCENTE" }),
    row({ sourceId: "enade", year: 2025 }),
  ]);
  assert.deepEqual(catalog.tracks.map((track) => track.id), ["enade-computacao"]);
  assert.equal(catalog.editionsByPath.get("/pnd/computacao/2025"), undefined);
  assert.equal(catalog.questionsByPath.get("/pnd/computacao/2025/q1"), undefined);
});

test("a repeated question points its canonical to the first occurrence: track, then modality, then number", () => {
  const shared = { fingerprint: "formacao-geral", year: 2021 };
  const catalog = buildCatalog([
    row({ ...ENADE_SI, sourceId: "si", number: 1, ...shared }),
    row({ sourceId: "lic", modality: "LICENCIATURA", number: 2, ...shared }),
    row({ sourceId: "bach", number: 5, ...shared }),
    // Outra família ou outro ano: questões diferentes, mesmo com o mesmo texto.
    row({ ...PND, sourceId: "pnd", modality: "DOCENTE", number: 1, ...shared }),
    row({ sourceId: "outro-ano", year: 2022, number: 5, fingerprint: "formacao-geral" }),
  ]);
  const canonical = (path: string) => {
    const found = catalog.questionsByPath.get(path)!;
    return found.edition.questions[found.index].canonicalPath;
  };
  const first = "/enade/computacao/2021-bacharelado/q5";
  assert.equal(canonical(first), first);
  assert.equal(canonical("/enade/computacao/2021-licenciatura/q2"), first);
  assert.equal(canonical("/enade/sistemas/2021-bacharelado/q1"), first);
  assert.equal(canonical("/pnd/computacao/2021/q1"), "/pnd/computacao/2021/q1");
  assert.equal(canonical("/enade/computacao/2022-bacharelado/q5"), "/enade/computacao/2022-bacharelado/q5");
});

test("short prompts and left-out variants never take part in the canonical", () => {
  const short = { fingerprint: "recorte", promptLength: MIN_COMPARABLE_PROMPT - 1 };
  const shared = { fingerprint: "formacao-geral" };
  const catalog = buildCatalog([
    row({ sourceId: "bach", number: 1, ...short }), row({ sourceId: "lic", modality: "LICENCIATURA", number: 1, ...short }),
    // Duas provas COMUM no mesmo ano ficam fora; a de bacharelado não aponta para elas.
    row({ sourceId: "comum-1", modality: "COMUM", number: 9, ...shared }),
    row({ sourceId: "comum-2", modality: "COMUM", number: 9, ...shared }),
    row({ sourceId: "bach", number: 9, ...shared }),
  ]);
  const canonical = (path: string) => {
    const found = catalog.questionsByPath.get(path)!;
    return found.edition.questions[found.index].canonicalPath;
  };
  assert.equal(canonical("/enade/computacao/2021-licenciatura/q1"), "/enade/computacao/2021-licenciatura/q1");
  assert.equal(canonical("/enade/computacao/2021-bacharelado/q9"), "/enade/computacao/2021-bacharelado/q9");
  assert.equal(catalog.editionsByPath.get("/enade/computacao/2021"), undefined);
});

test("page texts drop code and figure markers, cut on a word and escape markup", () => {
  assert.equal(summary("Considere o código:\n```python\nx = 1\n```\n[figura]\nQual   é\to valor?"), "Considere o código: x = 1 Qual é o valor?");
  assert.equal(summary(`${"palavra ".repeat(30)}fim`, 40), "palavra palavra palavra palavra palavra…", "40 caracteres com as reticências");
  assert.equal(summary(`Lista: ${"a".repeat(60)}`, 40), `Lista: ${"a".repeat(32)}…`, "palavra enorme é cortada");
  assert.equal(summary("Texto curto, sem corte."), "Texto curto, sem corte.");

  assert.equal(promptHtml("Antes <b>&</b>\n[figura]\n```c\nif (a < b) {}\n```\nDepois"),
    '<p class="pp-prompt">Antes &lt;b&gt;&amp;&lt;/b&gt;</p><pre class="pp-code"><code>if (a &lt; b) {}</code></pre><p class="pp-prompt">Depois</p>');
  assert.equal(promptHtml("[figura]"), "");
});

test("edition lists replace source URLs with a subject or title without changing the source", () => {
  const source = row({ excerpt: "Disponível em: https://example.org/figura", subject: "Análise de gráficos" });
  const edition = buildCatalog([source, row({ number: 2, excerpt: "www.example.org", title: "Referências" }),
    row({ number: 3, excerpt: "Leia o texto a seguir." })]).tracks[0].editions[0];
  assert.deepEqual(edition.questions.map(q => q.excerpt), ["Análise de gráficos", "Referências", "Leia o texto a seguir."]);
  assert.equal(source.excerpt, "Disponível em: https://example.org/figura");
});
