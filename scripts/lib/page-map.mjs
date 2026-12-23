// Mapa da página (ADR-024): junta palavras, desenhos e alternativas nos blocos de cada recorte da questão.
import { boundsOf, move } from "./page-map-ink.mjs";
import { linesOf } from "./page-map-lines.mjs";
import { returnCrumbs, separateDrawings, withoutFooter } from "./page-map-drawings.mjs";
import { blocksOf } from "./page-map-blocks.mjs";
import { hasEveryLetter, optionBands } from "./page-map-options.mjs";

/** Um recorte por página. As alternativas só são marcadas quando todas foram encontradas. */
export function mapPages(crops, metrics, letters) {
  const pages = crops.map((crop) => withoutFooter(crop, metrics));
  const bands = hasEveryLetter(pages, letters) ? pages.map((page) => optionBands(page, metrics)) : [null];
  if (bands.includes(null)) return pages.map((page) => blocksIn(page, columnOf(page), metrics));
  let option;
  return bands.map((parts, index) => parts.flatMap((band) => {
    option = band.letter?.text ?? option;
    const blocks = blocksIn(band, columnOf(pages[index]), metrics);
    return (band.letter ? withLetter(blocks, band.letter) : blocks).map((block) => moveBlock({ ...block, ...(option && { option }) }, band.top));
  }));
}

function columnOf({ ink, words }) {
  return words.length ? boundsOf(words) : { left: 0, right: ink.width };
}

function blocksIn({ ink, words }, column, metrics) {
  const { drawings, text, crumbs } = separateDrawings(ink, words, metrics);
  returnCrumbs(text, crumbs, metrics);
  return blocksOf(linesOf(text), drawings, column, metrics);
}

/** A letra é a primeira palavra da alternativa. Ao lado de um desenho ou no meio dele, a alternativa inteira é uma figura. */
function withLetter(blocks, { left, top, right, bottom }) {
  const [first] = blocks;
  if (first.kind === "text" && contains(first.words[0], { left, top, right, bottom })) return blocks;
  return [{ kind: "figure", ...boundsOf(blocks), letter: { left, top, right, bottom } }];
}

const contains = (box, { left, top, right, bottom }) => box.left <= left && box.top <= top && box.right >= right && box.bottom >= bottom;

function moveBlock({ words, letter, ...block }, by) {
  return {
    ...move(block, by), ...(letter && { letter: move(letter, by) }),
    ...(words && { words: words.map((word) => ({ ...move(word, by), base: word.base + by })) }),
  };
}
