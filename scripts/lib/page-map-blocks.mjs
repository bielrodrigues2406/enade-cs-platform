// Segunda metade do mapa da página (ADR-024): linhas e desenhos viram blocos em ordem de leitura.
import { boundsOf, union } from "./page-map-lines.mjs";

/** Marcadores impressos que abrem um item. As letras A–E vêm da fonte própria delas, não do texto. */
const ITEM = /^(?:[IVX]{1,4}[.)]|\d{1,2}[.)]|[a-e][.)]|[•●▪◦]|\()$/;
const HEADING = /^quest[ãa]o$/i;

/** Blocos do recorte, de cima para baixo. */
export function blocksOf(lines, drawings, metrics) {
  const { rows, whole } = separateWholeRows(lines, metrics);
  const figures = [...drawings, ...whole].map((box) => ({ kind: "figure", ...pick(box) }));
  return joinSideBySide([...paragraphsOf(rows, columnOf(rows), metrics), ...figures], metrics);
}

const pick = ({ left, top, right, bottom }) => ({ left, top, right, bottom });
const columnOf = (lines) => ({ left: Math.min(...lines.map(({ left }) => left)), right: Math.max(...lines.map(({ right }) => right)) });

/**
 * O que só faz sentido na posição impressa fica inteiro: linhas que se sobrepõem (fração, matriz, sistema) e
 * linhas com um vão de coluna (tabela sem fio, legendas lado a lado).
 */
function separateWholeRows(lines, { size, xHeight }) {
  const groups = [];
  for (const line of lines) {
    const last = groups.at(-1);
    if (last && last.box.bottom - line.top > xHeight * 0.35) { last.lines.push(line); last.box = union(last.box, line); }
    else groups.push({ lines: [line], box: pick(line) });
  }
  const isWhole = ({ lines: members }) => members.length > 1 || hasColumns(members[0], size);
  return { rows: groups.filter((group) => !isWhole(group)).map(({ lines: [line] }) => line), whole: groups.filter(isWhole).map(({ box }) => box) };
}

const hasColumns = ({ words, monospaced }, size) => !monospaced
  && words.slice(1).some((word, index) => index > 0 && word.printed.left - words[index].printed.right > size * 2);

function paragraphsOf(lines, column, metrics) {
  const paragraphs = [];
  for (const line of lines) {
    const open = paragraphs.at(-1);
    if (open && continues(open, line, column, metrics)) open.lines.push(line);
    else paragraphs.push(startParagraph(line, metrics));
  }
  return paragraphs.map((paragraph) => textBlock(paragraph, column, metrics));
}

function startParagraph(line, { size }) {
  const [first, second] = line.words;
  const heading = HEADING.test(first.text) && line.words.length <= 3;
  const isItem = opensItem(line, size);
  // "( )" são duas marcas: o texto do item começa depois da segunda.
  const start = first.text === "(" && second?.text === ")" ? 2 : 1;
  const body = isItem ? line.words[start]?.left : undefined;
  return { lines: [line], heading, markers: body ? start : 0, body, option: first.marker ? first.text : undefined, code: line.monospaced, size };
}

/** "3. ed." numa referência em letra menor não é item. */
const opensItem = ({ words: [first], size }, bodySize) => first.marker || (ITEM.test(first.text) && size > bodySize * 0.92);

/** A linha continua o parágrafo se a anterior estava cheia, a letra é a mesma e nada nela abre item. */
function continues(paragraph, line, column, { size, xHeight }) {
  const previous = paragraph.lines.at(-1);
  const [first] = line.words;
  if (paragraph.heading || paragraph.code || line.monospaced || opensItem(line, size)) return false;
  if (Math.abs(line.size - previous.size) > size * 0.12 || line.base - previous.base > size * 1.7) return false;
  const start = paragraph.body ?? paragraph.lines[1]?.left ?? previous.left;
  const near = (a, b) => Math.abs(a - b) <= xHeight * 0.55;
  // A primeira linha pode ter recuo; a referência em letra menor é alinhada à direita.
  const flushRight = line.size < size * 0.92 && near(line.right, column.right) && near(previous.right, column.right);
  const aligned = near(line.left, start) || (paragraph.lines.length === 1 && line.left < previous.left) || flushRight;
  const roomLeft = column.right - previous.right;
  return aligned && roomLeft < first.right - first.left + size * 0.6;
}

function textBlock({ lines, heading, markers, body, option, code }, column, metrics) {
  const [first] = lines;
  const words = lines.flatMap((line, index) => piecesOf(line, index === lines.length - 1, metrics));
  return {
    kind: heading ? "heading" : "text", ...boundsOf(lines.map(pick)),
    ...(option && { option }), ...(code && { code }),
    indent: first.left - column.left,
    hanging: markers ? body - first.left : 0,
    words: joinMarker(words, markers),
  };
}

function joinMarker(words, count) {
  if (count < 2) return words;
  const marker = words.slice(0, count);
  return [{ ...marker[0], ...boundsOf(marker), space: marker.at(-1).space }, ...words.slice(count)];
}

/** Pedaços que não podem se separar: expoente, índice e palavras que a prova imprimiu coladas. */
function piecesOf(line, last, { size, xHeight }) {
  const pieces = [];
  line.words.forEach((word, index) => {
    const next = line.words[index + 1];
    const printed = next ? Math.max(0, next.left - word.right) : 0;
    const hyphen = !next && !last && /\p{L}-$/u.test(word.text);
    const piece = { ...pick(word), base: line.base, space: next ? printed : hyphen ? 0 : Math.round(xHeight * 0.72) };
    const previous = pieces.at(-1);
    if (previous && previous.glued) Object.assign(previous, union(previous, piece), { space: piece.space });
    else pieces.push(piece);
    pieces.at(-1).glued = !!next && !next.cut && (next.printed.left - word.printed.right < size * 0.08 || isShifted(next, line, size));
  });
  return pieces.map(({ glued, ...piece }) => piece);
}

const isShifted = ({ printed }, line, size) => printed.bottom - printed.top < line.size - size * 0.12;

/** O fio ao lado do número da questão faz parte do título. */
function joinedKind(...blocks) {
  return blocks.some(({ kind }) => kind === "heading") ? { kind: "heading" } : { kind: "figure" };
}

/** Blocos na mesma altura, ou figuras seguidas sem texto entre elas, formam uma figura só: a posição entre eles tem sentido. */
function joinSideBySide(blocks, { size }) {
  const joined = [];
  for (const block of blocks.sort((a, b) => a.top - b.top)) {
    const last = joined.at(-1);
    const overlap = last ? last.bottom - block.top : -Infinity;
    const beside = overlap > Math.min(block.bottom - block.top, last?.bottom - last?.top) * 0.3;
    const stacked = last?.kind === "figure" && block.kind === "figure" && overlap > -size * 2;
    const option = last?.option ?? block.option;
    if (beside || stacked) joined[joined.length - 1] = { ...joinedKind(last, block), ...union(last, block), ...(option && { option }) };
    else joined.push(block);
  }
  return joined;
}

/**
 * Marca o que pertence a cada alternativa: do marcador até o marcador seguinte. Só vale se as cinco letras
 * (ou as que a prova usa) aparecem uma vez, em ordem, uma abaixo da outra.
 */
export function tagOptions(pages, letters) {
  const blocks = pages.flat();
  const found = blocks.filter(({ option }) => option).map(({ option }) => option);
  if (found.join("") !== letters) return pages.map((page) => page.map(({ option, ...block }) => block));
  let current;
  return pages.map((page) => page.map((block) => {
    current = block.option ?? current;
    return current ? { ...block, option: current } : block;
  }));
}
