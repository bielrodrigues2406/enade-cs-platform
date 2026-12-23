/**
 * Mede as linhas impressas de um recorte. Trabalha só com a luminância dos
 * pixels: não reconhece letras nem interpreta conteúdo (ADR-022).
 */

/** Trecho [início, fim) em pixels do recorte. */
export type Span = readonly [start: number, end: number];

export type Box = { left: number; top: number; right: number; bottom: number };

/** Caixa justa de uma palavra. `hyphen` marca o traço que parte a palavra no fim da linha. */
export type Word = Box & { hyphen?: boolean };

export type PrintedLine = {
  top: number;
  bottom: number;
  left: number;
  right: number;
  /** Linha de base: onde as letras sem descendente se apoiam. */
  base: number;
  /** Topo das minúsculas sem ascendente. */
  xTop: number;
  words: Word[];
  /** Espaço entre cada palavra e a seguinte. */
  gaps: number[];
  /** Maior trecho contínuo de tinta: identifica fios, réguas e desenhos. */
  widestInk: number;
  /** Um "_" da linha de cima invade esta: as duas só podem ser exibidas juntas. */
  invaded: boolean;
};

export type PageMetrics = {
  xHeight: number;
  lineHeight: number;
  /** Distância usual entre duas linhas de base do mesmo parágrafo. */
  leading: number;
};
export type MeasuredPage = { page: Page; metrics: PageMetrics; lines: PrintedLine[] };

type FontMetrics = Omit<PageMetrics, "leading">;
type Band = Omit<PrintedLine, "words" | "gaps" | "widestInk" | "invaded"> & { ink: Span[] };

const INK = 190;
const FAINT_INK = 230;
/** Faixa, em alturas de minúscula, onde pode estar o limite entre espaço de letra e espaço de palavra. */
const WORD_GAP_RANGE = [0.3, 0.6] as const;

export class Page {
  readonly rows: Uint32Array;

  constructor(readonly gray: Uint8Array, readonly width: number, readonly height: number) {
    this.rows = new Uint32Array(height);
    for (let y = 0, i = 0; y < height; y++) {
      for (let x = 0; x < width; x++, i++) if (gray[i] < INK) this.rows[y]++;
    }
  }

  hasInk(index: number) {
    return this.gray[index] < INK;
  }

  /** Trechos horizontais com tinta entre duas alturas. */
  inkBetween(top: number, bottom: number): Span[] {
    const columns = new Uint8Array(this.width);
    for (let y = top; y < bottom; y++) {
      for (let x = 0, i = y * this.width; x < this.width; x++, i++) if (this.gray[i] < INK) columns[x] = 1;
    }
    return spans(columns);
  }

  /** Menor distância vertical entre uma marca e a tinta nas mesmas colunas, até a altura `limit`. */
  distanceToInk({ ink, top, bottom }: Pick<Band, "ink" | "top" | "bottom">, limit: number): number {
    const down = limit > bottom;
    const from = down ? bottom : top - 1;
    for (let distance = 0; down ? from + distance < limit : from - distance >= limit; distance++) {
      const row = (down ? from + distance : from - distance) * this.width;
      if (ink.some(([start, end]) => this.inkInRow(row, start, end))) return distance;
    }
    return Infinity;
  }

  private inkInRow(row: number, start: number, end: number): boolean {
    for (let x = start; x < end; x++) if (this.hasInk(row + x)) return true;
    return false;
  }

  /** Primeira tinta de uma faixa de colunas, até a linha vazia seguinte. Nulo quando ela não termina antes de `limit` ou passa das colunas. */
  firstMark(left: number, right: number, top: number, limit: number): Box | null {
    const marked = (y: number) => this.inkInRow(y * this.width, left, right);
    while (top < limit && !marked(top)) top++;
    let bottom = top;
    while (bottom < limit && marked(bottom)) bottom++;
    if (top === limit || bottom === limit) return null;
    const ink = this.inkBetween(top, bottom).filter(([start, end]) => end > left && start < right);
    const mark = { left: ink[0][0], right: ink.at(-1)![1], top, bottom };
    return mark.left < left - 2 || mark.right > right + 2 ? null : mark;
  }

