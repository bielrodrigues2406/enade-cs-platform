import type { Box, CropLayout, Figure, Paragraph } from "./crop-layout";

/** Medidas prontas para o template, em `em`: a folha acompanha o tamanho de texto escolhido pelo aluno. */
export type SheetWord = { width: number; height: number; x: number; y: number; base: number; space: number };
export type SheetParagraph = { kind: "paragraph"; before: number; hanging: number; inset: number; words: SheetWord[] };
export type SheetFigure = {
  kind: "figure"; before: number; inset: number; width: number; ratio: number;
  /** Tamanho e posição do recorte em relação à figura, em porcentagem. */
  size: number; x: number; y: number;
  box: Box;
};
export type CropSheet = { width: number; blocks: (SheetParagraph | SheetFigure)[] };

/** Altura da minúscula em relação ao corpo do texto, próxima à das fontes usadas nas provas. */
const X_HEIGHT_RATIO = 0.48;
/** O limiar de tinta corta a borda suavizada da letra; um pixel de folga devolve o contorno. */
const BLEED = 1;
const MAX_INDENT = 1.3;
/** Código e esquemas conservam o recuo impresso; o limite só protege a largura de 320 px. */
const MAX_NESTED_INDENT = 8;
const MAX_HANGING = 2;

/** Corpo impresso, em pixels do recorte. */
export const printedSize = (layout: CropLayout) => layout.xHeight / X_HEIGHT_RATIO;

export function cropSheet(layout: CropLayout): CropSheet {
  const em = 1 / printedSize(layout);
  return {
    width: layout.width * em,
    blocks: layout.blocks.map((block, index) => {
      const before = index ? clamp(block.before * em, 0.3, 0.9) : 0;
      return block.kind === "figure" ? sheetFigure(block, layout, em, before) : sheetParagraph(block, em, before);
    }),
  };
}

function sheetParagraph({ indent, hanging, nested, words }: Paragraph, em: number, before: number): SheetParagraph {
  const recess = Math.min(hanging * em, MAX_HANGING);
  return {
    kind: "paragraph", before, hanging: recess, inset: Math.min(indent * em, nested ? MAX_NESTED_INDENT : MAX_INDENT) + recess,
    words: words.map(({ left, top, right, bottom, descent, gap }, index) => ({
      width: (right - left + 2 * BLEED) * em,
      height: (bottom - top + 2 * BLEED) * em,
      x: (left - BLEED) * -em,
      y: (top - BLEED) * -em,
      base: (bottom - descent) * em,
      // O marcador ocupa o recuo inteiro para alinhar a primeira linha às seguintes.
      space: recess && !index ? Math.max(0.2, recess - (right - left + 2 * BLEED) * em) : Math.max(0, gap - 2 * BLEED) * em,
    })),
  };
}

function sheetFigure({ left, top, right, bottom, indent }: Figure, layout: CropLayout, em: number, before: number): SheetFigure {
  const width = right - left, height = bottom - top;
  const offset = (start: number, free: number) => free > 0 ? (start / free) * 100 : 0;
  return {
    kind: "figure", before, inset: Math.min(indent * em, MAX_NESTED_INDENT), width: width * em, ratio: width / height,
    size: (layout.width / width) * 100,
    x: offset(left, layout.width - width),
    y: offset(top, layout.height - height),
    box: { left, top, right, bottom },
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
