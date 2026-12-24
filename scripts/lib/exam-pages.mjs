// Onde cada questão e cada letra ficam na página impressa, em fração da página.
// Junta o manifesto dos recortes (posição do recorte na página, em pontos) com
// o mapa da página (posição das letras no recorte, em pixels).

const round = (value) => Math.round(value * 1e4) / 1e4;

/** [esquerda, topo, largura, altura], de 0 a 1. */
const fraction = ({ x0, y0, x1, y1 }, page) =>
  [x0 / page.width, y0 / page.height, (x1 - x0) / page.width, (y1 - y0) / page.height].map(round);

/** Do pixel do recorte ao ponto da página. */
function onPage([left, top, right, bottom], { box }, { width, height }) {
  const x = (value) => box.x0 + (value / width) * (box.x1 - box.x0);
  const y = (value) => box.y0 + (value / height) * (box.y1 - box.y0);
  return { x0: x(left), y0: y(top), x1: x(right), y1: y(bottom) };
}

/** A letra é a primeira palavra da alternativa. Quando a alternativa é uma figura, o mapa diz onde ela está. */
const letterBox = (block) => block.kind === "text" ? block.words[0].slice(0, 4) : block.letter;

function lettersOf(fragment, map, page) {
  const letters = {};
  for (const block of map?.blocks ?? []) {
    const box = block.option && !letters[block.option] && letterBox(block);
    if (box) letters[block.option] = { page: fragment.page, box: fraction(onPage(box, fragment, map), page) };
  }
  return letters;
}

/** As objetivas da prova, na ordem do caderno: as áreas que ocupam e as letras já localizadas. */
export function printedQuestions(manifest, pageMap) {
  const maps = new Map((pageMap?.pages ?? []).map((map) => [map.crop, map]));
  const pages = new Map(manifest.renderer.pages.map((page) => [page.page, page]));
  return manifest.items.filter(({ kind }) => kind === "OBJECTIVE").map(({ number, fragments }) => ({
    number,
    areas: fragments.map(({ page, box }) => ({ page, box: fraction(box, pages.get(page)) })),
    letters: Object.assign({}, ...fragments.map((item) => lettersOf(item, maps.get(item.sha256), pages.get(item.page)))),
  }));
}
