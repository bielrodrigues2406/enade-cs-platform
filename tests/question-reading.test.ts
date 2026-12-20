import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assertIndependentReview,
  parseReading,
  parseReadingReview,
  readingDigest,
} from "../apps/api/src/question-reading.js";

// Leitura sintética (TEST ONLY): exercita o contrato da ADR-021 sem banco.
const SHA_EXAM = "a".repeat(64);
const SHA_FIGURE = "b".repeat(64);
const SHA_READING = "c".repeat(64);
const pages = [{ page: 1, width: 400, height: 600 }];
// Caixa de 72 × 36 pt a 300 DPI = 300 × 150 px.
const figure = { file: "Q1-f1.webp", page: 1, box: { x0: 10, y0: 20, x1: 82, y1: 56 }, sha256: SHA_FIGURE, width: 300, height: 150, byteSize: 900 };
const options = (count = 5) => "ABCDE".slice(0, count).split("").map((letter) => ({
  letter, blocks: [{ kind: "paragraph", text: `TEST ONLY alternativa ${letter}` }],
}));

type Block = Record<string, unknown>;
function item(blocks: Block[], extra: Record<string, unknown> = {}) {
  return { key: "Q1", blocks, options: options(), figures: [], ...extra };
}
function reading(items: unknown[], extra: Record<string, unknown> = {}) {
  return { document: "test-only-exam", examSha256: SHA_EXAM, extractor: "claude", harness: "claude-code", items, ...extra };
}
const parseItem = (blocks: Block[], extra: Record<string, unknown> = {}) =>
  parseReading(reading([item(blocks, extra)]), pages).items.get("Q1")!;
const rejects = (blocks: Block[], message: RegExp, extra: Record<string, unknown> = {}) =>
  assert.throws(() => parseItem(blocks, extra), message);

test("aceita os seis tipos de bloco e devolve o conteúdo em forma canônica", () => {
  const blocks: Block[] = [
    { kind: "paragraph", text: "TEST ONLY: considere o código.\nSegunda linha do mesmo parágrafo." },
    { kind: "code", text: "1 #include <stdio.h>\n2 int main() {\n3     return 0;\n4 }" },
    { kind: "list", ordered: true, items: ["primeiro", "segundo"] },
    { kind: "table", header: ["x", "f(x)"], rows: [["0", "1"], ["1", ""]] },
    { kind: "assertions", items: [{ label: "I", text: "TEST ONLY afirmativa." }] },
    { kind: "paragraph", text: "PORQUE" },
    { kind: "assertions", items: [{ label: "II", text: "TEST ONLY razão." }] },
    { kind: "figure", image: 0, alt: "TEST ONLY: grafo com os vértices A e B." },
  ];
  const parsed = parseItem(blocks, { figures: [figure] });
  assert.equal(parsed.number, 1);
  assert.deepEqual(parsed.blocks, blocks);
  assert.deepEqual(parsed.options.map((option) => option.letter), ["A", "B", "C", "D", "E"]);
  assert.equal(parsed.figures[0].sha256, SHA_FIGURE);
});

test("trata sinais de HTML como texto e recusa caracteres invisíveis ou de controle", () => {
  const html = "TEST ONLY <script>alert(1)</script> & <b>negrito</b>";
  assert.equal((parseItem([{ kind: "paragraph", text: html }]).blocks[0] as { text: string }).text, html);
  for (const text of ["com\ttabulação", "com\r\nretorno", "hífen\u00adcondicional", "direção\u202eoposta", "sem\u200bespaço",
    "chave\uf07d de símbolo", "substituto\ud800isolado"])
    rejects([{ kind: "paragraph", text }], /tabulação, \\r, caractere invisível ou de uso privado/);
  rejects([{ kind: "paragraph", text: "cafe\u0301" }], /NFC/);
});

test("confere bordas, linhas em branco e quebras conforme o tipo do bloco", () => {
  rejects([{ kind: "paragraph", text: " espaço na frente" }], /sobrando/);
  rejects([{ kind: "paragraph", text: "linha com espaço \nno fim" }], /sobrando/);
  rejects([{ kind: "paragraph", text: "dois parágrafos\n\nnum bloco" }], /linha em branco/);
  rejects([{ kind: "list", ordered: false, items: ["item\ncom quebra"] }], /quebra de linha/);
  rejects([{ kind: "code", text: "x = 1 \ny = 2" }], /sobrando/);
  rejects([{ kind: "code", text: "\nx = 1" }], /sobrando/);
  // Código pode começar indentado e ter linha em branco no meio.
  assert.equal((parseItem([{ kind: "code", text: "    x = 1\n\n    y = 2" }]).blocks[0] as { text: string }).text, "    x = 1\n\n    y = 2");
});

test("recusa tipo desconhecido, campo extra e estrutura incoerente", () => {
  rejects([{ kind: "html", text: "<p>x</p>" }], /tipo de bloco desconhecido/);
  rejects([{ kind: "paragraph", text: "x", style: "bold" }], /campo inesperado "style"/);
  rejects([{ kind: "list", ordered: "sim", items: ["x"] }], /numerada/);
  rejects([{ kind: "table", header: ["a", "b"], rows: [["1"]] }], /2 colunas/);
  rejects([{ kind: "assertions", items: [{ label: "I", text: "a" }, { label: "I", text: "b" }] }], /rótulo I repetido/);
  rejects([], /de 1 a 60 itens/);
});

