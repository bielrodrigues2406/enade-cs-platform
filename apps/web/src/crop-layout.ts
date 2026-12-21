import { measurePage, type Box, type Word, type MeasuredPage, type Page, type PageMetrics, type PrintedLine } from "./crop-lines";

export type { Box };

/**
 * Recompõe um recorte oficial na largura da tela usando os próprios pixels da
 * prova. Parágrafos quebram linha; figura, tabela, fórmula alta e tudo o que
 * não parece linha de texto continuam inteiros. Nada é transcrito (ADR-022).
 */
export type Piece = Box & {
  /** Distância da linha de base até o pé da caixa. */
  descent: number;
  /** Espaço até a palavra seguinte. */
  gap: number;
};

export type Paragraph = {
  kind: "paragraph";
  /** Espaço impresso acima do bloco. */
  before: number;
  indent: number;
  /** Recuo das linhas seguintes ao marcador ("I.", "A)"). Zero quando não há marcador. */
  hanging: number;
  words: Piece[];
};
export type Figure = Box & { kind: "figure"; before: number };
export type CropLayout = { width: number; height: number; xHeight: number; blocks: (Paragraph | Figure)[] };

/** Espaço entre palavras, em alturas de minúscula. */
const WORD_SPACE = 0.72;
/** Palavra mais larga que isto, em alturas de linha, não cabe em 320 px: a linha fica inteira. */
const WIDEST_WORD = 14;

type Heading = { kind: "heading"; lines: PrintedLine[] };
type LineKind = "heading" | "text" | "loose" | "art";
type TextRun = { kind: "text"; lines: PrintedLine[]; left: number; body: number; hanging: boolean };
type Run = TextRun | { kind: "art"; lines: PrintedLine[] } | Heading;
type Margins = { left: number; right: number; width: number };

export function cropLayout(gray: Uint8Array, width: number, height: number): CropLayout | null {
  const measured = measurePage(gray, width, height);
  if (!measured) return null;
  const { page, metrics, lines } = measured;
  const margins = pageMargins(lines);
  const runs = groupLines(lines, classify(measured, margins), listItems(lines, margins, metrics), margins, metrics);
  const layout: CropLayout = {
    width, height, xHeight: metrics.xHeight,
    blocks: runs.filter(isBody).map((run, index, body) => toBlock(run, body[index - 1], margins, metrics)),
  };
  const pieces = layout.blocks.flatMap((block): Box[] => block.kind === "figure" ? [block] : block.words);
  // O número e o fio do título são a única tinta que pode sair: a página já mostra o número da questão.
  const headings = runs.filter(run => run.kind === "heading").flatMap(run => run.lines);
  return coversAllInk(page, [...pieces, ...headings]) ? layout : null;
}

function pageMargins(lines: PrintedLine[]): Margins {
  const left = Math.min(...lines.map(line => line.left));
  const right = Math.max(...lines.map(line => line.right));
  return { left, right, width: right - left };
}

function classify({ lines, metrics }: MeasuredPage, margins: Margins): LineKind[] {
  const { xHeight, lineHeight } = metrics;
  const lineShaped = (line: PrintedLine) => {
    const height = line.bottom - line.top;
    if (height < xHeight * 0.6 || line.widestInk >= lineHeight * 4.5) return false;
    return height <= lineHeight * 1.55 || carriesTallFormula(line, metrics);
  };
  const starts = lines.filter(lineShaped).flatMap(line =>
    line.words[1] && line.gaps[0] > xHeight * 0.5 ? [line.left, line.words[1].left] : [line.left]);
  /** Margem esquerda ou recuo que se repete no mesmo recorte. */
  const aligned = (x: number) => x - margins.left < xHeight * 1.5 || (x - margins.left < margins.width * 0.3
    && starts.filter(start => Math.abs(start - x) <= xHeight * 0.35).length >= 2);

  const kinds = lines.map((line, index): LineKind => {
    if (isHeading(line, margins, metrics)) return "heading";
    if (!lineShaped(line) || line.invaded || lines[index + 1]?.invaded) return "art";
    const reachesMargin = line.right > margins.right - lineHeight;
    const columns = Math.max(0, ...line.gaps.slice(1)) > lineHeight * 2.2 || (line.gaps[0] ?? 0) > lineHeight * 3;
    if (Math.max(...line.words.map(({ left, right }) => right - left)) > lineHeight * WIDEST_WORD) return "loose";
    if (columns) return continuesJustified(line, lines[index - 1], reachesMargin, metrics) ? "text" : "loose";
    return aligned(line.left) || (reachesMargin && line.words.length > 5) ? "text" : "loose";
  });
  return figureLabels(lines, kinds, margins, metrics);
}

