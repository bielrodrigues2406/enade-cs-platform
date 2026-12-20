import { createHash } from "node:crypto";
import { fail } from "./api-error.js";
import {
  closedRecord,
  parseCropList,
  SHA,
  type CropFragment,
  type JsonRecord,
  type PageGeometry,
} from "./assisted-publication-validation.js";

/**
 * Leitura estruturada da questão oficial (LEIT-1, ADR-021): contrato dos
 * blocos e regras puras do arquivo do extrator e da conferência. Sem banco nem
 * sistema de arquivos. Tudo é texto puro: a web desenha por interpolação,
 * nunca como HTML, e `<` ou `>` são texto (como em `#include <stdio.h>`).
 */

export type ReadingBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "list"; ordered: boolean; items: string[] }
  | { kind: "code"; text: string }
  | { kind: "table"; header: string[]; rows: string[][] }
  | { kind: "assertions"; items: { label: string; text: string }[] }
  | { kind: "figure"; image: number; alt: string };

export type ReadingOption = { letter: string; blocks: ReadingBlock[] };

/** Leitura de uma questão: `figure.image` é o índice em `figures`. */
export type ReadingItem = {
  key: string;
  number: number;
  blocks: ReadingBlock[];
  options: ReadingOption[];
  figures: CropFragment[];
};

export type ParsedReading = {
  document: string;
  examSha256: string;
  extractor: string;
  harness: string;
  items: Map<string, ReadingItem>;
};

export type ReadingVerdict =
  | { key: string; verdict: "APPROVED"; notes: string }
  | { key: string; verdict: "BLOCKED"; reason: string };

export type ParsedReadingReview = {
  document: string;
  examSha256: string;
  readingSha256: string;
  reviewer: string;
  harness: string;
  reviewedAt: string;
  items: ReadingVerdict[];
};

export type QuestionReadingView = {
  status: "NONE" | "CONFERRED";
  blocks: ReadingBlock[];
  options: ReadingOption[];
  figures: { url: string; width: number; height: number; page: number }[];
};

/** Figura da leitura: recorte justo do PDF, mais nítido que o de página (200 DPI). */
export const FIGURE_DPI = 300;

const AGENT = /^[a-z][a-z0-9-]{1,39}$/;
const KEY = /^Q([1-9][0-9]{0,3})$/;
const DOCUMENT = /^[a-z0-9-]{1,150}$/;
const LETTERS = "ABCDE";
const LIMIT = {
  blocks: 60,
  optionBlocks: 12,
  paragraph: 4000,
  code: 8000,
  items: 40,
  item: 2000,
  columns: 12,
  rows: 60,
  cell: 600,
  label: 12,
  alt: 1500,
  note: 2000,
  json: 60000,
} as const;

// Controle (menos a quebra de linha), formatação invisível, como o hífen
// condicional e as marcas de direção, separadores de linha Unicode, uso
// privado (glifo de fonte de símbolos, que aparece como caixa vazia) e
// substituto isolado.
const FORBIDDEN = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\p{Cf}\u2028\u2029\p{Co}\p{Cs}]/u;

/** Onde a quebra de linha vale: em nenhum lugar, dentro de parágrafo (poema, endereço) ou em código. */
type Lines = "none" | "paragraph" | "code";

function plainText(value: unknown, label: string, max: number, lines: Lines, empty = false): string {
  if (typeof value !== "string" || value.length > max)
    return fail(`${label}: informe um texto de até ${max} caracteres.`, 400);
  if (FORBIDDEN.test(value)) fail(`${label}: tabulação, \\r, caractere invisível ou de uso privado no texto.`, 400);
  if (value !== value.normalize("NFC")) fail(`${label}: use texto em NFC.`, 400);
  if (!value && !empty) fail(`${label}: texto vazio.`, 400);
  if (lines === "none" && value.includes("\n")) fail(`${label}: quebra de linha fora de parágrafo ou código.`, 400);
  if (lines === "paragraph" && value.includes("\n\n")) fail(`${label}: linha em branco separa blocos.`, 400);
  // Código pode começar indentado; nenhum texto termina ou tem linha terminada em espaço.
  const edges = lines === "code" ? /^\n|\s$|[ ]\n/ : /^\s|\s$|[ ]\n/;
  if (edges.test(value)) fail(`${label}: espaço ou linha sobrando.`, 400);
  return value;
}

function matching(value: unknown, pattern: RegExp, label: string): string {
  return typeof value === "string" && pattern.test(value) ? value : fail(`${label} inválido.`, 400);
}

function list(value: unknown, label: string, min: number, max: number): unknown[] {
  if (!Array.isArray(value) || value.length < min || value.length > max)
    fail(`${label}: informe de ${min} a ${max} itens.`, 400);
  return value as unknown[];
}

