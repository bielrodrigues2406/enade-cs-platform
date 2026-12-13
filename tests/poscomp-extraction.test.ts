import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { classify, cropBoxes, pageBands, segmentQuestions, selectAnswerKey } from "../scripts/lib/question-extraction.mjs";
import {
  letterParenMarker,
  lowerParenMarker,
  markPageNoise,
  dottedQuestionHeader,
  marginNumberHeader,
  mergeOverprintedWords,
  parsePoscompAnswerKey,
  poscompFormat,
} from "../scripts/lib/poscomp-extraction.mjs";

// Formato do POSCOMP na extração (POS-SRC1, inventário POS-INV1 §5). Páginas
// e gabaritos sintéticos TEST ONLY, com a geometria dos cadernos da Fundatec
// e do caderno da UFG (2015).
const catalog = JSON.parse(readFileSync("data/poscomp-sources.json", "utf8"));
const format = (year: number, extra = {}) => poscompFormat({ id: `test-only-poscomp-${year}`, year, ...extra }, catalog);

type Word = { text: string; xMin: number; yMin: number; xMax: number; yMax: number; noise?: boolean };
const line = (text: string, x: number, y: number, height = 12.2): Word[] => {
  let cursor = x;
  return text.split(" ").map((t) => {
    const word = { text: t, xMin: cursor, yMin: y, xMax: cursor + t.length * 6, yMax: y + height };
    cursor = word.xMax + 4;
    return word;
  });
};
const a4 = (words: Word[]) => ({ width: 595.44, height: 842, words });
const options = (letters: string, y: number, texts = ["1", "2", "3", "4", "5"]) =>
  [...letters].flatMap((letter, i) => line(`${letter}) ${texts[i]}`, 49.7, y + i * 12.2));
const footer = () => [...line("Execução: Fundatec", 49.7, 806.8), ...line("EXAME POSCOMP 2024", 250, 817.9)];

test("the POSCOMP format follows the blueprints confirmed for each year", () => {
  const recent = format(2024);
  assert.equal(recent.expectedOptionLetters, "ABCDE");
  assert.equal(recent.lastObjective, 70);
  assert.deepEqual(recent.expectedDiscursive, []);
  assert.deepEqual([1, 20, 21, 50, 51, 70, 71].map((number) => recent.blockFor({ number })), [
    "Matemática", "Matemática", "Fundamentos da Computação", "Fundamentos da Computação",
    "Tecnologia de Computação", "Tecnologia de Computação", null,
  ]);
  assert.equal(format(2026).expectedOptionLetters, "ABCD");
  assert.equal(format(2026, { optionCount: 4 }).lastObjective, 70);
  // Edições históricas 2015–2019: 5 alternativas e 3º bloco impresso como "Tecnologia da Computação".
  for (const year of [2015, 2016, 2017, 2018, 2019]) {
    const historic = format(year);
    assert.equal(historic.expectedOptionLetters, "ABCDE");
    assert.equal(historic.lastObjective, 70);
    assert.equal(historic.blockFor({ number: 51 }), "Tecnologia da Computação");
    // Só o caderno da UFG (2015) é de coluna única.
    assert.equal(historic.singleColumn, year === 2015);
  }
  assert.equal(recent.singleColumn, false);
  // 2010–2014, diagramados pela SBC: coluna única e bloco 2 impresso com "de".
  for (const year of [2010, 2011, 2012, 2013, 2014]) {
    const sbc = format(year);
    assert.equal(sbc.singleColumn, true);
    assert.equal(sbc.blockFor({ number: 21 }), "Fundamentos de Computação");
    assert.equal(sbc.optionMarker, lowerParenMarker);
  }
  // Sem faixa conferida não há formato: nada de herdar o de outra edição.
  assert.throws(() => format(2008), /2008 ainda não conferido/);
  assert.throws(() => format(2026, { optionCount: 5 }), /5 alternativas e o formato da edição, 4/);
  assert.throws(() => poscompFormat({ id: "test-only", year: 2024 }, { documents: [] }), /faixas de formato/);
});

test("option markers are the letter followed by a parenthesis, or between parentheses (UFG)", () => {
  const marker = (text: string) => letterParenMarker({ text, xMin: 0, yMin: 0, xMax: 10, yMax: 12 });
  assert.deepEqual(["A)", "E)", "F)", "A", "a)", "A)B", "(A)", "(E)", "(F)", "(A"].map(marker),
    ["A", "E", null, null, null, null, "A", "E", null, null]);
});

