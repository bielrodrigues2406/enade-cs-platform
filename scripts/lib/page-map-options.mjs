// Alternativas do mapa da página (ADR-024): a faixa da folha que pertence a cada letra impressa.
import { isInk, LIGHT, move } from "./page-map-ink.mjs";

/** Um branco com esta fração do maior já separa duas alternativas; vale o mais próximo da letra seguinte. */
const ENOUGH_BLANK = 0.6;
/** Em alturas de linha: quanto uma alternativa sobe acima da letra a mais que as outras. Dá para um numerador; além disso, é texto da anterior. */
const EXTRA_RISE = 2.5;

/** As letras da questão aparecem uma vez cada, em ordem. */
export const hasEveryLetter = (pages, letters) =>
  pages.flatMap(({ words }) => lettersOf(words)).map(({ text }) => text).join("") === letters;

const lettersOf = (words) => words.filter(({ marker }) => marker).sort((a, b) => a.top - b.top);

/**
 * Corta a página no branco acima de cada letra. A primeira faixa não tem letra: é o enunciado ou o fim da
 * alternativa da página anterior. Nulo quando as letras não formam uma coluna ou não há branco entre elas.
 */
export function optionBands(page, { size }) {
  const letters = lettersOf(page.words);
  if (!letters.length) return [{ ...page, top: 0 }];
  if (letters.some(({ left }) => Math.abs(left - letters[0].left) > size * 0.5)) return null;
  const cuts = cutsAbove(letters, blankRows(page.ink), size);
  return cuts && [0, ...cuts].map((top, index) => bandOf(page, top, cuts[index] ?? page.ink.height, letters[index - 1]));
}

/** A primeira letra não tem outra acima: o corte dela sobe no máximo pouco mais do que o das demais. */
function cutsAbove([first, ...others], gaps, size) {
  const between = cutsBetween([first, ...others], gaps, size);
  if (between.includes(undefined)) return null;
  const rise = Math.max(0, ...others.map(({ top }, index) => top - between[index]));
  const nearest = gaps.findLast(({ to }) => to <= first.top);
  return nearest ? [cutBetween(gaps, Math.min(nearest.from, first.top - rise * 1.5 - size / 2), first.top), ...between] : null;
}

/** O maior branco pode estar no meio de uma alternativa longa: quem sobe muito mais que as outras é cortada mais perto da letra. */
function cutsBetween(letters, gaps, size) {
  const pairs = letters.slice(1).map((letter, index) => ({ top: letter.top, cut: cutBetween(gaps, letters[index].bottom, letter.top) }));
  const highest = Math.min(...pairs.map(({ top, cut }) => top - cut)) + size * EXTRA_RISE;
  return pairs.map(({ top, cut }) => (top - cut > highest ? cutBetween(gaps, top - highest, top) : cut));
}

function cutBetween(gaps, top, bottom) {
  const inside = gaps.filter(({ from, to }) => from >= top && to <= bottom);
  const widest = Math.max(...inside.map(({ from, to }) => to - from));
  const gap = inside.findLast(({ from, to }) => to - from >= widest * ENOUGH_BLANK);
  return gap && Math.round((gap.from + gap.to) / 2);
}

function blankRows(ink) {
  const gaps = [];
  for (let y = 0, from = null; y <= ink.height; y++) {
    if (y < ink.height && isBlankRow(ink, y)) from ??= y;
    else if (from !== null) { gaps.push({ from, to: y }); from = null; }
  }
  return gaps;
}

function isBlankRow(ink, y) {
  for (let x = 0; x < ink.width; x++) if (isInk(ink, x, y, LIGHT)) return false;
  return true;
}

/** A faixa é um recorte menor: as medidas dela contam do próprio topo. */
function bandOf({ ink, words }, top, bottom, letter) {
  return {
    top, letter: letter && move(letter, -top),
    ink: { width: ink.width, height: bottom - top, pixels: ink.pixels.subarray(top * ink.width, bottom * ink.width) },
    words: words.filter((word) => word.top + word.bottom >= top * 2 && word.top + word.bottom < bottom * 2)
      .map((word) => ({ ...move(word, -top), printed: move(word.printed, -top) })),
  };
}
