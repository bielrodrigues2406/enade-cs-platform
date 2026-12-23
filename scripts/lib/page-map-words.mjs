// Palavras do mapa da página (ADR-024): as do PDF, ajustadas à tinta do recorte. Não há leitura nem
// correção de texto: as letras servem para medir e reconhecer marcadores.
import { isInk, median, shrinkToInk } from "./page-map-ink.mjs";

/** Em alturas de linha: acima disto a palavra não cabe na tela de 320 px. */
const WIDEST_WORD = 7;
/** Branco mínimo entre duas palavras, em alturas de linha. */
const WORD_GAP = 0.19;
const MONOSPACED = /courier|consol|mono|lucida ?console/i;
/** Altura da minúscula em relação à da linha, quando nenhuma palavra permite medir. */
const USUAL_X_HEIGHT = 0.445;
/** Há cadernos em que o espaço da fonte chega como caractere de controle, colado à palavra. */
const CONTROL = /\p{Cc}/gu;
const MINUSCULE = /^[acemnorsuvwxz]+$/;
/** Em pixels: menor que qualquer acento. */
const SLIVER = 2;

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
    const box = shrinkToWord(printed, ink);
    if (!box) return [];
    const monospaced = fonts.some((font) => font.monospaced && x >= font.x0 && x <= font.x1 && y >= font.y0 && y <= font.y1);
    const whole = { ...box, printed, text: word.text.replace(CONTROL, ""), marker: word.pdfOptionFontMarker === true, monospaced, cut: false };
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

/**
 * Há fonte mais alta que a entrelinha: a caixa dela corta o topo da linha de baixo e o sublinhado da de cima.
 * No topo só sai uma lasca, porque acima do branco pode estar um acento.
 */
function shrinkToWord(printed, ink) {
  const box = shrinkToInk(printed, ink);
  if (!box) return null;
  const isBlank = (y) => shrinkToInk({ ...box, top: y, bottom: y + 1 }, ink) === null;
  const middle = (printed.top + printed.bottom) / 2;
  let { top, bottom } = box;
  if (bottom >= Math.min(ink.height, Math.ceil(printed.bottom))) while (bottom > middle && !isBlank(bottom - 1)) bottom--;
  while (top < box.top + SLIVER && !isBlank(top)) top++;
  return shrinkToInk({ ...box, top: isBlank(top) ? top : box.top, bottom: bottom > middle ? bottom : box.bottom }, ink) ?? box;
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

/** Mediana ponderada pela largura: os números de um diagrama e as letras de uma fórmula são muitos, mas ocupam pouco. */
export function widestSize(words) {
  const sizes = words.map(({ left, right, printed }) => ({ size: printed.bottom - printed.top, width: right - left })).sort((a, b) => a.size - b.size);
  let half = sizes.reduce((sum, { width }) => sum + width, 0) / 2;
  return sizes.find(({ width }) => (half -= width) <= 0).size;
}