test("figura precisa existir na lista e toda figura recortada precisa ser usada", () => {
  rejects([{ kind: "figure", image: 0, alt: "sem recorte" }], /lista de figuras/);
  rejects([{ kind: "paragraph", text: "recorte sem bloco" }], /toda figura recortada/, { figures: [figure] });
  rejects([{ kind: "figure", image: 0, alt: "nome errado" }], /arquivo, página ou dimensões/, {
    figures: [{ ...figure, file: "Q1-1.webp" }],
  });
  rejects([{ kind: "figure", image: 0, alt: "a 200 DPI" }], /incompatível com os pixels/, {
    figures: [{ ...figure, width: 200, height: 100 }],
  });
  // A figura também pode estar numa alternativa.
  const inOption = parseItem([{ kind: "paragraph", text: "enunciado" }], {
    figures: [figure],
    options: [...options(4), { letter: "E", blocks: [{ kind: "figure", image: 0, alt: "gráfico da alternativa E" }] }],
  });
  assert.equal(inOption.options[4].blocks[0].kind, "figure");
});

test("alternativas seguem A, B, C… com de duas a cinco letras", () => {
  const paragraph = [{ kind: "paragraph", text: "enunciado" }];
  rejects(paragraph, /ordem A, B, C/, { options: [options(2)[1], options(2)[0]] });
  rejects(paragraph, /de 2 a 5 itens/, { options: options(1) });
  assert.equal(parseItem(paragraph, { options: options(4) }).options.length, 4);
});

test("a chave e a identificação da leitura são conferidas", () => {
  assert.throws(() => parseReading(reading([item([{ kind: "paragraph", text: "x" }], { key: "D1" })]), pages), /Chave/);
  const twice = item([{ kind: "paragraph", text: "x" }]);
  assert.throws(() => parseReading(reading([twice, twice]), pages), /repetida/);
  assert.throws(() => parseReading(reading([twice], { extractor: "Claude Code" }), pages), /Agente extrator/);
});

const review = (extra: Record<string, unknown> = {}) => ({
  document: "test-only-exam", examSha256: SHA_EXAM, readingSha256: SHA_READING, reviewer: "antigravity",
  harness: "antigravity", reviewedAt: "2026-12-20T12:00:00Z",
  items: [{ key: "Q1", verdict: "APPROVED", notes: "TEST ONLY" }, { key: "Q2", verdict: "BLOCKED", reason: "TEST ONLY: célula trocada" }],
  ...extra,
});

test("a conferência exige outro agente, outro harness e a mesma leitura", () => {
  const parsedReading = parseReading(reading([item([{ kind: "paragraph", text: "x" }])]), pages);
  const parsedReview = parseReadingReview(review());
  assert.deepEqual(parsedReview.items.map((verdict) => verdict.verdict), ["APPROVED", "BLOCKED"]);
  assertIndependentReview(parsedReading, parsedReview, SHA_READING);
  assert.throws(() => assertIndependentReview(parsedReading, parsedReview, "d".repeat(64)), /outra versão da leitura/);
  assert.throws(() => assertIndependentReview(parsedReading, parseReadingReview(review({ reviewer: "claude" })), SHA_READING), /extraiu/);
  assert.throws(() => assertIndependentReview(parsedReading, parseReadingReview(review({ harness: "claude-code" })), SHA_READING), /harness/);
  assert.throws(() => assertIndependentReview(parsedReading, parseReadingReview(review({ document: "outra-prova" })), SHA_READING), /mesma prova/);
  assert.throws(() => parseReadingReview(review({ items: [{ key: "Q1", verdict: "BLOCKED" }] })), /Motivo do bloqueio/);
  assert.throws(() => parseReadingReview(review({ items: [{ key: "Q1", verdict: "OK" }] })), /Veredito/);
});

test("a data da conferência é um instante com fuso e existe no calendário", () => {
  // Sem fuso, o mesmo texto mudaria de instante com o fuso da conexão e trocaria a ordem das conferências.
  for (const reviewedAt of ["2026-12-20T12:00:00", "2026-12-20", "2026-12-20 12:00:00Z", "2026-12-20T12:00Z", 1797768000000])
    assert.throws(() => parseReadingReview(review({ reviewedAt })), /use data, hora e Z ou deslocamento/, String(reviewedAt));
  for (const reviewedAt of ["2026-02-30T12:00:00Z", "2026-12-20T24:00:00Z", "2026-12-20T12:00:00+24:00"])
    assert.throws(() => parseReadingReview(review({ reviewedAt })), /inexistente no calendário/, reviewedAt);
  for (const reviewedAt of ["2026-12-20T09:00:00-03:00", "2026-12-20T12:00:00.123456Z", "2028-02-29T12:00:00Z"])
    assert.equal(parseReadingReview(review({ reviewedAt })).reviewedAt, reviewedAt);
});

test("o resumo muda só quando o conteúdo publicado muda", () => {
  const first = parseItem([{ kind: "paragraph", text: "TEST ONLY enunciado" }]);
  const same = parseItem([{ kind: "paragraph", text: "TEST ONLY enunciado" }]);
  const changed = parseItem([{ kind: "paragraph", text: "TEST ONLY enunciado corrigido" }]);
  assert.equal(readingDigest(first), readingDigest(same));
  assert.notEqual(readingDigest(first), readingDigest(changed));
});
