import { cropSheet, emPerPixel, sheetFigure, type Bubble, type SheetBlock } from "./crop-sheet";
import type { Block, Box, PageLayout } from "./page-layout";

/**
 * A folha da prova cortada em tiras: o enunciado e cada alternativa. Entre
 * duas tiras a folha pode abrir para mostrar a correção (ADR-024).
 */
export type Strip = {
  option?: string;
  blocks: SheetBlock[];
  /** Até onde vai a tinta, em `em`: o risco de lápis para no fim do texto. */
  reach: number;
};
type Run = { option?: string; blocks: Block[] };

/** Tiras com as palavras recompostas na largura disponível. */
export const reflowedStrips = (layout: PageLayout): Strip[] => optionRuns(layout.blocks)
  .map(({ option, blocks }) => {
    const [first, ...others] = cropSheet({ ...layout, blocks }).blocks;
    const sheet = [option && first.kind === "figure" ? { ...first, bubble: bubbleIn(blocks[0], first.box) } : first, ...others];
    return { option, blocks: sheet, reach: Math.max(...sheet.map(blockWidth)) };
  });

/** Tiras como foram impressas. Juntas, mostram a página inteira, menos o fio do rodapé. */
export function printedStrips(layout: PageLayout): Strip[] {
  const runs = optionRuns(layout.blocks);
  const areas = runs.map(({ blocks }) => blocks.map(blockBox).reduce(union));
  const cuts = areas.map(({ top }, index) => index ? Math.round((areas[index - 1].bottom + top) / 2) : 0);
  const end = Math.min(layout.height, areas.at(-1)!.bottom + layout.xHeight);
  return runs.map(({ option, blocks }, index) => {
    const band = { left: 0, top: cuts[index], right: layout.width, bottom: cuts[index + 1] ?? end };
    const figure = sheetFigure({ ...band, indent: 0 }, layout, emPerPixel(layout), 0);
    return {
      option, reach: areas[index].right * emPerPixel(layout),
      blocks: [option ? { ...figure, bubble: bubbleIn(blocks[0], band) } : figure],
    };
  });
}

/** Largura do bloco se coubesse numa linha só. */
const blockWidth = (block: SheetBlock) => block.kind === "figure" ? block.inset + block.width
  : block.words.reduce((width, word) => width + word.width + word.space, block.inset - block.hanging);

/** As letras encontradas são exatamente as alternativas da questão, na ordem. */
export function locatesOptions(layouts: PageLayout[], count: number): boolean {
  const letters = layouts.flatMap(({ blocks }) => optionRuns(blocks)).flatMap(({ option }) => option ?? []);
  return letters.join("") === "ABCDE".slice(0, count);
}

function optionRuns(blocks: Block[]): Run[] {
  const runs: Run[] = [];
  for (const block of blocks) {
    const last = runs.at(-1);
    if (last && last.option === block.option) last.blocks.push(block);
    else runs.push({ option: block.option, blocks: [block] });
  }
  return runs;
}

/** A letra é a primeira palavra da alternativa. Numa figura, quem diz onde ela está é o mapa. */
function bubbleIn(block: Block, band: Box): Bubble | undefined {
  const letter = block.kind === "figure" ? block.letter : block.words[0];
  if (!letter) return undefined;
  const width = band.right - band.left, height = band.bottom - band.top;
  return {
    left: (letter.left - band.left) / width * 100, top: (letter.top - band.top) / height * 100,
    width: (letter.right - letter.left) / width * 100, height: (letter.bottom - letter.top) / height * 100,
  };
}

const blockBox = (block: Block): Box => block.kind === "figure" ? block : block.words.reduce<Box>(union, block.words[0]);
const union = (a: Box, b: Box): Box => ({
  left: Math.min(a.left, b.left), top: Math.min(a.top, b.top),
  right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom),
});