  /** Retângulo cheio, como um "_" ou um fio; o til e os acentos são inclinados ou ondulados. */
  isSolid({ left, top, right, bottom }: Box): boolean {
    let inked = 0;
    for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) if (this.hasInk(y * this.width + x)) inked++;
    return inked >= (right - left) * (bottom - top) * 0.85;
  }

  /** Ajusta topo e base da caixa à tinta que existe nela. */
  trim(left: number, right: number, top: number, bottom: number): Box {
    const empty = (y: number) => !this.inkInRow(y * this.width, left, right);
    while (top < bottom - 1 && empty(top)) top++;
    while (bottom > top + 1 && empty(bottom - 1)) bottom--;
    return { left, top, right, bottom };
  }
}

/** Devolve nulo quando o recorte não tem linhas de texto mensuráveis. */
export function measurePage(gray: Uint8Array, width: number, height: number): MeasuredPage | null {
  const page = new Page(withoutColumnRule(gray, width, height), width, height);
  const bands = spans(page.rows).map(([top, bottom]) => measureBand(page, top, bottom));
  const font = fontMetrics(bands);
  if (!font) return null;
  const joined = joinAccents(page, bands, font);
  const wordGap = usualWordGap(joined, font);
  const lines = joined.map((band, index): PrintedLine => ({
    ...splitWords(page, band, font, wordGap), invaded: index > 0 && isInvaded(page, joined[index - 1], band, font),
  }));
  return { page, lines, metrics: { ...font, leading: usualLeading(lines, font) } };
}

function spans(values: ArrayLike<number>): Span[] {
  const found: Span[] = [];
  for (let start = 0; start < values.length;) {
    if (!values[start]) { start++; continue; }
    let end = start;
    while (end < values.length && values[end]) end++;
    found.push([start, end]);
    start = end;
  }
  return found;
}

/** O fio que separa as colunas do caderno entra na borda de alguns recortes e uniria todas as linhas. */
function withoutColumnRule(gray: Uint8Array, width: number, height: number): Uint8Array {
  const edge = Math.max(12, width * 0.03);
  const rule: number[] = [];
  for (let x = 0; x < width; x++) {
    if (x > edge && x < width - edge) continue;
    let marked = 0;
    for (let y = 0; y < height; y++) if (gray[y * width + x] < FAINT_INK) marked++;
    if (marked > height * 0.7) rule.push(x);
  }
  if (!rule.length) return gray;
  const clean = Uint8Array.from(gray);
  for (const x of rule) {
    for (let column = Math.max(0, x - 1); column <= Math.min(width - 1, x + 1); column++) {
      for (let y = 0; y < height; y++) clean[y * width + column] = 255;
    }
  }
  return clean;
}

/** A tinta cresce de repente no topo das minúsculas e cai de repente na linha de base. */
function measureBand(page: Page, top: number, bottom: number): Band {
  const { rows } = page;
  const height = bottom - top;
  const rise = (y: number) => (rows[y + 1] ?? 0) - (y > top ? rows[y - 1] : 0);
  const drop = (y: number) => rows[y] - (rows[y + 2] ?? 0);
  const base = steepest(drop, Math.ceil(top + height * 0.45), bottom) + 1;
  const xTop = belowCapitals(rise, steepest(rise, top, Math.floor(top + height * 0.55) + 1), base);
  const ink = page.inkBetween(top, bottom);
  return { top, bottom, base, xTop, ink, left: ink[0][0], right: ink.at(-1)![1] };
}

function steepest(change: (y: number) => number, from: number, to: number): number {
  let best = from;
  for (let y = from + 1; y < to; y++) if (change(y) > change(best)) best = y;
  return best;
}

/** Com muitas maiúsculas e números, a maior subida é a do topo deles: as minúsculas começam um quarto abaixo. */
function belowCapitals(rise: (y: number) => number, top: number, base: number): number {
  const [from, to] = [0.18, 0.34].map(part => Math.round(top + (base - top) * part));
  const next = steepest(rise, from, to + 1);
  return rise(next) >= rise(top) * 0.4 ? next : top;
}

