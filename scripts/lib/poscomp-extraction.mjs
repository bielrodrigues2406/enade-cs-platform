// Regras do POSCOMP para a extração de questões (inventário POS-INV1,
// docs/POSCOMP-INVENTORY.md §5). Valem para os cadernos e gabaritos da Fundatec
// (2016 em diante), para o caderno da UFG de 2015, para os diagramados pela
// própria SBC (2010–2014) e para o caderno de 2009. A extração continua
// conservadora: o que não for reconhecido vai para revisão, e nada aqui
// publica ou grava no banco.

import { groupLines, lineText } from "./question-extraction.mjs";

const LIGATURES = { "ﬀ": "ff", "ﬁ": "fi", "ﬂ": "fl", "ﬃ": "ffi", "ﬄ": "ffl", "ﬅ": "st", "ﬆ": "st" };
const expandLigatures = (text) => text.replace(/[ﬀ-ﬆ]/g, (c) => LIGATURES[c]);

/**
 * Faixas de formato conferidas nos editais e cadernos: as do banco
 * (migration 037, testadas em `tests/exam-families.test.ts`) somadas às faixas
 * históricas habilitadas apenas para extração (`2009`, `2010–2014` e `2015–2019`).
 */
function confirmedBlueprints(catalog) {
  const blueprints = catalog.blueprintCorrectionsForMigration037?.confirmedBlueprints;
  if (!Array.isArray(blueprints)) throw new Error("Catálogo do POSCOMP sem as faixas de formato conferidas.");
  const historical = Array.isArray(catalog.historicalExtractionBlueprints)
    ? catalog.historicalExtractionBlueprints
    : [];
  return [...blueprints, ...historical];
}

/** Títulos de bloco impressos com grafia diferente do rótulo do formato (2016). */
const PRINTED_HEADING_VARIANTS = ["TECNOLOGIAS DE COMPUTAÇÃO"];

/** Caderno da UFG já conferido; as edições de 2016 em diante são da Fundatec. */
const UFG_YEAR = 2015;

/** Marcador de alternativa no início da linha: "A)" na Fundatec, "(A)" na UFG (2015). */
export const letterParenMarker = (word) => /^\(?([A-E])\)$/.exec(word.text)?.[1] ?? null;

/** Cadernos diagramados pela SBC (2010–2014): coluna única, número solto e "a)". */
const isSbcLayout = (year) => year >= 2010 && year <= 2014;

/** Alternativa em minúscula ("a)") dos cadernos da SBC, devolvida em maiúscula. */
export const lowerParenMarker = (word) => /^([a-e])\)$/.exec(word.text)?.[1].toUpperCase() ?? null;

/** O número da questão fica na margem, à esquerda das alternativas (x ≈ 38–48 pt; "a)" começa em 56 pt). */
const MARGIN_LABEL_MAX_X = 53;

/**
 * Rótulo dos cadernos da SBC: o número sozinho na margem ("1", numa caixa
 * preta, de 2011 a 2014; "21)" em 2010), sem conferir a sequência.
 */
export function marginNumberLabel(line) {
  const first = line.words[0];
  // Sem zero à esquerda: a grade "01 02 …" da folha de respostas, na capa, não é rótulo.
  const match = /^([1-9]\d?)\)?$/.exec(first?.text ?? "");
  if (!match || first.xMin > MARGIN_LABEL_MAX_X) return null;
  return { kind: "Q", number: Number(match[1]), size: 1, discursive: false };
}

/**
 * Cabeçalho de questão nos cadernos da SBC. Números soltos também aparecem em
 * tabelas, matrizes e código, então só vale o seguinte ao da questão anterior.
 */
export function marginNumberHeader(line, previousNumber) {
  const label = marginNumberLabel(line);
  return label?.number === (previousNumber ?? 0) + 1 ? label : null;
}

/** Caderno de 2009, feito no Word: rótulo "Questão 1. [MAT]" e alternativas "A)". */
const WORD_LAYOUT_YEAR = 2009;

/**
 * Rótulo "Questão 12. [FUN]" do caderno de 2009; a etiqueta do bloco faz parte
 * do rótulo e sai da transcrição. Como nos cadernos da SBC, só vale o número
 * seguinte ao da questão anterior, para que "Questão 3." citada num enunciado
 * não abra questão nova.
 */
export function dottedQuestionHeader(line, previousNumber) {
  const [word, number, tag] = line.words;
  if (!/^Quest[ãa]o$/.test(word?.text ?? "")) return null;
  const match = /^([1-9]\d?)\.$/.exec(number?.text ?? "");
  if (!match || Number(match[1]) !== (previousNumber ?? 0) + 1) return null;
  const size = /^\[(?:MAT|FUN|TEC)\]$/.test(tag?.text ?? "") ? 3 : 2;
  return { kind: "Q", number: Number(match[1]), size, discursive: false };
}

