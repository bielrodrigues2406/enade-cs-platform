// Tinta do recorte e caixas do mapa da página (ADR-024), em pixels do recorte.

/** Mais escuro que isto é tinta de letra. */
const DARK = 200;
/** Um desenho pode ser bem mais claro que a letra: grade de fundo, cor de preenchimento. */
export const LIGHT = 235;
/** Fio que ocupa ao menos esta fração da altura do recorte divide as colunas do caderno. */
const DIVIDER = 0.85;

export const union = (a, b) => ({
  left: Math.min(a.left, b.left), top: Math.min(a.top, b.top),
  right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom),
});
export const move = (box, by) => ({ ...box, top: box.top + by, bottom: box.bottom + by });
export const boundsOf = ([first, ...others]) => others.reduce(union, union(first, first));
export const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
export const isInk = ({ width, pixels }, x, y, limit = DARK) => pixels[y * width + x] < limit;

/** Apaga o fio que divide as colunas do caderno. Ele encosta no do rodapé e, junto, cercaria a página como uma moldura. */
export function withoutDivider(ink) {
  const pixels = Uint8Array.from(ink.pixels);
  for (let x = 0; x < ink.width; x++) {
    if (longestRun(ink, x) < ink.height * DIVIDER) continue;
    for (let y = 0; y < ink.height; y++) pixels[y * ink.width + x] = 255;
  }
  return { ...ink, pixels };
}

function longestRun(ink, x) {
  let longest = 0;
  for (let y = 0, run = 0; y < ink.height; y++) {
    run = isInk(ink, x, y, LIGHT) ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  return longest;
}

/** A caixa encolhida até a tinta que tem dentro. */
export function shrinkToInk({ left, top, right, bottom }, ink) {
  const box = { left: Infinity, top: Infinity, right: -1, bottom: -1 };
  const [x0, y0] = [Math.max(0, Math.floor(left)), Math.max(0, Math.floor(top))];
  const [x1, y1] = [Math.min(ink.width, Math.ceil(right)), Math.min(ink.height, Math.ceil(bottom))];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (!isInk(ink, x, y)) continue;
    box.left = Math.min(box.left, x); box.right = Math.max(box.right, x + 1);
    box.top = Math.min(box.top, y); box.bottom = Math.max(box.bottom, y + 1);
  }
  return box.right < 0 ? null : box;
}

export function erase(ink, boxes) {
  const pixels = Uint8Array.from(ink.pixels);
  for (const { left, top, right, bottom } of boxes)
    for (let y = top; y < bottom; y++) pixels.fill(255, y * ink.width + left, y * ink.width + right);
  return { ...ink, pixels };
}
