// Desenhos do recorte (ADR-024): a tinta que não é de nenhuma palavra do PDF e os rótulos que a acompanham.
import { boundsOf, erase, isInk, LIGHT, union } from "./page-map-ink.mjs";
import { linesOf } from "./page-map-lines.mjs";

/** Em alturas de linha: até onde o fim do recorte ainda pode ser o rodapé do caderno ou o topo da questão seguinte. */
const FOOTER_REACH = 2.5;
/** Folga em torno da caixa da palavra: acentos e bordas suavizadas passam um pouco dela. */
const WORD_MARGIN = 2;

/** Manchas de tinta fora das palavras, em caixas. */
function strayInk(ink, words) {
  const { width, height } = ink;
  const mask = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (isInk(ink, x, y, LIGHT)) mask[y * width + x] = 1;
  for (const { printed, ...box } of words) {
    const { left, top, right, bottom } = union(box, { left: printed.left, right: printed.right, top: box.top, bottom: box.bottom });
    for (let y = Math.max(0, Math.floor(top) - WORD_MARGIN); y < Math.min(height, Math.ceil(bottom) + WORD_MARGIN); y++)
      mask.fill(0, y * width + Math.max(0, Math.floor(left) - WORD_MARGIN), y * width + Math.min(width, Math.ceil(right) + WORD_MARGIN));
  }
  const spots = [];
  for (let start = 0; start < mask.length; start++) if (mask[start]) spots.push(floodFill(mask, width, start));
  return spots;
}

/** Consome a mancha que contém `start` e devolve a caixa dela. */
function floodFill(mask, width, start) {
  const box = { left: Infinity, top: Infinity, right: 0, bottom: 0 };
  const stack = [start];
  mask[start] = 0;
  while (stack.length) {
    const at = stack.pop(), x = at % width, y = (at - x) / width;
    box.left = Math.min(box.left, x); box.right = Math.max(box.right, x + 1);
    box.top = Math.min(box.top, y); box.bottom = Math.max(box.bottom, y + 1);
    for (const next of [x > 0 ? at - 1 : -1, x < width - 1 ? at + 1 : -1, at - width, at + width]) {
      if (next < 0 || !mask[next]) continue;
      mask[next] = 0;
      stack.push(next);
    }
  }
  return box;
}

const apart = (a, b) => ({
  x: Math.max(a.left, b.left) - Math.min(a.right, b.right),
  y: Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom),
});
const near = (a, b, reach) => { const { x, y } = apart(a, b); return x < reach && y < reach; };
const contains = (box, { left, right, top, bottom }) => {
  const x = (left + right) / 2, y = (top + bottom) / 2;
  return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
};

/** Une caixas próximas até não haver mais vizinhas. */
function merge(boxes, reach) {
  const merged = [];
  for (let box of boxes) {
    for (let index = merged.findIndex((other) => near(box, other, reach)); index >= 0;
      index = merged.findIndex((other) => near(box, other, reach))) box = union(box, merged.splice(index, 1)[0]);
    merged.push(box);
  }
  return merged;
}

/** Frase: várias palavras de letras, separadas por espaço. Valores de um eixo e rótulos não são. */
function isProse({ words }) {
  const spaced = words.slice(1).filter((word, index) => word.printed.left - words[index].printed.right > 1).length;
  const lettered = words.filter(({ text, cut }) => cut || /\p{L}{2,}/u.test(text)).length;
  return words.length >= 4 && spaced >= (words.length - 1) * 0.7 && lettered >= words.length * 0.4;
}

/**
 * Separa as palavras do texto das que pertencem a um desenho. Devolve os desenhos (gráfico, tabela com fio,
 * diagrama) já com os rótulos, e as migalhas (pingo, sublinhado) que voltam para as palavras. O fio que
 * atravessa a página sozinho é ornamento do caderno e não entra em nenhum dos dois.
 */