test("answer keys read the grid, the vertical table, annulled items and the definitive label", () => {
  // Grade de 2024 e 2026: a cópia da Autoavaliação precisa repetir a de Mestrado/Doutorado.
  const grid = ["Gabarito Deﬁnitivo", "1 - Mestrado/Doutorado", "01 - D   02 - *   03 - A",
    "2 - Autoavaliação", "01 - D   02 - *   03 - A"].join("\n");
  const read = parsePoscompAnswerKey(grid);
  assert.deepEqual([...read.answers], [["Q1", "D"], ["Q2", "ANULADA"], ["Q3", "A"]]);
  assert.equal(read.definitive, true);
  assert.throws(() => parsePoscompAnswerKey(grid.replace(/03 - A$/, "03 - B")), /Autoavaliação difere/);
  assert.throws(() => parsePoscompAnswerKey(grid.replace(/   03 - A$/, "")), /Autoavaliação difere/);
  // Tabela vertical de 2022 e 2023, com o componente ao lado.
  const table = parsePoscompAnswerKey(["Gabaritos Definitivos", "Questão Respostas Componente",
    "1 A Matemática", "17 * Matemática", "21 E Fundamentos da Computação",
    "10/9/23, 4:25 PM .: Fundatec Concursos :.", "https://example.test/gabaritos 1/2"].join("\r\n"));
  assert.deepEqual([...table.answers], [["Q1", "A"], ["Q17", "ANULADA"], ["Q21", "E"]]);
  assert.equal(table.definitive, true);
  // Pares horizontais de 2018: linha de números seguida da linha de letras.
  const pairs2018 = parsePoscompAnswerKey([
    "GABARITOS DEFINITIVOS",
    "1 2 3 4 5",
    "D A * E B",
    "61 62 63 64",
    "A D * A",
  ].join("\n"));
  assert.deepEqual([...pairs2018.answers], [
    ["Q1", "D"], ["Q2", "A"], ["Q3", "ANULADA"], ["Q4", "E"], ["Q5", "B"],
    ["Q61", "A"], ["Q62", "D"], ["Q63", "ANULADA"], ["Q64", "A"],
  ]);
  assert.equal(pairs2018.definitive, true);
  assert.throws(() => parsePoscompAnswerKey("1 2\nA B\n1 2\nC B"), /contraditório para Q1/);
  // A UFG (2015) chama o definitivo de "Gabarito Final".
  assert.equal(parsePoscompAnswerKey("Gabarito Final do POSCOMP 2015\n1 D").definitive, true);
  // Preliminar, gabarito só em imagem (sem texto) e resposta contraditória.
  assert.equal(parsePoscompAnswerKey("Gabarito Preliminar\n01 - A").definitive, false);
  assert.deepEqual(parsePoscompAnswerKey(""), { answers: new Map(), definitive: false });
  assert.throws(() => parsePoscompAnswerKey("01 - A   01 - B"), /contraditório para Q1/);
});

test("page header, footer and block titles leave by word, not the same text inside questions", () => {
  const sheet = a4([
    ...line("905_POSCOMP_NS_DM 6/9/202413:07:48", 49.7, 38.4, 9.6),
    ...line("QUESTÃO 01 – Quantos anagramas tem POSCOMP?", 49.7, 48),
    ...options("ABCDE", 70),
    ...line("FUNDAMENTOS DA COMPUTAÇÃO", 220, 160),
    ...line("QUESTÃO 21 – O EXAME POSCOMP 2024 cita Fundamentos da Computação.", 49.7, 190),
    ...options("ABCDE", 212),
    ...footer(),
  ]);
  markPageNoise([sheet], ["MATEMÁTICA", "FUNDAMENTOS DA COMPUTAÇÃO", "TECNOLOGIA DE COMPUTAÇÃO"]);
  const noisy = sheet.words.filter((w) => w.noise).map((w) => w.text).join(" ");
  assert.equal(noisy, "905_POSCOMP_NS_DM 6/9/202413:07:48 FUNDAMENTOS DA COMPUTAÇÃO Execução: Fundatec EXAME POSCOMP 2024");
  // O mesmo texto no meio da página continua sendo conteúdo.
  assert.ok(sheet.words.some((w) => w.text === "anagramas" && !w.noise));
  assert.equal(sheet.words.filter((w) => w.text === "POSCOMP" && !w.noise).length, 1);
});