/**
 * Junta palavras impressas duas vezes com um pequeno deslocamento. A p. 17 do
 * caderno de 2009 sai do Distiller com cada trecho repetindo a última letra do
 * anterior por cima dela ("Ques" + "stão", "[F" + "FUN]"), e o rótulo das
 * questões 38 e 39 deixava de ser reconhecido. Só junta quando a segunda
 * palavra começa dentro da primeira, na mesma linha, e repete exatamente as
 * letras que ficaram embaixo dela; fórmulas com índices sobrepostos não mudam.
 * Muda o texto e a caixa das palavras de `pages` e devolve `pages`.
 */
export function mergeOverprintedWords(pages) {
  for (const page of pages) {
    const merged = [];
    for (const word of page.words) {
      const previous = merged.at(-1);
      const text = previous ? overprintedText(previous, word) : null;
      if (text === null) { merged.push(word); continue; }
      previous.text = text;
      previous.xMax = Math.max(previous.xMax, word.xMax);
    }
    page.words = merged;
  }
  return pages;
}

/** Texto das duas palavras juntas, ou null se a segunda não repete o fim da primeira. */
function overprintedText(first, second) {
  const sameLine = Math.abs(first.yMin - second.yMin) < 0.5 && Math.abs(first.yMax - second.yMax) < 0.5;
  if (!sameLine || second.xMin >= first.xMax - 1 || second.xMin < first.xMin - 0.5 || first.noise || second.noise)
    return null;
  const letterWidth = (first.xMax - first.xMin) / first.text.length;
  const covered = first.text.slice(Math.round((second.xMin - first.xMin) / letterWidth));
  if (!covered) return null;
  if (second.text.startsWith(covered)) return first.text + second.text.slice(covered.length);
  return covered.startsWith(second.text) ? first.text : null;
}

/** Formato de extração de uma edição do POSCOMP; ano sem faixa conferida é erro. */
export function poscompFormat(doc, catalog) {
  const blueprint = confirmedBlueprints(catalog).find((b) => doc.year >= b.yearFrom && doc.year <= b.yearTo);
  if (!blueprint)
    throw new Error(`${doc.id}: formato do POSCOMP ${doc.year} ainda não conferido; há faixas só a partir de 2009.`);
  if (doc.optionCount !== undefined && doc.optionCount !== blueprint.optionCount)
    throw new Error(`${doc.id}: o catálogo indica ${doc.optionCount} alternativas e o formato da edição, ${blueprint.optionCount}.`);
  const blocks = blueprint.blocks.map(({ label, first, last }) => ({ label, first, last }));
  return {
    // Os cadernos de 2009, da SBC (2010–2014) e da UFG (2015) são de coluna única; os da Fundatec, de duas.
    singleColumn: doc.year === WORD_LAYOUT_YEAR || doc.year === UFG_YEAR || isSbcLayout(doc.year),
    expectedDiscursive: [],
    expectedOptionLetters: "ABCDE".slice(0, blueprint.optionCount),
    lastObjective: blueprint.questionCount,
    optionMarker: isSbcLayout(doc.year) ? lowerParenMarker : letterParenMarker,
    // A SBC deixa poucos pontos entre uma questão e a seguinte: a margem do
    // recorte para antes do cabeçalho seguinte, e o numerador de uma fração na
    // linha do rótulo acompanha o rótulo.
    ...(isSbcLayout(doc.year) ? { questionHeader: marginNumberHeader, questionLabel: marginNumberLabel,
      cropLayout: { padStopsAtNeighbours: true } } : {}),
    // 2009: as fórmulas usam uma fonte sem texto extraível, então o recorte vai
    // de margem a margem do bloco de texto para não cortar o fim de uma equação.
    ...(doc.year === WORD_LAYOUT_YEAR ? { questionHeader: dottedQuestionHeader, repairWords: mergeOverprintedWords,
      cropLayout: { spanTextBlock: true } } : {}),
    blockFor: (question) => blocks.find((b) => question.number >= b.first && question.number <= b.last)?.label ?? null,
    // O caderno imprime o rótulo do bloco em caixa alta entre as questões ("MATEMÁTICA").
    markNoise: (pages) => markPageNoise(pages, [
      ...blocks.map((b) => b.label.toLocaleUpperCase("pt-BR")),
      ...PRINTED_HEADING_VARIANTS,
    ]),
    parseAnswerKey: parsePoscompAnswerKey,
  };
}

// Código do caderno no topo de cada página ("905_POSCOMP_NS_DM 6/9/2024…",
// "518_EXAME_POSCOMP_NS_…", "421_EXAME POSCOMP_NS_…", "394_POSCOMP_V6_…" em 2016)
// e as duas linhas do rodapé ("EXAME POSCOMP – 2016" leva travessão).
// UFG (2015): "UFG/CS EXAME NACIONAL … 2015" no topo e "3/26" no rodapé;
// SBC (2010–2014): só o rodapé "1 / 24". 2009: "POSCOMP 2009" no topo e
// "Página 2 de 36" no rodapé.
const PAGE_HEADER = /^(?:\d{3,4}_(?:EXAME[_ ])?POSCOMP_(?:NS|V\d)|UFG\/CS EXAME NACIONAL|POSCOMP \d{4}$)/;
const PAGE_FOOTER = /^(?:Execução: Fundatec(?:\s+\d+)?|EXAME POSCOMP (?:– )?\d{4}|\d{1,2} ?\/ ?\d{2}|Página \d{1,2} de \d{1,2})$/;
// Fio que a UFG desenha em volta do rótulo ("▬ QUESTÃO 01 ▬▬▬", às vezes
// "▬QUESTÃO 20"); o último traço do fio pode sair como caractere de substituição.
const RULE_GLYPHS = /▬[▬\uFFFD]*/g;
const hasRuleGlyph = (text) => text.includes("▬");
const EDGE_BAND = 0.16;