export function separateDrawings(ink, words, { size }) {
  const clusters = merge(strayInk(ink, words), size * 0.4).filter((box) => !isOrnament(box, ink, size));
  const crumbs = clusters.filter((box) => isCrumb(box, size));
  const margin = columnStart(words, size);
  let drawings = merge(clusters.filter((box) => !crumbs.includes(box)), size * 0.9);
  let text = words;
  for (let growing = true; growing;) {
    const labels = linesOf(text).flatMap((line) => labelsOf(line, drawings, margin, size));
    growing = labels.length > 0;
    text = text.filter((word) => !labels.some(({ word: label }) => sameWord(label, word)));
    drawings = merge(drawings.map((drawing) => boundsOf([drawing, ...labels.filter((label) => label.drawing === drawing).map(({ word }) => word)])), 1);
  }
  return { drawings, text, crumbs: crumbs.filter((crumb) => !drawings.some((box) => contains(box, crumb))) };
}

/** Tira o que o recorte pegou além da questão: o rodapé, a "Área livre" e a forma que a borda de baixo cortou. */
export function withoutFooter({ ink, words }, { size }) {
  const last = strayInk(ink, words).filter(({ top }) => top > ink.height - size * FOOTER_REACH);
  const rule = last.find((spot) => isOrnament(spot, ink, size) && words.some(({ bottom }) => bottom <= spot.top));
  const isAbove = ({ bottom }) => !rule || bottom <= rule.top;
  const cut = last.filter((spot) => spot.bottom === ink.height && !words.some((word) => near(spot, word, 0)));
  if (rule) cut.push({ left: 0, top: Math.min(rule.top, ...words.filter((word) => !isAbove(word)).map(({ top }) => top)), right: ink.width, bottom: ink.height });
  return { ink: erase(ink, cut), words: words.filter(isAbove) };
}

/** Fio longo e isolado: o que segue o número da questão, o do rodapé, o que divide as colunas. */
function isOrnament({ left, top, right, bottom }, { width, height }, size) {
  const [across, down] = [right - left, bottom - top];
  return (down <= size * 0.5 && across > width / 2) || (across <= size * 0.2 && down > height / 2);
}

/** Pingo, acento ou sublinhado. */
const isCrumb = ({ left, top, right, bottom }, size) => bottom - top < size * 0.6 && (right - left < size * 0.6 || bottom - top <= size * 0.2);

/** Margem esquerda do texto corrido: onde começa a maioria das linhas. */
function columnStart(words, size) {
  const starts = linesOf(words).map(({ left }) => left);
  const crowd = (x) => starts.filter((start) => Math.abs(start - x) < size * 0.2).length;
  return starts.reduce((best, start) => (crowd(start) > crowd(best) ? start : best), starts[0]);
}

/** O extrator pode ter unido duas partes numa palavra só; a original está contida nela. */
const sameWord = (joined, word) => contains(joined, word) && word.right <= joined.right && word.left >= joined.left;

/** Palavras da linha que estão dentro de um desenho, ou coladas nele sem formar frase nem começar na margem do texto. */
function labelsOf(line, drawings, margin, size) {
  const isText = isProse(line) || line.words[0].marker || Math.abs(line.left - margin) < size * 0.3;
  return line.words.flatMap((word) => {
    const drawing = drawings.find((box) => contains(box, word)) ?? (isText ? undefined : drawings.find((box) => near(box, word, size * 0.8)));
    return drawing ? [{ word, drawing }] : [];
  });
}

/** Pingos, acentos e sublinhados voltam para a palavra a que estão colados. Longe de qualquer palavra, é sujeira da página. */
export function returnCrumbs(words, crumbs, { size }) {
  for (const crumb of crumbs) {
    const distance = (word) => { const { x, y } = apart(word, crumb); return Math.hypot(Math.max(0, x), Math.max(0, y)); };
    const owner = words.reduce((best, word) => (distance(word) < distance(best) ? word : best), words[0]);
    if (owner && distance(owner) < size * 0.4) Object.assign(owner, boundsOf([owner, crumb]));
  }
}
