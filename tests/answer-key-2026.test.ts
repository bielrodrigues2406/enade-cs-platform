import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BOOKLETS,
  OFFICIAL_BOOKLET_KEYS,
  divergentQuestionIds,
  hasCaution,
  otherBookletNumbers,
  DISCURSIVE_QUESTION,
  OBJECTIVE_QUESTIONS,
  answerKeyLeafPath,
  areaBreakdown,
  normalizeForSearch,
  scoreMarks,
  searchableText,
} from "../apps/web/src/answer-key-2026.js";
import { LETTERS } from "../apps/web/src/answer-key-2026.types.js";

// Gabarito do ENADE 2026 (GAB-26): integridade da transcrição do caderno 3103,
// conferência com o gabarito preliminar do Inep e contas que a página mostra.

test("the booklet has 45 objective items in order, 15 general and 30 specific", () => {
  assert.deepEqual(OBJECTIVE_QUESTIONS.map((q) => q.number), Array.from({ length: 45 }, (_, i) => i + 1));
  assert.equal(OBJECTIVE_QUESTIONS.filter((q) => q.part === "geral").length, 15);
  assert.ok(OBJECTIVE_QUESTIONS.every((q) => (q.number <= 15) === (q.part === "geral")));
});

test("every item has four options, an answer among them, a topic and an AI comment", () => {
  for (const q of OBJECTIVE_QUESTIONS) {
    assert.deepEqual(Object.keys(q.options).sort(), [...LETTERS], `questão ${q.number}`);
    assert.ok(LETTERS.includes(q.answer), `questão ${q.number}`);
    assert.ok(q.topic.length > 3 && q.reasoning.length > 40 && q.stem.length > 10, `questão ${q.number}`);
  }
  assert.deepEqual(
    OBJECTIVE_QUESTIONS.filter((q) => q.confidence === "media").map((q) => q.number),
    [10, 14, 28, 45],
  );
  assert.deepEqual(DISCURSIVE_QUESTION.items.map((i) => [i.letter, i.points]), [["a", 3], ["b", 2], ["c", 5]]);
});

test("figures referenced by the transcription exist as public files", async () => {
  const { existsSync } = await import("node:fs");
  const figures = [...OBJECTIVE_QUESTIONS.flatMap((q) => q.blocks), ...DISCURSIVE_QUESTION.items.flatMap((i) => i.expected)]
    .flatMap((b) => (b.kind === "figure" ? [b.src] : []));
  assert.equal(figures.length, 4);
  const extra = BOOKLETS.flatMap((b) => b.questions).flatMap((q) => q.blocks).flatMap((b) => (b.kind === "figure" ? [b.src] : []));
  for (const src of extra) assert.ok(existsSync(`apps/web/public/${src}`), src);
  for (const src of figures) assert.ok(existsSync(`apps/web/public/${src}`), src);
});

test("area breakdown counts the 30 specific items, most frequent first", () => {
  const areas = areaBreakdown(OBJECTIVE_QUESTIONS.filter((q) => q.part === "especifico"));
  assert.equal(areas.reduce((sum, a) => sum + a.numbers.length, 0), 30);
  assert.deepEqual(areas[0], { area: "Matemática", numbers: [16, 24, 27, 37] });
  assert.deepEqual(areas.find((a) => a.area === "Redes")?.numbers, [20]);
  assert.deepEqual(areas.find((a) => a.area === "Segurança")?.numbers, [21, 34, 40]);
  for (let i = 1; i < areas.length; i++) assert.ok(areas[i - 1].numbers.length >= areas[i].numbers.length);
});

test("score counts only marked items, by part", () => {
  const score = scoreMarks(OBJECTIVE_QUESTIONS, { 1: "B", 5: "D", 20: "C" });
  assert.deepEqual([score.right, score.answered, score.total], [2, 3, 45]);
  assert.deepEqual(score.parts.map((p) => [p.part, p.right, p.answered, p.total]), [["geral", 1, 2, 15], ["especifico", 1, 1, 30]]);
  assert.equal(scoreMarks(OBJECTIVE_QUESTIONS, {}).answered, 0);
});

test("search ignores accents and case and reaches options and tables", () => {
  assert.equal(normalizeForSearch("Vigenère PÁGINA"), "vigenere pagina");
  const find = (term: string) => OBJECTIVE_QUESTIONS.filter((q) => searchableText(q).includes(term)).map((q) => q.number);
  assert.deepEqual(find("vigenere"), [40]);
  assert.ok(find("2001:db8:1234::/48").includes(20));
  assert.ok(find("pretexting").includes(21));
});

test("the Dudu poses made for the answer key are published", async () => {
  const { existsSync } = await import("node:fs");
  for (const pose of ["gabarito", "carimbo", "cadernos", "prova-entregue", "grafico"])
    assert.ok(existsSync(`apps/web/public/mascot/${pose}.webp`), pose);
});

// Gabarito preliminar do Inep (PDFs GB_1 a GB_5, conferidos em 15/12/2026).
const OFFICIAL: Record<string, string> = {
  "3101": "CAABADDCABBABBC" + "DDDDBADAACAADBCACADBBCDACBABDC",
  "3102": "DDCABBABBCDCBCC" + "AADBCACADBBCDACBABDCDAABDCCCDC",
  "3103": "BABBCDCBCCDABDD" + "BCDACBABDCDAABDCCCDCCBCDBDAAAD",
  "3104": "DCBCCDABDDCAABA" + "DAABDCCCDCCBCDBDAAADDDDDBADAAC",
  "3105": "DABDDCAABADDCAB" + "CBCDBDAAADDDDDBADAACAADBCACADB",
};