test("POSCOMP questions start under the header, keep options near the footer and lose the header dash", () => {
  const recent = format(2024);
  const sheet = a4([
    ...line("905_POSCOMP_NS_DM 6/9/202413:07:48", 49.7, 38.4, 9.6),
    ...line("QUESTÃO 01 – Calcule a soma.", 49.7, 48),
    ...options("ABCDE", 70, ["10 e 20", "20 e 30", "30 e 40", "40 e 50", "50 e 60"]),
    ...line("QUESTÃO 02 – Assinale a alternativa correta.", 49.7, 720),
    // Alternativa "E) 20" a 15 pt do rodapé: não é número de página (2023, Q5).
    ...options("ABCDE", 743.4, ["1024", "10", "100", "512", "20"]),
    ...footer(),
  ]);
  recent.markNoise([sheet]);
  assert.equal(pageBands(sheet).bottom, 841.5);
  const questions = segmentQuestions([sheet], recent);
  assert.deepEqual(questions.map((q) => q.key), ["Q1", "Q2"]);
  const items = classify(questions, { answers: new Map([["Q1", "B"], ["Q2", "A"]]), definitive: true,
    graphicsByPage: new Map(), symbolPages: new Set(), keyAvailable: true, ...recent });
  assert.deepEqual(items.map((i) => [i.key, i.block, i.prompt, i.options.map((o) => `${o.letter} ${o.text}`).join(" | ")]), [
    ["Q1", "Matemática", "Calcule a soma.", "A 10 e 20 | B 20 e 30 | C 30 e 40 | D 40 e 50 | E 50 e 60"],
    ["Q2", "Matemática", "Assinale a alternativa correta.", "A 1024 | B 10 | C 100 | D 512 | E 20"],
  ]);
  assert.deepEqual(items.map((i) => i.status), ["rascunho", "rascunho"]);
  // O recorte começa no cabeçalho da questão e termina antes do rodapé.
  const [q1] = cropBoxes(questions[0], [sheet]), [q2] = cropBoxes(questions[1], [sheet]);
  assert.ok(q1.y0 >= 48 && q1.y0 < 48.5, JSON.stringify(q1));
  assert.ok(q2.y1 <= 806.8 && q2.y1 > 804, JSON.stringify(q2));
});

test("historical 2017–2019 headers/footers, lowercase question references and variant keys work accurately", () => {
  // Cabeçalhos EXAME_ / EXAME e rodapé numerado ("Execução: Fundatec   3") de 2017–2019.
  const historicSheet = a4([
    ...line("421_EXAME POSCOMP_NS_22/8/201711:56:14", 42.5, 35.5, 9.6),
    ...line("518_EXAME_POSCOMP_NS_15/8/201910:15:04", 42.5, 50.0, 9.6),
    ...line("TECNOLOGIA DA COMPUTAÇÃO", 220, 120),
    ...line("QUESTÃO 22 – A complexidade de tempo da questão 21 é:", 42.5, 220),
    ...options("ABCDE", 242),
    ...line("Execução: Fundatec   3", 42.5, 786.9),
    ...line("EXAME POSCOMP 2017", 250, 797.9),
  ]);
  markPageNoise([historicSheet], ["MATEMÁTICA", "FUNDAMENTOS DA COMPUTAÇÃO", "TECNOLOGIA DA COMPUTAÇÃO"]);
  const nonNoise = historicSheet.words.filter((w) => !w.noise).map((w) => w.text);
  assert.equal(nonNoise.includes("EXAME"), false);
  assert.equal(nonNoise.includes("Fundatec"), false);
  assert.equal(nonNoise.includes("TECNOLOGIA"), false);
  // "questão 21" em minúsculas no meio da Q22 (xMin >= 43% da página) não vira segunda coluna nem gera Q21 falsa.
  const segmented = segmentQuestions([historicSheet], format(2017));
  assert.deepEqual(segmented.map((q) => q.key), ["Q22"]);
  // Gabarito de variante (POSCOMP 2017 TIPO_1 vs TIPO_2) casa só com a mesma variante.
  const docs = catalog.documents;
  const tipo1 = docs.find((d: { id: string }) => d.id === "poscomp-2017-tipo1-exam");
  const tipo2 = docs.find((d: { id: string }) => d.id === "poscomp-2017-tipo2-exam");
  assert.equal(selectAnswerKey(docs, tipo1)?.id, "poscomp-2017-tipo1-answer-key");
  assert.equal(selectAnswerKey(docs, tipo2), null);
});

