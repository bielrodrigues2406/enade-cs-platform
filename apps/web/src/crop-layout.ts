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
  /** Linha de código ou de esquema: o recuo impresso tem significado e não pode ser encurtado. */
  nested: boolean;
  words: Piece[];
};
export type Figure = Box & {
  kind: "figure"; before: number;
  /** Só para a linha inteira no meio de código, que acompanha o recuo das vizinhas. */
  indent: number;
};
export type CropLayout = { width: number; height: number; xHeight: number; blocks: (Paragraph | Figure)[] };

/** Espaço entre palavras, em alturas de minúscula. */
const WORD_SPACE = 0.72;
/** Palavra mais larga que isto, em alturas de linha, não cabe em 320 px: a linha fica inteira. */
const WIDEST_WORD = 14;
/** Razão mínima entre as minúsculas de duas linhas do mesmo parágrafo. */
const SAME_BODY = 0.86;
/** A mesma razão para a altura da linha inteira. */
const SAME_LINE = 0.88;
/** Linhas curtas seguidas, com recuos diferentes, a partir das quais o recuo é tratado como código. */
const NESTED_LINES = 3;
/** Linhas soltas que o recorte pode ter e ainda ser recomposto. */
const MAX_SCRAPS = 3;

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
  const body = runs.filter(isBody);
  // Muitas linhas que não se encaixam em parágrafo: a leitura não é segura, e o recorte aparece como foi impresso.
  if (body.filter(run => isScrap(run, metrics)).length > MAX_SCRAPS) return null;
  const nested = nestedRuns(body, margins, metrics);
  const layout: CropLayout = {
    width, height, xHeight: metrics.xHeight,
    blocks: body.map((run, index) => toBlock(run, body[index - 1], nested.has(run), margins, metrics)),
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
  return figureLabels(lines, figureRows(lines, kinds, metrics), margins, metrics);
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

/**
 * Fileira de marcas soltas encostada num desenho: valores de um eixo, inclusive girados, ou a numeração de
 * uma fita. Em outra largura ela perderia a correspondência com o desenho, então entra nele. Um rótulo
 * girado ocupa mais de uma fileira: a busca segue a partir do desenho enquanto houver marcas.
 */
function figureRows(lines: PrintedLine[], kinds: LineKind[], metrics: PageMetrics): LineKind[] {
  const joined = [...kinds];
  lines.forEach((line, index) => {
    if (kinds[index] !== "art" || !isDrawing(line, metrics)) return;
    for (const step of [-1, 1]) {
      for (let row = index + step; joined[row] === "text" && isRowOfMarks(lines[row], metrics); row += step) {
        if (distance(lines[row], lines[row - step]) >= metrics.lineHeight * 1.2) break;
        joined[row] = "loose";
      }
    }
  });
  return joined;
}

/** Um fio sozinho, como o de "Área livre", é baixo: não leva para si a última alternativa. */
function isDrawing({ top, bottom, widestInk }: PrintedLine, { lineHeight }: PageMetrics): boolean {
  const height = bottom - top;
  return height > lineHeight * 3.2 || (height > lineHeight * 1.25 && widestInk >= lineHeight * 4.5);
}

function isRowOfMarks({ words }: PrintedLine, { lineHeight }: PageMetrics): boolean {
  return words.length >= 4 && words.every(({ left, right }) => right - left < lineHeight * 1.6);
}

const distance = (a: Box, b: Box) => Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom);

const isDrawn = (kind?: LineKind) => kind === "art" || kind === "loose";