function fontMetrics(bands: Band[]): FontMetrics | null {
  const textual = bands.filter(({ ink, top, bottom }) => ink.length > 5 && bottom - top > 8 && bottom - top < 70);
  if (!textual.length) return null;
  const weighted = (measure: (band: Band) => number) => weightedMedian(textual.map(band => ({ value: measure(band), weight: band.ink.length })));
  const xHeight = weighted(band => band.base - band.xTop);
  const lineHeight = weighted(band => band.bottom - band.top);
  const plausible = xHeight >= 6 && lineHeight >= xHeight * 1.1 && lineHeight <= xHeight * 3.2;
  return plausible ? { xHeight, lineHeight } : null;
}

/** Linhas com mais letras pesam mais que títulos, alternativas curtas e rótulos. */
function weightedMedian(samples: { value: number; weight: number }[]): number {
  const ordered = [...samples].sort((a, b) => a.value - b.value);
  let half = ordered.reduce((sum, { weight }) => sum + weight, 0) / 2;
  return ordered.find(({ weight }) => (half -= weight) <= 0)!.value;
}

function usualLeading(lines: PrintedLine[], { lineHeight }: FontMetrics): number {
  const samples = lines.slice(1).flatMap((line, index) => {
    const distance = line.base - lines[index].base;
    const consecutive = line.words.length > 4 && lines[index].words.length > 4 && distance < lineHeight * 2.4;
    return consecutive ? [{ value: distance, weight: lines[index].words.length }] : [];
  });
  return samples.length ? weightedMedian(samples) : lineHeight * 1.6;
}

/** Til, acento, pingo, cedilha e partes de fração separadas por poucos pixels voltam para a linha a que pertencem. */
function joinAccents(page: Page, bands: Band[], font: FontMetrics): Band[] {
  const joined: Band[] = [];
  for (const [index, band] of bands.entries()) {
    const previous = joined.at(-1);
    const belongs = previous && (isUnderscore(previous, band, font)
      || (!marksNext(page, previous, band, bands[index + 1], font)
        && (isAccent(previous, band, font) || isFractionPart(previous, band, font))));
    if (!belongs) { joined.push(band); continue; }
    const letters = previous.ink.length >= band.ink.length ? previous : band;
    const ink = page.inkBetween(previous.top, band.bottom);
    joined[joined.length - 1] = {
      top: previous.top, bottom: band.bottom, base: letters.base, xTop: letters.xTop,
      ink, left: ink[0][0], right: ink.at(-1)![1],
    };
  }
  return joined;
}

/** Traço baixo encaixado num vão da linha de cima: o "_" de um identificador em código. */
function isUnderscore(above: Band, mark: Band, { xHeight }: FontMetrics): boolean {
  if (heightOf(mark) > xHeight * 0.3 || mark.top - above.bottom > xHeight * 0.6) return false;
  return mark.ink.every(span => fillsGap(above, span, xHeight));
}

function fillsGap(above: Band, [start, end]: Span, xHeight: number): boolean {
  return end - start > xHeight * 0.5
    && !above.ink.some(([left, right]) => left < end - 2 && right > start + 2)
    && above.ink.some(([, right]) => Math.abs(start - right) <= xHeight * 0.6)
    && above.ink.some(([left]) => Math.abs(left - end) <= xHeight * 0.6);
}

/** Com a entrelinha muito apertada, o "_" da linha de cima divide a mesma faixa com as letras desta. */
function isInvaded(page: Page, above: Band, band: Band, { xHeight }: FontMetrics): boolean {
  if (band.top - above.bottom > xHeight * 0.6) return false;
  return above.ink.slice(1).some(([right], index) => {
    const left = above.ink[index][1];
    if (right - left < xHeight || right - left > xHeight * 2) return false;
    const mark = page.firstMark(left, right, band.top, band.bottom);
    return !!mark && mark.top - band.top < xHeight * 0.6 && heightOf(mark) <= xHeight * 0.25
      && mark.right - mark.left > xHeight * 0.95 && page.isSolid(mark);
  });
}