test("the 2016 header, dashed footer and plural block title leave as noise", () => {
  const sheet = a4([
    ...line("394_POSCOMP_V6_26/8/201615:48:11", 42.5, 35.5, 9.6),
    ...line("QUESTÃO 50 – Quanto espaço ocupa o arquivo?", 42.5, 60),
    ...options("ABCDE", 82),
    ...line("TECNOLOGIAS DE COMPUTAÇÃO", 220, 160),
    ...line("QUESTÃO 51 – Quais estão corretos?", 42.5, 180),
    ...options("ABCDE", 202),
    ...line("Execução: Fundatec   5", 42.5, 786.9),
    ...line("EXAME POSCOMP – 2016", 250, 797.9),
  ]);
  format(2016).markNoise([sheet]);
  const kept = sheet.words.filter((w) => !w.noise).map((w) => w.text).join(" ");
  assert.doesNotMatch(kept, /394_POSCOMP|TECNOLOGIAS|EXAME|Fundatec/);
  assert.deepEqual(segmentQuestions([sheet], format(2016)).map((q) => q.key), ["Q50", "Q51"]);
});

test("the 2015 UFG booklet: rule around the label, (A) markers, page footer and a single column", () => {
  const ufg = format(2015);
  const rule = (x: number, y: number) => ({ text: "▬▬▬▬▬▬▬▬", xMin: x, yMin: y, xMax: x + 400, yMax: y + 12.2 });
  const sheet = a4([
    ...line("UFG/CS EXAME NACIONAL PARA INGRESSO NA PÓS-GRADUAÇÃO EM COMPUTAÇÃO 2015", 33, 30, 9.6),
    { text: "▬", xMin: 33, yMin: 60, xMax: 40, yMax: 72.2 }, ...line("QUESTÃO 32", 44, 60), rule(120, 60),
    ...line("Seja G um grafo e a matriz:", 33, 76),
    // Matriz à direita do meio e texto curto à esquerda: nenhuma palavra cruza o
    // meio da página (Q32 real), que mesmo assim não tem duas colunas.
    ...line("1 0 1", 310, 100), ...line("0 0 1", 310, 112.2),
    ...[..."ABCDE"].flatMap((letter, i) => line(`(${letter}) grafo ${i + 1}`, 33, 140 + i * 12.2)),
    // Rótulo colado ao fio ("▬QUESTÃO 33").
    ...line("▬QUESTÃO 33", 33, 220), rule(120, 220),
    ...line("O algoritmo de busca em", 33, 236),
    ...[..."ABCDE"].flatMap((letter, i) => line(`(${letter}) opção ${i + 1}`, 33, 252 + i * 12.2)),
    ...line("14/26", 280, 800, 9.6),
  ]);
  ufg.markNoise([sheet]);
  const kept = sheet.words.filter((w) => !w.noise).map((w) => w.text).join(" ");
  assert.doesNotMatch(kept, /▬|UFG\/CS|14\/26/);
  const questions = segmentQuestions([sheet], ufg);
  assert.deepEqual(questions.map((q) => q.key), ["Q32", "Q33"]);
  assert.ok(questions[0].regions.every((r: { x0: number; x1: number }) => r.x0 === 0 && r.x1 === sheet.width));
  const items = classify(questions, { answers: new Map([["Q32", "E"], ["Q33", "C"]]), definitive: true,
    graphicsByPage: new Map(), symbolPages: new Set(), keyAvailable: true, ...ufg });
  assert.deepEqual(items.map((item: { options: { letter: string }[] }) => item.options.map((o) => o.letter).join("")),
    ["ABCDE", "ABCDE"]);
});

test("a formula raised above the next header belongs to that question, not to the last option", () => {
  const recent = format(2024);
  const sheet = a4([
    ...line("QUESTÃO 07 – Calcule o limite.", 42.5, 171.8),
    ...options("ABCDE", 192, ["-∞", "-1", "0", "1", "∞"]),
    // Numerador da fração do cabeçalho seguinte (2024, Q8): sobe acima da linha.
    ...line("√4 − x²", 513.3, 266.9, 12.9),
    // A linha do cabeçalho atravessa o meio da página: a página tem uma coluna só.
    ...line("QUESTÃO 08 – Assinale a alternativa que apresenta o intervalo", 42.5, 276.5),
    { text: "g(x)", xMin: 450, yMin: 273.4, xMax: 480, yMax: 290.2 },
    ...line("3x − 1", 516.4, 285.8, 11.6),
    ...line("é contínua.", 42.5, 294.8),
    ...options("ABCDE", 314.2),
  ]);
  const questions = segmentQuestions([sheet], recent);
  const items = classify(questions, { answers: new Map([["Q7", "C"], ["Q8", "C"]]), definitive: true,
    graphicsByPage: new Map(), symbolPages: new Set(), keyAvailable: true, ...recent });
  const [q7, q8] = items;
  assert.equal(q7.options.at(-1)?.text, "∞");
  assert.match(q8.prompt, /^Assinale a alternativa que apresenta o intervalo g\(x\) √4 − x²\s3x − 1\sé contínua\.$/);
  // A região da Q8 começa no numerador; a da Q7 termina antes dele.
  assert.equal(questions[0].regions.at(-1).y1, 266.9);
  assert.equal(questions[1].regions[0].y0, 266.9);
});