/** Um rótulo curto cercado por desenho pertence ao desenho. */
function figureLabels(lines: PrintedLine[], kinds: LineKind[], margins: Margins, { lineHeight }: PageMetrics): LineKind[] {
  return kinds.map((kind, index) => {
    const [above, line, below] = [lines[index - 1], lines[index], lines[index + 1]];
    if (kind !== "text" || !above || !below || !isDrawn(kinds[index - 1]) || !isDrawn(kinds[index + 1])) return kind;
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
  if (!sameBody(previous, line)) return false;
  const near = (x: number) => Math.abs(line.left - x) <= xHeight * 0.5;
  if (run.lines.length > 1) return near(run.body);
  if (nextItem(run.lines[0], line, metrics)) return false;
  // O marcador "( )" são duas marcas: o texto começa na terceira.
  return near(run.left) || line.left < run.left || run.lines[0].words.slice(1, 3).some(({ left }) => near(left));
}

/**
 * A referência em corpo menor, alinhada à direita, sempre parece cheia: o tamanho da letra a separa do enunciado.
 * Números e maiúsculas enganam a medida da minúscula, então a altura da linha precisa confirmar.
 */
function sameBody(a: PrintedLine, b: PrintedLine): boolean {
  const smaller = (one: PrintedLine, other: PrintedLine) => one.base - one.xTop < (other.base - other.xTop) * SAME_BODY
    && one.bottom - one.top < (other.bottom - other.top) * SAME_LINE;
  return !smaller(a, b) && !smaller(b, a);
}

/** "II." e "III." têm larguras diferentes, mas o texto depois deles começa na mesma coluna. */
function nextItem(item: PrintedLine, line: PrintedLine, { xHeight }: PageMetrics): boolean {
  const marked = ({ words: [first, second], gaps }: PrintedLine) =>
    second && first.right - first.left < xHeight * 3.2 && gaps[0] > Math.min(...gaps.slice(1)) * 1.4;
  return !!marked(item) && !!marked(line) && Math.abs(item.left - line.left) <= xHeight * 0.4
    && Math.abs(item.words[1].left - line.words[1].left) <= xHeight * 0.25;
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

/** Linha solta no meio do texto, que não é desenho nem se deixou ler como parágrafo. */
function isScrap({ kind, lines }: BodyRun, metrics: PageMetrics): boolean {
  return kind === "art" && lines.length === 1 && !isDrawing(lines[0], metrics) && lines[0].widestInk < metrics.lineHeight * 4.5;
}

/** Linhas curtas e próximas, com recuos diferentes: código, pseudocódigo ou esquema. Citações encostam na margem direita. */
function nestedRuns(runs: BodyRun[], margins: Margins, { xHeight, lineHeight, leading }: PageMetrics): Set<BodyRun> {
  const short = ({ lines: [line, ...others] }: BodyRun) =>
    !others.length && line.right < margins.right - lineHeight && line.bottom - line.top < lineHeight * 2;
  const nested = new Set<BodyRun>();
  let group: BodyRun[] = [];
  const close = () => {
    const lefts = group.map(({ lines: [line] }) => line.left);
    if (group.length >= NESTED_LINES && Math.max(...lefts) - Math.min(...lefts) > xHeight) group.forEach(run => nested.add(run));
    group = [];
  };
  for (const run of runs) {
    const last = group.at(-1);
    if (last && (!short(run) || run.lines[0].base - last.lines[0].base > leading * 2.2)) close();
    if (short(run)) group.push(run);
  }
  close();
  return nested;
}

function toBlock(run: BodyRun, previous: BodyRun | undefined, nested: boolean, margins: Margins, metrics: PageMetrics): Paragraph | Figure {
  const before = previous ? run.lines[0].top - previous.lines.at(-1)!.bottom : 0;
  if (run.kind === "art") {
    const box = bounds(run.lines);
    return { kind: "figure", before, indent: nested ? box.left - margins.left : 0, ...box };
  }
  return {
    kind: "paragraph", before, nested,
    indent: run.left - margins.left,
    hanging: run.hanging ? run.body - run.left : 0,
    words: joinMarker(run, run.lines.flatMap((line, index) => lineWords(line, index === run.lines.length - 1, metrics)), metrics),
  };
}

/** Tudo o que vem antes da coluna do texto é o marcador: "( )" não pode se abrir para ocupar o recuo. */
function joinMarker({ hanging, body }: TextRun, words: Piece[], { xHeight }: PageMetrics): Piece[] {
  const [open, close] = words;
  if (!hanging || !close || close.right > body - xHeight * 0.2) return words;
  const marker = union(open, close);
  const base = open.bottom - open.descent;
  return [{ ...marker, descent: marker.bottom - base, gap: close.gap }, ...words.slice(2)];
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
