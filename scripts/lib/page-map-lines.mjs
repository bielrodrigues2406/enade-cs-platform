// Primeira metade do mapa da página (ADR-024): palavras do PDF e tinta do recorte viram linhas.
// Tudo aqui está em pixels do recorte. Não há leitura nem correção de texto: as letras servem
// para medir (linha de base, altura da minúscula) e reconhecer marcadores.
import { groupLines } from "./extraction-layout.mjs";

/** Mais escuro que isto é tinta de letra. */
const DARK = 200;
/** Em alturas de linha: acima disto a palavra não cabe na tela de 320 px. */
const WIDEST_WORD = 7;
/** Branco mínimo entre duas palavras, em alturas de linha. */
const WORD_GAP = 0.19;
const MONOSPACED = /courier|consol|mono|lucida ?console/i;
/** Altura da minúscula em relação à da linha, quando nenhuma palavra permite medir. */
const USUAL_X_HEIGHT = 0.445;
const DESCENDER = /[gjpqyçQ,;()[\]{}|_@$/\\]/;
const MINUSCULE = /^[acemnorsuvwxz]+$/;

export const union = (a, b) => ({
  left: Math.min(a.left, b.left), top: Math.min(a.top, b.top),
  right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom),
});
export const boundsOf = ([first, ...others]) => others.reduce(union, union(first, first));
export const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
export const isInk = ({ width, pixels }, x, y, limit = DARK) => pixels[y * width + x] < limit;

/** Fontes por posição, do XML do `pdftohtml`: a caixa de palavras não informa a família. */
export function parseFonts(xml, pages) {
  const families = new Map([...xml.matchAll(/<fontspec id="(\d+)" size="[^"]*" family="([^"]*)"/g)].map(([, id, name]) => [id, name]));
  return [...xml.matchAll(/<page number="(\d+)"[^>]*height="(\d+)"[^>]*>([\s\S]*?)<\/page>/g)].map(([, number, height, body]) => {
    const scale = pages[number - 1].height / height;
    return [...body.matchAll(/<text top="(-?\d+)" left="(-?\d+)" width="(\d+)" height="(\d+)" font="(\d+)"/g)]
      .map(([, top, left, width, tall, font]) => ({
        x0: left * scale, y0: top * scale, x1: (+left + +width) * scale, y1: (+top + +tall) * scale,
        monospaced: MONOSPACED.test(families.get(font) ?? ""),
      }));
  });
}

/** Palavras do PDF que caem no recorte, ajustadas à tinta que cada uma tem de fato. */
export function wordsInCrop(page, fonts, fragment, ink, dpi) {
  const scale = dpi / 72;
  const origin = { x: Math.round(fragment.box.x0 * scale), y: Math.round(fragment.box.y0 * scale) };
  return page.words.flatMap((word) => {
    const x = (word.xMin + word.xMax) / 2, y = (word.yMin + word.yMax) / 2;
    const { x0, y0, x1, y1 } = fragment.box;
    if (x < x0 || x > x1 || y < y0 || y > y1) return [];
    const printed = {
      left: word.xMin * scale - origin.x, top: word.yMin * scale - origin.y,
      right: word.xMax * scale - origin.x, bottom: word.yMax * scale - origin.y,
    };
    const box = shrinkToInk(printed, ink);
    if (!box) return [];
    const monospaced = fonts.some((font) => font.monospaced && x >= font.x0 && x <= font.x1 && y >= font.y0 && y <= font.y1);
    const whole = { ...box, printed, text: word.text, marker: word.pdfOptionFontMarker === true, monospaced, cut: false };
    return printed.right - printed.left > (printed.bottom - printed.top) * WIDEST_WORD ? cutByInk(whole, ink) : [whole];
  });
}

/**
 * Um endereço longo não cabe no celular, e há PDF que entrega a linha inteira como uma palavra só, sem
 * espaços nem letras legíveis. Nos dois casos quem separa é o branco entre as letras.
 */
function cutByInk(word, ink) {
  const tall = word.printed.bottom - word.printed.top;
  const gaps = blankColumns(word, ink);
  const spaces = gaps.filter(({ from, to }) => to - from >= tall * WORD_GAP);
  const starts = [word.left, ...spaces.map(({ to }) => to)];
  const ends = [...spaces.map(({ from }) => from), word.right];
  return starts.flatMap((left, index) => cutLongPart(left, ends[index], gaps, tall * WIDEST_WORD))
    .map(({ left, right }) => {
      const box = shrinkToInk({ ...word.printed, left, right }, ink);
      return { ...word, ...box, printed: { ...word.printed, left, right }, text: "", cut: true };
    });
}

/** Sem espaço onde quebrar, corta entre duas letras. */
function cutLongPart(left, right, gaps, widest) {
  if (right - left <= widest) return [{ left, right }];
  const gap = gaps.findLast(({ from }) => from > left && from - left <= widest);
  return gap ? [{ left, right: gap.from }, ...cutLongPart(gap.to, right, gaps, widest)] : [{ left, right }];
}

function blankColumns({ left, top, right, bottom }, ink) {
  const gaps = [];
  for (let x = left, from = null; x < right; x++) {
    let blank = true;
    for (let y = top; blank && y < bottom; y++) blank = !isInk(ink, x, y);
    if (blank) from ??= x;
    else if (from !== null) { gaps.push({ from, to: x }); from = null; }
  }
  return gaps;
}

function shrinkToInk({ left, top, right, bottom }, ink) {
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

/** Tamanho da letra do texto corrido, a que ocupa mais largura na questão, e altura da minúscula nela. */
export function bodyMetrics(words) {
  const prose = words.filter(({ monospaced }) => !monospaced);
  const size = widestSize(prose.length ? prose : words);
  const plain = prose.filter(({ text, printed }) =>
    text.length > 1 && MINUSCULE.test(text) && Math.abs(printed.bottom - printed.top - size) < size * 0.08);
  const xHeight = plain.length ? median(plain.map(({ top, bottom }) => bottom - top)) : Math.round(size * USUAL_X_HEIGHT);
  return { xHeight, size };
}

/** Mediana ponderada pela largura: os números de um diagrama são muitos, mas ocupam pouco. */
function widestSize(words) {
  const sizes = words.map(({ left, right, printed }) => ({ size: printed.bottom - printed.top, width: right - left })).sort((a, b) => a.size - b.size);
  let half = sizes.reduce((sum, { width }) => sum + width, 0) / 2;
  return sizes.find(({ width }) => (half -= width) <= 0).size;
}

/** Linhas de cima para baixo, com linha de base e tamanho da letra. */
export function linesOf(words) {
  const located = words.map((word) => ({ ...word, xMin: word.printed.left, xMax: word.printed.right, yMin: word.printed.top, yMax: word.printed.bottom }));
  return groupLines(located).map(({ words: members }) => measureLine(members.map((word) => rejoin(word, located))));
}

/** O extrator une ligaduras ("fi" + "rma") só no texto e na largura; a tinta das partes precisa acompanhar. */
function rejoin(word, parts) {
  if (word.xMax <= word.printed.right) return word;
  const joined = parts.filter(({ xMin, xMax, yMin }) => xMin >= word.xMin && xMax <= word.xMax && Math.abs(yMin - word.yMin) < 1);
  return { ...word, ...boundsOf(joined), printed: boundsOf(joined.map(({ printed }) => printed)) };
}

function measureLine(words) {
  const base = baseline(words);
  return {
    ...boundsOf(words), words, base,
    size: median(words.map(({ printed }) => printed.bottom - printed.top)),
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