/** Um pingo ou acento pertence à letra mais próxima na mesma coluna, mesmo com a entrelinha apertada. */
function marksNext(page: Page, previous: Band, mark: Band, next: Band | undefined, { xHeight }: FontMetrics): boolean {
  if (!next) return false;
  if (heightOf(mark) >= xHeight * 0.6) return next.top - mark.bottom < mark.top - previous.bottom && mark.ink.length < previous.ink.length;
  return page.distanceToInk(mark, next.bottom) < page.distanceToInk(mark, previous.top);
}

const heightOf = ({ top, bottom }: { top: number; bottom: number }) => bottom - top;

function isAccent(above: Band, below: Band, { xHeight, lineHeight }: FontMetrics): boolean {
  return below.top - above.bottom <= xHeight * 0.3 && below.bottom - above.top < lineHeight * 1.5
    && Math.min(heightOf(above), heightOf(below)) < xHeight * 0.6;
}

/** Numerador, denominador ou índice: pouca tinta, quase encostada na linha e longe da margem onde um texto começaria. */
function isFractionPart(above: Band, below: Band, { xHeight, lineHeight }: FontMetrics): boolean {
  const [part, line] = above.ink.length < below.ink.length ? [above, below] : [below, above];
  return below.top - above.bottom <= xHeight * 0.3
    && part.ink.length <= line.ink.length * 0.3 && line.ink.length >= 8
    && part.left - line.left > xHeight * 5 && part.right <= line.right + xHeight
    && heightOf(part) <= lineHeight * 1.3 && heightOf(line) <= lineHeight * 2.4;
}

/** Cada fonte tem seu espaçamento: o limite fica no vale entre os espaços de letra e os de palavra. */
function usualWordGap(bands: Band[], { xHeight }: FontMetrics): number {
  const spaces = bands.flatMap(({ ink }) => ink.slice(1).map(([start], index) => start - ink[index][1]));
  const [from, to] = WORD_GAP_RANGE.map(value => Math.round(value * xHeight));
  const crowd = (gap: number) => spaces.filter(space => Math.abs(space - gap) <= 1).length;
  let quietest = from;
  for (let gap = from + 1; gap <= to; gap++) if (crowd(gap) < crowd(quietest)) quietest = gap;
  return quietest;
}

function splitWords(page: Page, { ink, ...band }: Band, { xHeight }: FontMetrics, usualGap: number): Omit<PrintedLine, "invaded"> {
  // Referências e legendas em corpo menor têm espaços menores na mesma proporção.
  const wordGap = usualGap * Math.min(1, Math.max(0.6, (band.base - band.xTop) / xHeight));
  const parts: [number, number][] = [];
  for (const [start, end] of ink) {
    const last = parts.at(-1);
    if (last && start - last[1] < wordGap) last[1] = end;
    else parts.push([start, end]);
  }
  const words: Word[] = parts.map(([left, right]) => page.trim(left, right, band.top, band.bottom));
  if (parts.length > 1) words.at(-1)!.hyphen = endsWithHyphen(page, ink.at(-1)!, band, xHeight);
  return {
    ...band, words,
    gaps: words.slice(1).map(({ left }, index) => left - words[index].right),
    widestInk: Math.max(...ink.map(([start, end]) => end - start)),
  };
}

/** Traço curto e baixo, na meia altura das minúsculas. */
function endsWithHyphen(page: Page, [left, right]: Span, { top, bottom, base }: Omit<Band, "ink">, xHeight: number): boolean {
  const width = right - left;
  if (width < xHeight * 0.3 || width > xHeight * 0.9) return false;
  const dash = page.trim(left, right, top, bottom);
  return dash.bottom - dash.top < xHeight * 0.4 && dash.top > base - xHeight * 0.9 && dash.bottom < base - xHeight * 0.15;
}