function parseTable(value: unknown, label: string): ReadingBlock {
  const block = closedRecord(value, ["kind", "header", "rows"], label);
  const cell = (text: unknown, where: string) => plainText(text, `${label}, ${where}`, LIMIT.cell, "none", true);
  const header = list(block.header, `${label}, cabeçalho`, 0, LIMIT.columns)
    .map((text, column) => cell(text, `cabeçalho ${column + 1}`));
  const rows = list(block.rows, `${label}, linhas`, 1, LIMIT.rows).map((row, line) =>
    list(row, `${label}, linha ${line + 1}`, 1, LIMIT.columns)
      .map((text, column) => cell(text, `linha ${line + 1}, coluna ${column + 1}`)));
  const width = header.length || rows[0].length;
  if (rows.some((row) => row.length !== width)) fail(`${label}: todas as linhas precisam ter ${width} colunas.`, 400);
  return { kind: "table", header, rows };
}

function parseAssertions(value: unknown, label: string): ReadingBlock {
  const block = closedRecord(value, ["kind", "items"], label);
  const labels = new Set<string>();
  const items = list(block.items, label, 1, LIMIT.items).map((raw, index) => {
    const item = closedRecord(raw, ["label", "text"], `${label}, afirmativa ${index + 1}`);
    const name = plainText(item.label, `${label}, rótulo ${index + 1}`, LIMIT.label, "none");
    if (labels.has(name)) fail(`${label}: rótulo ${name} repetido.`, 400);
    labels.add(name);
    return { label: name, text: plainText(item.text, `${label}, afirmativa ${name}`, LIMIT.item, "none") };
  });
  return { kind: "assertions", items };
}

function parseBlock(value: unknown, label: string, figures: number): ReadingBlock {
  switch ((value as JsonRecord | null)?.kind) {
    case "paragraph": {
      const block = closedRecord(value, ["kind", "text"], label);
      return { kind: "paragraph", text: plainText(block.text, label, LIMIT.paragraph, "paragraph") };
    }
    case "list": {
      const block = closedRecord(value, ["kind", "ordered", "items"], label);
      if (typeof block.ordered !== "boolean") fail(`${label}: informe se a lista é numerada.`, 400);
      const items = list(block.items, label, 1, LIMIT.items)
        .map((item, index) => plainText(item, `${label}, item ${index + 1}`, LIMIT.item, "none"));
      return { kind: "list", ordered: block.ordered as boolean, items };
    }
    case "code": {
      const block = closedRecord(value, ["kind", "text"], label);
      return { kind: "code", text: plainText(block.text, label, LIMIT.code, "code") };
    }
    case "table":
      return parseTable(value, label);
    case "assertions":
      return parseAssertions(value, label);
    case "figure": {
      const block = closedRecord(value, ["kind", "image", "alt"], label);
      const image = block.image;
      if (!Number.isInteger(image) || (image as number) < 0 || (image as number) >= figures)
        fail(`${label}: a figura precisa estar na lista de figuras da questão.`, 400);
      const alt = plainText(block.alt, `${label}, texto alternativo`, LIMIT.alt, "paragraph");
      return { kind: "figure", image: image as number, alt };
    }
    default:
      return fail(`${label}: tipo de bloco desconhecido.`, 400);
  }
}

function parseBlocks(value: unknown, label: string, figures: number, max: number): ReadingBlock[] {
  return list(value, label, 1, max).map((block, index) => parseBlock(block, `${label}, bloco ${index + 1}`, figures));
}

function parseOptions(value: unknown, key: string, figures: number): ReadingOption[] {
  return list(value, `${key}: alternativas`, 2, LETTERS.length).map((raw, index) => {
    const letter = LETTERS[index];
    const option = closedRecord(raw, ["letter", "blocks"], `${key}: alternativa ${letter}`);
    if (option.letter !== letter) fail(`${key}: as alternativas seguem a ordem A, B, C…`, 400);
    return { letter, blocks: parseBlocks(option.blocks, `${key} ${letter}`, figures, LIMIT.optionBlocks) };
  });
}

const figureIndexes = (blocks: readonly ReadingBlock[]) =>
  blocks.flatMap((block) => (block.kind === "figure" ? [block.image] : []));

function parseItem(raw: unknown, pages: readonly PageGeometry[], keys: Set<string>): ReadingItem {
  const input = closedRecord(raw, ["key", "blocks", "options", "figures"], "Questão da leitura");
  const key = matching(input.key, KEY, "Chave da questão da leitura");
  if (keys.has(key)) fail(`Questão ${key} repetida na leitura.`, 400);
  keys.add(key);
  const figures = parseCropList(input.figures, key, pages, {
    dpi: FIGURE_DPI,
    min: 0,
    fileName: (index) => `${key}-f${index + 1}.webp`,
  });
  const blocks = parseBlocks(input.blocks, `${key}: enunciado`, figures.length, LIMIT.blocks);
  const options = parseOptions(input.options, key, figures.length);
  const used = new Set([...figureIndexes(blocks), ...options.flatMap((option) => figureIndexes(option.blocks))]);
  if (used.size !== figures.length) fail(`${key}: toda figura recortada precisa aparecer num bloco.`, 400);
  if (JSON.stringify({ blocks, options }).length > LIMIT.json) fail(`${key}: leitura acima do tamanho máximo.`, 400);
  return { key, number: Number(KEY.exec(key)![1]), blocks, options, figures };
}

