// Linhas do mapa da página (ADR-024): as palavras em linhas, com linha de base e tamanho da letra.
import { groupLines } from "./extraction-layout.mjs";
import { boundsOf, median } from "./page-map-ink.mjs";
import { widestSize } from "./page-map-words.mjs";

/** Índice e expoente: letra com menos desta fração do tamanho da linha. */
const SHIFTED = 0.88;
const DESCENDER = /[gjpqyçQ,;()[\]{}|_@$/\\]/;

/** Linhas de cima para baixo, com linha de base e tamanho da letra. */
export function linesOf(words) {
  const located = words.map((word) => ({ ...word, xMin: word.printed.left, xMax: word.printed.right, yMin: word.printed.top, yMax: word.printed.bottom }));
  const lines = groupLines(located).map(({ words: members }) => measureLine(members.map((word) => rejoin(word, located))));
  return returnShifted(lines);
}

/** Índice, expoente e, às vezes, a letra da alternativa chegam numa linha à parte, na altura da linha a que pertencem. */
function returnShifted(lines) {
  const owned = Map.groupBy(lines, (line) => lines.find((other) => isPartOf(line, other)));
  return (owned.get(undefined) ?? []).map((line) => joinParts(line, owned.get(line) ?? []));
}

function joinParts(line, parts) {
  if (!parts.length) return line;
  const words = [line, ...parts].flatMap((part) => part.words).sort((a, b) => a.left - b.left);
  return { ...line, ...boundsOf([line, ...parts]), words };
}

function isPartOf(part, line) {
  const middle = (part.top + part.bottom) / 2;
  if (part === line || middle < line.top - line.size * 0.2 || middle > line.bottom + line.size * 0.2) return false;
  const isLetter = part.words.length === 1 && part.words[0].marker && middle > line.core.top && middle < line.core.bottom;
  return isLetter || (part.size < line.size * SHIFTED && part.words.every((word) => isBeside(word, line)));
}

const isBeside = (word, line) => line.words.some((owner) => Math.abs(word.printed.left - owner.printed.right) < line.size * 0.2);

/** O extrator une ligaduras ("fi" + "rma") só no texto e na largura; a tinta das partes precisa acompanhar. */
function rejoin(word, parts) {
  if (word.xMax <= word.printed.right) return word;
  const joined = parts.filter(({ xMin, xMax, yMin }) => xMin >= word.xMin && xMax <= word.xMax && Math.abs(yMin - word.yMin) < 1);
  return { ...word, ...boundsOf(joined), printed: boundsOf(joined.map(({ printed }) => printed)) };
}

function measureLine(words) {
  const base = baseline(words);
  const size = widestSize(words);
  return {
    ...boundsOf(words), words, base, size,
    // Um índice fundo alcança a linha de baixo sem que as duas linhas se sobreponham.
    core: boundsOf(words.filter(({ printed }) => printed.bottom - printed.top >= size * SHIFTED)),
    monospaced: words.filter((word) => word.monospaced).length > words.length / 2,
  };
}

/** Pé das palavras que param na linha de base. Se o PDF não diz as letras, o pé mais comum entre os altos. */
function baseline(words) {
  const seated = words.filter(({ text, cut }) => !cut && !DESCENDER.test(text) && /[\p{L}\p{N}]/u.test(text));
  if (seated.length) return median(seated.map(({ bottom }) => bottom));
  const bottoms = words.map(({ bottom }) => bottom).sort((a, b) => a - b);
  if (words.length > 2) return bottoms[Math.floor(bottoms.length * 0.3)];
  // Uma ou duas palavras com descendente: use a proporção usual dela na caixa do PDF.
  return Math.round(median(words.map(({ printed }) => printed.bottom - (printed.bottom - printed.top) * 0.22)));
}