/** Frase com fração, raiz ou matriz: a maioria das palavras tem altura comum e se apoia na mesma linha de base. */
function carriesTallFormula(line: PrintedLine, metrics: PageMetrics): boolean {
  if (line.bottom - line.top > metrics.lineHeight * 3.2) return false;
  const seated = line.words.filter(word => isSeated(word, line, metrics));
  return seated.length >= 4 && seated.length >= line.words.length * 0.7;
}

function isSeated({ top, bottom }: Box, { base }: PrintedLine, { xHeight, lineHeight }: PageMetrics): boolean {
  return bottom - top <= lineHeight * 1.2 && Math.abs(bottom - base) <= xHeight * 0.6;
}

/** "QUESTÃO 12" seguida do fio que atravessa a coluna. */
function isHeading(line: PrintedLine, margins: Margins, { xHeight, lineHeight }: PageMetrics): boolean {
  return line.top < lineHeight * 2.5 && line.left - margins.left < xHeight && line.words.length > 1 && line.words.length <= 4
    && line.widestInk > margins.width * 0.4 && line.bottom - line.top < lineHeight * 1.8;
}

/** Linha justificada com poucas palavras abre vãos largos, mas continua o parágrafo de cima. */
function continuesJustified(line: PrintedLine, previous: PrintedLine | undefined, reachesMargin: boolean, { xHeight, lineHeight }: PageMetrics) {
  if (!previous || !reachesMargin || Math.min(...line.gaps) < Math.max(...line.gaps) * 0.7) return false;
  return Math.abs(previous.left - line.left) <= xHeight * 0.5 && line.top - previous.bottom < lineHeight;
}

/** Um rótulo curto cercado por desenho pertence ao desenho. */
function figureLabels(lines: PrintedLine[], kinds: LineKind[], margins: Margins, { lineHeight }: PageMetrics): LineKind[] {
  const drawn = (kind?: LineKind) => kind === "art" || kind === "loose";
  return kinds.map((kind, index) => {
    const [above, line, below] = [lines[index - 1], lines[index], lines[index + 1]];
    if (kind !== "text" || !above || !below || !drawn(kinds[index - 1]) || !drawn(kinds[index + 1])) return kind;
    const close = line.top - above.bottom < lineHeight && below.top - line.bottom < lineHeight;
    return close && line.words.length < 6 && line.right < margins.right - lineHeight * 3 ? "loose" : kind;
  });
}

/**
 * Quatro ou mais linhas com o mesmo marcador na mesma posição formam uma lista: cada uma abre parágrafo.
 * Em texto corrido, palavras curtas também se repetem na margem, mas quase sempre depois de uma linha cheia.
 * Por isso, a linha que não abre parágrafo só é item depois de um que abriu ou emendada nele: a banca às
 * vezes cola o primeiro item no enunciado.
 */
function listItems(lines: PrintedLine[], margins: Margins, metrics: PageMetrics): Set<PrintedLine> {
  const { xHeight, leading } = metrics;
  const near = (a: number, b: number) => Math.abs(a - b) <= xHeight * 0.4;
  const marker = ({ words: [first] }: PrintedLine) => first.right - first.left;
  const above = (line: PrintedLine): PrintedLine | undefined => lines[lines.indexOf(line) - 1];
  const spaced = (line: PrintedLine) => line.base - (above(line)?.base ?? -Infinity) > leading * 1.15;
  const opens = (line: PrintedLine) => spaced(line) || !isFull(above(line)!, line, margins, metrics);
  const leadsTo = (line: PrintedLine, first: PrintedLine) =>
    !spaced(first) && !lines.slice(lines.indexOf(line) + 1, lines.indexOf(first)).some(opens);
  const candidates = lines.filter(line => line.words.length > 1 && marker(line) > xHeight && marker(line) < xHeight * 3.2);
  return new Set(candidates.filter(line => {
    const alike = candidates.filter(other =>
      near(other.left, line.left) && near(marker(other), marker(line)) && near(other.gaps[0], line.gaps[0]));
    const opened = alike.filter(opens);
    return alike.length >= 4 && opened.length > alike.length / 2
      && (opened[0].top <= line.top || leadsTo(line, opened[0]));
  }));
}

/** A primeira palavra da linha seguinte não caberia no fim desta. */
function isFull(line: PrintedLine, next: PrintedLine, margins: Margins, { xHeight, lineHeight }: PageMetrics): boolean {
  const [first] = next.words;
  return line.right + (first.right - first.left) + xHeight * 0.5 > margins.right - lineHeight * 0.3;
}