/** Arquivo do extrator (`data/question-readings/<prova>.json`). As caixas usam a geometria da prova. */
export function parseReading(value: unknown, pages: readonly PageGeometry[]): ParsedReading {
  const input = closedRecord(value, ["document", "examSha256", "extractor", "harness", "items"], "Leitura");
  const keys = new Set<string>();
  const items = list(input.items, "Questões da leitura", 1, 1000).map((raw) => parseItem(raw, pages, keys));
  return {
    document: matching(input.document, DOCUMENT, "Prova da leitura"),
    examSha256: matching(input.examSha256, SHA, "SHA-256 da prova"),
    extractor: matching(input.extractor, AGENT, "Agente extrator"),
    harness: matching(input.harness, AGENT, "Harness do extrator"),
    items: new Map(items.map((item) => [item.key, item])),
  };
}

function parseVerdict(raw: unknown, keys: Set<string>): ReadingVerdict {
  const item = closedRecord(raw, ["key", "verdict", "notes", "reason"], "Questão conferida");
  const key = matching(item.key, KEY, "Chave da questão conferida");
  if (keys.has(key)) fail(`Questão ${key} repetida na conferência.`, 400);
  keys.add(key);
  if (item.verdict === "BLOCKED")
    return { key, verdict: "BLOCKED", reason: plainText(item.reason, `Motivo do bloqueio de ${key}`, LIMIT.note, "paragraph") };
  if (item.verdict !== "APPROVED") fail(`Veredito inválido para ${key}.`, 400);
  const notes = item.notes === undefined ? "" : plainText(item.notes, `Notas de ${key}`, LIMIT.note, "paragraph", true);
  return { key, verdict: "APPROVED", notes };
}

/** Instante ISO 8601 com data, hora e Z ou deslocamento explícito. */
const INSTANT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,6})?(?:Z|[+-](\d{2}):(\d{2}))$/;

/**
 * Horário da conferência, que ordena as decisões de cada questão. Sem fuso, o
 * mesmo texto mudaria de instante com o fuso da conexão; a data precisa
 * existir no calendário.
 */
function parseInstant(value: unknown): string {
  const match = typeof value === "string" ? INSTANT.exec(value) : null;
  if (!match) return fail("Data da conferência da leitura inválida: use data, hora e Z ou deslocamento, como 2026-12-21T12:00:00Z.", 400);
  const [year, month, day, hour, minute, second] = match.slice(1, 7).map(Number);
  const [offsetHour, offsetMinute] = [match[7], match[8]].map((part) => Number(part ?? 0));
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day ||
    hour > 23 || minute > 59 || second > 59 || offsetHour > 23 || offsetMinute > 59
  )
    fail("Data da conferência da leitura inexistente no calendário.", 400);
  return match[0];
}

/** Arquivo do conferente (`data/question-reading-reviews/<prova>.json`). */
export function parseReadingReview(value: unknown): ParsedReadingReview {
  const input = closedRecord(
    value,
    ["document", "examSha256", "readingSha256", "reviewer", "harness", "reviewedAt", "items"],
    "Conferência da leitura",
  );
  const reviewedAt = parseInstant(input.reviewedAt);
  const keys = new Set<string>();
  return {
    document: matching(input.document, DOCUMENT, "Prova da conferência"),
    examSha256: matching(input.examSha256, SHA, "SHA-256 da prova"),
    readingSha256: matching(input.readingSha256, SHA, "SHA-256 da leitura"),
    reviewer: matching(input.reviewer, AGENT, "Agente conferente"),
    harness: matching(input.harness, AGENT, "Harness do conferente"),
    reviewedAt,
    items: list(input.items, "Questões conferidas", 1, 1000).map((raw) => parseVerdict(raw, keys)),
  };
}

/** Mesma prova e mesma leitura, conferida por outro agente em outro harness (ADR-010). */
export function assertIndependentReview(reading: ParsedReading, review: ParsedReadingReview, readingSha256: string): void {
  if (reading.document !== review.document || reading.examSha256 !== review.examSha256)
    fail("Leitura e conferência precisam ser da mesma prova.", 400);
  if (readingSha256 !== review.readingSha256)
    fail("A conferência foi feita sobre outra versão da leitura. Confira de novo.", 409);
  if (reading.extractor === review.reviewer) fail("Quem extraiu a leitura não pode conferi-la (ADR-010).", 400);
  if (reading.harness === review.harness) fail("O conferente precisa rodar em harness diferente do extrator.", 400);
}

/** Resumo do conteúdo publicado: republicar o mesmo conteúdo não muda nada. */
export function readingDigest(item: Pick<ReadingItem, "blocks" | "options" | "figures">): string {
  const figures = item.figures.map((figure) => [figure.sha256, figure.page, figure.box]);
  return createHash("sha256").update(JSON.stringify({ blocks: item.blocks, options: item.options, figures })).digest("hex");
}