/**
 * Marca como ruído (`noise`) o cabeçalho, o rodapé e os títulos de bloco. O
 * cabeçalho encosta na primeira linha de conteúdo e o rodapé fica logo abaixo
 * da última, então saem por palavra e não por faixa. As palavras marcadas
 * saem da transcrição e dos recortes, e a faixa cinza atrás dos títulos deixa
 * de contar como figura. O fio da UFG sai do texto das palavras, para que
 * "▬QUESTÃO" seja lido como rótulo de questão.
 */
export function markPageNoise(pages, sectionHeadings) {
  const titles = new Set(sectionHeadings);
  for (const page of pages) {
    for (const word of page.words) {
      if (!hasRuleGlyph(word.text)) continue;
      const text = word.text.replace(RULE_GLYPHS, "");
      if (text) word.text = text;
      else word.noise = true;
    }
    for (const line of groupLines(page.words)) {
      const text = lineText(line.words).trim();
      const header = PAGE_HEADER.test(text) && line.yMax <= page.height * EDGE_BAND;
      const footer = PAGE_FOOTER.test(text) && line.yMin >= page.height * (1 - EDGE_BAND);
      if (header || footer || titles.has(text))
        for (const word of line.words) word.noise = true;
    }
  }
  return pages;
}

const GRID_ENTRY = /(?<!\d)(\d{1,2})\s+-\s+([A-E*])(?=\s|$)/g;
const TABLE_ROW = /^\s*(\d{1,2})\s+([A-E*])(?:\s+\S.*)?$/;
const PAIR_NUMBERS = /^\s*(\d{1,2}(?:\s+\d{1,2})+)\s*$/;
const PAIR_VALUES = /^\s*([A-E*](?:\s+[A-E*])+)\s*$/;
const SELF_ASSESSMENT = /^\s*\d\s*-\s*Autoavalia[çc][ãa]o\s*$/im;

function answersOf(section) {
  const answers = new Map();
  const add = (number, value) => {
    const key = `Q${Number(number)}`, answer = value === "*" ? "ANULADA" : value;
    if (answers.has(key) && answers.get(key) !== answer) throw new Error(`Gabarito contraditório para ${key}.`);
    answers.set(key, answer);
  };
  for (const [, number, value] of section.matchAll(GRID_ENTRY)) add(number, value);
  const lines = section.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const row = TABLE_ROW.exec(lines[i]);
    if (row) { add(row[1], row[2]); continue; }
    // Pares horizontais de 2018: linha de números "1 2 … 20" seguida da linha de letras "D A … A".
    const numLine = PAIR_NUMBERS.exec(lines[i]);
    if (!numLine) continue;
    let j = i + 1;
    while (j < lines.length && !lines[j].trim()) j++;
    const valLine = j < lines.length ? PAIR_VALUES.exec(lines[j]) : null;
    if (!valLine) continue;
    const nums = numLine[1].trim().split(/\s+/).map(Number);
    const vals = valLine[1].trim().split(/\s+/);
    if (nums.length === vals.length && nums.every((n) => n >= 1 && n <= 70)) {
      for (let k = 0; k < nums.length; k++) add(nums[k], vals[k]);
      i = j;
    }
  }
  return answers;
}

/**
 * Gabarito definitivo da Fundatec: grade "01 - D   02 - *" (2024, 2026) ou
 * tabela "1   B   Álgebra Linear" (2022, 2023); "*" é questão anulada. A grade
 * se repete para a Autoavaliação: vale a de Mestrado/Doutorado e a cópia tem
 * de ser idêntica. A UFG (2015) chama o definitivo de "Gabarito Final". Gabarito
 * só em imagem não tem texto e devolve mapa vazio.
 * Mesmo formato de retorno de parseAnswerKey.
 */
export function parsePoscompAnswerKey(text) {
  // A SBC marca a anulada com o asterisco matemático "∗" (2010–2014) ou com "- anulada -" (2009).
  const plain = expandLigatures(text).replace(/\u2217/g, "*").replace(/-\s*anulada\s*-/gi, "*");
  const [main, ...copies] = plain.split(SELF_ASSESSMENT);
  const answers = answersOf(main);
  for (const copy of copies) {
    const repeated = answersOf(copy);
    if (repeated.size !== answers.size || [...repeated].some(([key, answer]) => answers.get(key) !== answer))
      throw new Error("A grade da Autoavaliação difere da de Mestrado/Doutorado; conferir o gabarito.");
  }
  return { answers, definitive: /DEFINITIV|GABARITO FINAL/i.test(plain) };
}