test("the 2010–2014 SBC booklet: bare number in the margin, lowercase options, page footer", () => {
  const sbc = format(2013);
  const sheet = a4([
    ...line("MATEMÁTICA", 44, 59),
    ...line("1 Um serviço pode ser feito por dois programas.", 42.9, 82),
    ...line("Com relação à matriz [2 1 0], considere:", 56, 96),
    // Números soltos de matriz e de código, à direita da margem: não são rótulos.
    ...line("1 0 2", 421, 110), ...line("(1) n = |C|", 70, 122),
    ...[..."abcde"].flatMap((letter, i) => line(`${letter}) opção ${i + 1}`, 42.9, 140 + i * 12.2)),
    // Fora de sequência (3 depois de 1) não abre questão.
    ...line("3 linhas na tabela.", 42.9, 210),
    ...line("2 Considere o sistema linear.", 42.9, 230),
    ...[..."abcde"].flatMap((letter, i) => line(`${letter}) plano ${i + 1}`, 42.9, 246 + i * 12.2)),
    ...line("1 / 24", 290, 800, 9.6),
  ]);
  sbc.markNoise([sheet]);
  const kept = sheet.words.filter((w) => !w.noise).map((w) => w.text).join(" ");
  assert.doesNotMatch(kept, /MATEMÁTICA|1 \/ 24/);
  const questions = segmentQuestions([sheet], sbc);
  assert.deepEqual(questions.map((q) => q.key), ["Q1", "Q2"]);
  const items = classify(questions, { answers: new Map([["Q1", "D"], ["Q2", "E"]]), definitive: true,
    graphicsByPage: new Map(), symbolPages: new Set(), keyAvailable: true, ...sbc });
  assert.deepEqual(items.map((item: { options: { letter: string }[] }) => item.options.map((o) => o.letter).join("")),
    ["ABCDE", "ABCDE"]);
  // Rótulo: número sem zero à esquerda, na margem e seguinte ao anterior ("21)" em 2010).
  const label = (text: string, xMin = 38) => marginNumberHeader({ words: [{ text, xMin, yMin: 0, xMax: xMin + 10, yMax: 12 }] }, 20);
  assert.equal(label("21")?.number, 21);
  assert.equal(label("21)")?.number, 21);
  assert.equal(label("01"), null);
  assert.equal(label("22"), null);
  assert.equal(label("21", 70), null);
  assert.equal(lowerParenMarker({ text: "c)", xMin: 0, yMin: 0, xMax: 10, yMax: 12 }), "C");
  assert.equal(lowerParenMarker({ text: "C)", xMin: 0, yMin: 0, xMax: 10, yMax: 12 }), null);
  // Gabarito da SBC: tabela "1 D" e anulada com o asterisco matemático "∗".
  const key = parsePoscompAnswerKey("GABARITO OFICIAL DEFINITIVO\nQuestão Alternativa correta Assinalada\n 1 D\n 4 ∗\n42 C\n");
  assert.deepEqual([...key.answers], [["Q1", "D"], ["Q4", "ANULADA"], ["Q42", "C"]]);
  assert.equal(key.definitive, true);
});

