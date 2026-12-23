import type { Block, Box, PageLayout, Piece } from "./page-layout";

/**
 * Lê o mapa da página gerado do PDF oficial (scripts/build-page-maps.mjs,
 * ADR-024). O arquivo só traz posições. Qualquer medida fora do recorte
 * invalida o mapa inteiro, e a questão aparece como antes dele.
 */
type Numbers = readonly number[];
type MapBlock = { kind: string; box: Numbers; option?: string; letter?: Numbers; code?: boolean; indent?: number; hanging?: number; words?: Numbers[] };
type PageMapFile = { width: number; height: number; xHeight: number; blocks: MapBlock[] };

export function readPageMap(value: unknown, size: { width: number; height: number }): PageLayout | null {
  const map = value as PageMapFile | null;
  if (!map || map.width !== size.width || map.height !== size.height || !(map.xHeight > 0) || !Array.isArray(map.blocks)) return null;
  // O título impresso ("QUESTÃO 27") só aparece na folha inteira; na recomposta, o leitor já o mostra.
  const printed = map.blocks.filter(({ kind }) => kind !== "heading");
  if (!printed.length || !printed.every(block => isBlock(block, size))) return null;
  const blocks = printed.map((block, index) => pageBlock(block, index ? printed[index - 1].box[3] : 0));
  return { width: map.width, height: map.height, xHeight: map.xHeight, blocks };
}

function isBlock({ kind, box, option, letter, words, indent, hanging }: MapBlock, size: { width: number; height: number }) {
  if (!isBox(box, size) || (option !== undefined && !/^[A-E]$/.test(option))) return false;
  if (letter !== undefined && !(option && isBox(letter, size))) return false;
  if (kind === "figure") return true;
  return kind === "text" && isMeasure(indent) && isMeasure(hanging) && !!words?.length
    && words.every(word => isBox(word, size) && isMeasure(word[4]) && isMeasure(word[5]));
}

function isBox(box: Numbers | undefined, { width, height }: { width: number; height: number }) {
  if (!Array.isArray(box) || !box.slice(0, 4).every(isMeasure)) return false;
  const [left, top, right, bottom] = box;
  return left < right && top < bottom && right <= width && bottom <= height;
}

const isMeasure = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value >= 0;

function pageBlock({ kind, box, option, letter, code, indent = 0, hanging = 0, words = [] }: MapBlock, previousBottom: number): Block {
  const before = Math.max(0, box[1] - previousBottom);
  const owner = option ? { option } : {};
  if (kind === "figure") return { kind: "figure", before, indent: 0, ...toBox(box), ...owner, ...(letter && { letter: toBox(letter) }) };
  return { kind: "paragraph", before, indent, hanging, nested: !!code, words: words.map(piece), ...owner };
}

const toBox = ([left, top, right, bottom]: Numbers): Box => ({ left, top, right, bottom });
const piece = (word: Numbers): Piece => ({ ...toBox(word), descent: word[3] - word[4], gap: word[5] });