function groupLines(lines: PrintedLine[], kinds: LineKind[], items: Set<PrintedLine>, margins: Margins, metrics: PageMetrics): Run[] {
  const runs: Run[] = [];
  lines.forEach((line, index) => {
    const kind = kinds[index];
    const run = runs.at(-1);
    if (kind === "heading") { runs.push({ kind, lines: [line] }); return; }
    if (kind !== "text") {
      if (run?.kind === "art" && line.top - run.lines.at(-1)!.bottom < metrics.lineHeight * 4) run.lines.push(line);
      else runs.push({ kind: "art", lines: [line] });
      return;
    }
    if (run?.kind === "text" && !items.has(line) && continues(run, line, margins, metrics)) append(run, line, metrics);
    else runs.push(openParagraph(line, items.has(line)));
  });
  return runs;
}

/** O item de lista já nasce com recuo: na tela estreita ele quebra mesmo que coubesse numa linha impressa. */
function openParagraph(line: PrintedLine, item: boolean): TextRun {
  return { kind: "text", lines: [line], left: line.left, body: item ? line.words[1].left : line.left, hanging: item };
}

/** A linha continua o parágrafo se a anterior estava cheia, a distância é a de uma linha e o recuo combina. */
function continues(run: TextRun, line: PrintedLine, margins: Margins, metrics: PageMetrics): boolean {
  const { xHeight, lineHeight, leading } = metrics;
  const previous = run.lines.at(-1)!;
  const tall = Math.max(0, line.bottom - line.top - lineHeight) + Math.max(0, previous.bottom - previous.top - lineHeight);
  if (!isFull(previous, line, margins, metrics) || line.base - previous.base > leading * 1.25 + tall) return false;
  const near = (x: number) => Math.abs(line.left - x) <= xHeight * 0.5;
  if (run.lines.length > 1) return near(run.body);
  return near(run.left) || line.left < run.left || near(run.lines[0].words[1]?.left ?? run.left);
}

function append(run: TextRun, line: PrintedLine, { xHeight }: PageMetrics) {
  if (run.lines.length === 1) {
    run.body = line.left;
    run.hanging = line.left > run.left + xHeight * 0.5;
  }
  run.lines.push(line);
}

type BodyRun = Exclude<Run, Heading>;

function isBody(run: Run): run is BodyRun {
  return run.kind !== "heading";
}

function toBlock(run: BodyRun, previous: BodyRun | undefined, margins: Margins, metrics: PageMetrics): Paragraph | Figure {
  const before = previous ? run.lines[0].top - previous.lines.at(-1)!.bottom : 0;
  if (run.kind === "art") return { kind: "figure", before, ...bounds(run.lines) };
  return {
    kind: "paragraph", before,
    indent: run.left - margins.left,
    hanging: run.hanging ? run.body - run.left : 0,
    words: run.lines.flatMap((line, index) => lineWords(line, index === run.lines.length - 1, metrics)),
  };
}

function bounds(lines: PrintedLine[]): Box {
  const { left, top, right, bottom } = lines.reduce<Box>(union, lines[0]);
  return { left, top, right, bottom };
}

function lineWords(line: PrintedLine, last: boolean, metrics: PageMetrics): Piece[] {
  return keepFormulasWhole(line, metrics).map(({ hyphen, ...box }, index, words) => {
    const printed = words[index + 1] ? words[index + 1].left - box.right : undefined;
    // Texto justificado estica os espaços; só a última linha guarda o espaço que a banca escolheu.
    const gap = hyphen ? 0 : last && printed !== undefined ? printed : metrics.xHeight * WORD_SPACE;
    return { ...box, descent: box.bottom - line.base, gap };
  });
}

/**
 * Numa linha alta, partes que não se apoiam na linha de base (numerador, limite,
 * segunda equação de um sistema) ficam numa peça só: separá-las mudaria o sentido.
 */
function keepFormulasWhole(line: PrintedLine, metrics: PageMetrics): Word[] {
  if (line.bottom - line.top <= metrics.lineHeight * 1.55) return line.words;
  const pieces: Word[] = [];
  let floating = false;
  for (const word of line.words) {
    const previous = pieces.at(-1);
    const seated = isSeated(word, line, metrics);
    if (previous && floating && !seated) pieces[pieces.length - 1] = union(previous, word);
    else pieces.push(word);
    floating = !seated;
  }
  return pieces;
}

function union(a: Box, b: Box): Box {
  return {
    left: Math.min(a.left, b.left), top: Math.min(a.top, b.top),
    right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom),
  };
}

/** Última defesa: se alguma tinta ficou fora das peças, o recorte original é exibido. */
function coversAllInk(page: Page, boxes: Box[]): boolean {
  const covered = new Uint8Array(page.width * page.height);
  for (const { left, top, right, bottom } of boxes) {
    for (let y = top; y < bottom; y++) covered.fill(1, y * page.width + left, y * page.width + right);
  }
  for (let i = 0; i < covered.length; i++) if (!covered[i] && page.hasInk(i)) return false;
  return true;
}