test("SBC 2011: a raised numerator follows its margin label and the crop stops before the next label box", () => {
  const sbc = format(2011);
  const sheet = a4([
    ...line("1 Calcule a soma.", 42.9, 82),
    ...[..."abcde"].flatMap((letter, i) => line(`${letter}) opção ${i + 1}`, 56, 96 + i * 12.2)),
    // Numerador da fração na linha do rótulo seguinte (2011, Q2): sobe acima dela.
    ...line("x y", 465, 155.5, 10),
    // Só 4 pt entre a última alternativa (até 157) e o rótulo seguinte (161).
    ...line("2 Sejam a e b reais.", 42.9, 161),
    ...[..."abcde"].flatMap((letter, i) => line(`${letter}) reta ${i + 1}`, 56, 176 + i * 12.2)),
  ]);
  const questions = segmentQuestions([sheet], sbc);
  assert.deepEqual(questions.map((q) => q.key), ["Q1", "Q2"]);
  assert.ok(!questions[0].lines.some((l: { text: string }) => l.text.includes("x y")));
  assert.match(questions[1].lines[0].text, /^Sejam a e b reais\. x y$/);
  // A margem de 6 pt para 3 pt antes do texto do rótulo, onde começa a caixa preta do número.
  const crop = (q: unknown, padStopsAtNeighbours: boolean) =>
    cropBoxes(q, [sheet], new Map(), { padStopsAtNeighbours })[0];
  assert.equal(crop(questions[0], true).y1, 161 - 3);
  assert.equal(crop(questions[0], false).y1, 157 + 6);
  assert.deepEqual(sbc.cropLayout, { padStopsAtNeighbours: true });
  assert.equal(format(2024).cropLayout, undefined);
});

test("POSCOMP 2009: dotted labels, overprinted words, the annulled key entry and crops that span the text block", () => {
  const word = (text: string, xMin: number, xMax: number, yMin = 73.9): Word =>
    ({ text, xMin, yMin, xMax, yMax: yMin + 10.8 });
  // P. 17 do caderno: cada trecho repete por cima a última letra do anterior.
  const [page] = mergeOverprintedWords([a4([word("Ques", 85.1, 111.2), word("stão", 106.5, 127.2),
    word("38.", 130.2, 145.2), word("[F", 155.9, 167.3), word("FUN]", 160, 188.6),
    word("circuito", 158, 194.7, 434.6), word("c", 158, 163.4, 434.6),
    // Índices de fórmula sobrepostos que não repetem letras continuam separados.
    word("3", 300, 309, 200), word("4", 305, 312, 200)])]);
  assert.deepEqual(page.words.map((w: Word) => w.text), ["Questão", "38.", "[FUN]", "circuito", "3", "4"]);
  assert.equal(page.words[0].xMax, 127.2);
  const header = (text: string, previous: number) => dottedQuestionHeader({ words: line(text, 85, 74) }, previous);
  assert.deepEqual(header("Questão 38. [FUN]", 37), { kind: "Q", number: 38, size: 3, discursive: false });
  assert.equal(header("Questão 38. [FUN]", 36), null);
  assert.equal(header("Questão 38 [FUN]", 37), null);
  // Gabarito de 2009: anulada escrita por extenso e nenhum rótulo de definitivo (regra D10).
  const key = parsePoscompAnswerKey("POSCOMP 2009\nGabarito\nQuestão Resposta\n 23 C\n24   - anulada -\n25       D\n");
  assert.deepEqual([...key.answers], [["Q23", "C"], ["Q24", "ANULADA"], ["Q25", "D"]]);
  assert.equal(key.definitive, false);
  // Recorte de margem a margem: a fórmula sem texto extraível depois de "Calcule" não fica de fora.
  const y2009 = format(2009);
  assert.deepEqual(y2009.cropLayout, { spanTextBlock: true });
  const sheet = a4([...line("POSCOMP 2009", 85, 35), ...line("Questão 1. [MAT]", 85, 74),
    ...line("Calcule o valor de", 97, 92), ...options("ABCDE", 140).map((w) => ({ ...w, xMin: w.xMin + 48, xMax: w.xMax + 48 })),
    ...line("Questão 2. [MAT]", 85, 220), ...line("Uma linha de texto bem mais longa que vai até a margem direita.", 85, 238),
    ...options("ABCDE", 260), ...line("Página 2 de 36", 440, 790)]);
  y2009.markNoise([sheet]);
  assert.ok(sheet.words.filter((w: Word) => w.noise).map((w: Word) => w.text).join(" ") === "POSCOMP 2009 Página 2 de 36");
  const questions = segmentQuestions([sheet], y2009);
  assert.deepEqual(questions.map((q) => q.key), ["Q1", "Q2"]);
  const right = Math.max(...line("Uma linha de texto bem mais longa que vai até a margem direita.", 85, 238).map((w) => w.xMax));
  assert.equal(cropBoxes(questions[0], [sheet], new Map(), y2009.cropLayout)[0].x1, right + 6);
  assert.ok(cropBoxes(questions[0], [sheet], new Map())[0].x1 < right);
});