test("each booklet has 45 items and the Inep preliminary key", () => {
  assert.deepEqual(BOOKLETS.map((b) => b.code), ["3101", "3102", "3103", "3104", "3105"]);
  for (const booklet of BOOKLETS) {
    assert.equal(booklet.questions.length, 45, booklet.code);
    assert.equal(booklet.questions.map((q) => q.answer).join(""), OFFICIAL[booklet.code], booklet.code);
    assert.equal(OFFICIAL_BOOKLET_KEYS[booklet.code].letters, OFFICIAL[booklet.code], booklet.code);
    assert.equal(booklet.questions.filter((q) => q.part === "geral").length, 15, booklet.code);
    assert.equal(new Set(booklet.ids).size, 45, `${booklet.code}: questão repetida`);
  }
  assert.equal(new Set(BOOKLETS.flatMap((booklet) => booklet.ids)).size, 75);
});

test("our resolution matches the Inep key except in two documented questions", () => {
  // 3103-28 (problema da parada): o Inep marca A; a resolução do Caderno, B.
  // 3103-37 (regressão): o Inep marca B; o texto impresso sustenta D.
  assert.deepEqual(divergentQuestionIds(BOOKLETS).sort(), ["3103-28", "3103-37"]);
  const b3103 = BOOKLETS.find((b) => b.code === "3103")!;
  assert.deepEqual([b3103.questions[27].answer, b3103.questions[27].ownAnswer], ["A", "B"]);
  assert.deepEqual([b3103.questions[36].answer, b3103.questions[36].ownAnswer], ["B", "D"]);
  const divergent = BOOKLETS.flatMap((b) => b.questions.filter((q) => q.ownAnswer).map((q) => `${b.code}-${q.number}`));
  assert.deepEqual(divergent, ["3102-38", "3103-28", "3103-37", "3104-18", "3104-27", "3105-17"]);
});

test("every occurrence of a divergence counts as a caution, keeping the editorial confidence", () => {
  const cautions = (code: string) => BOOKLETS.find((b) => b.code === code)!.questions.filter(hasCaution).map((q) => q.number);
  // As seis ocorrências das duas divergências entram na contagem, no filtro, na folha e no índice.
  for (const [code, number] of [["3102", 38], ["3103", 28], ["3103", 37], ["3104", 18], ["3104", 27], ["3105", 17]] as const) {
    assert.ok(cautions(code).includes(number), `${code}-${number}`);
  }
  assert.deepEqual(cautions("3103"), [10, 14, 28, 37, 45]);
  // A 3103-37 segue com confiança alta na resolução própria: a ressalva vem da divergência.
  assert.equal(BOOKLETS.find((b) => b.code === "3103")!.questions[36].confidence, "alta");
});

test("shared questions keep their number mapping across booklets", () => {
  const [b3101, , b3103, b3104, b3105] = BOOKLETS;
  assert.equal(OBJECTIVE_QUESTIONS, b3103.questions);
  // Ordem fotografada do 3101: dois blocos finais de cada parte, depois o bloco inicial do 3103.
  assert.deepEqual(b3101.ids, [
    ...b3104.ids.slice(10, 15), ...b3105.ids.slice(10, 15), ...b3103.ids.slice(0, 5),
    ...b3104.ids.slice(35, 45), ...b3105.ids.slice(35, 45), ...b3103.ids.slice(15, 25),
  ]);
  // Meu SUS Digital: 01 no 3101, 11 no 3104 e 06 no 3105.
  assert.deepEqual(otherBookletNumbers(b3101, 1), [{ code: "3104", number: 11 }, { code: "3105", number: 6 }]);
  // Vigenère: 40 no 3103, 30 no 3104, 20 no 3105.
  assert.deepEqual(otherBookletNumbers(b3103, 40), [{ code: "3104", number: 30 }, { code: "3105", number: 20 }]);
  assert.equal(b3104.questions[29].topic, b3103.questions[39].topic);
  assert.deepEqual(otherBookletNumbers(b3103, 1), [{ code: "3101", number: 11 }, { code: "3102", number: 6 }]);
  // Autômato: 17 no 3101, 37 no 3104 e 27 no 3105.
  assert.deepEqual(otherBookletNumbers(b3104, 37), [{ code: "3101", number: 17 }, { code: "3105", number: 27 }]);
  assert.equal(b3105.questions[26].topic, "Autômato de detecção de ataques");
});

test("answerKeyLeafPath builds canonical links for default, alternate and discursive leaves", () => {
  assert.equal(answerKeyLeafPath("/gabarito-2026", "", "3103", { kind: "objective", number: 1 }), "/gabarito-2026?caderno=3103");
  assert.equal(answerKeyLeafPath("/gabarito-2026", "", "3103", { kind: "objective", number: 40 }), "/gabarito-2026?caderno=3103&q=40");
  assert.equal(answerKeyLeafPath("/gabarito-2026", "?q=2", "3101", { kind: "objective", number: 1 }), "/gabarito-2026?caderno=3101");
  assert.equal(answerKeyLeafPath("/gabarito-2026", "", "3101", { kind: "discursive" }), "/gabarito-2026?caderno=3101&q=discursiva");
  assert.equal(answerKeyLeafPath("/gabarito-2026", "?utm_source=turma&q=5", "3103", { kind: "objective", number: 40 }), "/gabarito-2026?utm_source=turma&q=40&caderno=3103");
});
