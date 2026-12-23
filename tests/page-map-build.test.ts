import { test } from "node:test";
import assert from "node:assert/strict";
import { bodyMetrics, linesOf, wordsInCrop } from "../scripts/lib/page-map-lines.mjs";
import { returnCrumbs, separateDrawings } from "../scripts/lib/page-map-drawings.mjs";
import { blocksOf, tagOptions } from "../scripts/lib/page-map-blocks.mjs";

// Gerador do mapa da página (ADR-024) sobre páginas sintéticas: a tinta é desenhada aqui e as palavras
// chegam como o pdftotext as entrega. A 72 dpi, um ponto do PDF é um pixel do recorte.
const TALL = 20, X_HEIGHT = 10, LEADING = 26, LETTER = 8, SPACE = 6;
type Options = { marker?: boolean; tall?: number };
type Box = { left: number; top: number; right: number; bottom: number };

class Page {
  readonly pixels: Uint8Array;
  readonly words: object[] = [];
  constructor(readonly width: number, readonly height: number) { this.pixels = new Uint8Array(width * height).fill(255); }

  fill({ left, top, right, bottom }: Box) {
    for (let y = top; y < bottom; y++) this.pixels.fill(0, y * this.width + left, y * this.width + right);
    return this;
  }

  /** Uma barra por letra, com 2 px de branco entre elas, sobre a linha de base. */
  ink(text: string, left: number, base: number, xHeight = X_HEIGHT) {
    [...text].forEach((letter, index) => {
      if (letter === " ") return;
      const x = left + index * LETTER;
      this.fill({ left: x, top: base - xHeight, right: x + LETTER - 2, bottom: base + (/[gjpqy]/.test(letter) ? 4 : 0) });
    });
    return left + text.length * LETTER;
  }

  word(text: string, left: number, base: number, { marker, tall = TALL }: Options = {}) {
    const right = this.ink(text, left, base, Math.round(X_HEIGHT * tall / TALL));
    this.words.push({ text, xMin: left, xMax: right, yMin: base - tall * 0.8, yMax: base + tall * 0.2, ...(marker && { pdfOptionFontMarker: true }) });
    return right;
  }

  line(text: string, left: number, base: number, options?: Options) {
    for (const word of text.split(" ")) left = this.word(word, left, base, options) + SPACE;
  }

  blocks() {
    const fragment = { box: { x0: 0, y0: 0, x1: this.width, y1: this.height } };
    const words = wordsInCrop({ words: this.words }, [], fragment, this, 72);
    const metrics = bodyMetrics(words);
    const { drawings, text, crumbs } = separateDrawings(this, words, metrics);
    returnCrumbs(text, crumbs, metrics);
    return blocksOf(linesOf(text), drawings, metrics);
  }
}

const FULL = "uma linha cheia sem recuo ocupa a coluna inteira e continua";
const kinds = (blocks: { kind: string }[]) => blocks.map(({ kind }) => kind);

test("linhas cheias formam um parágrafo e cada letra impressa abre uma alternativa", () => {
  const page = new Page(520, 260);
  page.line(FULL, 10, 30); page.line(FULL, 10, 30 + LEADING); page.line("fim da frase", 10, 30 + 2 * LEADING);
  page.word("A", 10, 130, { marker: true }); page.line("uma resposta", 40, 130);
  page.word("B", 10, 160, { marker: true }); page.line("outra resposta", 40, 160);
  const [blocks] = tagOptions([page.blocks()], "AB");
  assert.deepEqual(blocks.map(({ option }: any) => option), [undefined, "A", "B"]);
  assert.equal(blocks[0].words.length, 25);
  assert.equal(blocks[1].hanging, 30, "a segunda linha da alternativa começa sob o texto, não sob a letra");
});

test("letras fora de ordem ou faltando deixam a questão sem alternativas localizadas", () => {
  const letters = (...found: string[]) => found.map(option => ({ kind: "text", option }));
  const located = (...found: string[]) => tagOptions([letters(...found)], "ABC").flat().some(({ option }: any) => option);
  assert.equal(located("A", "B", "C"), true);
  assert.equal(located("A", "C", "B"), false);
  assert.equal(located("A", "B"), false);
  assert.equal(located("A", "B", "B", "C"), false);
});

test("a alternativa continua no recorte da página seguinte", () => {
  const first = [{ kind: "text" }, { kind: "text", option: "A" }];
  const second = [{ kind: "figure" }, { kind: "text", option: "B" }, { kind: "figure" }];
  assert.deepEqual(tagOptions([first, second], "AB").map((page: any[]) => page.map(({ option }) => option)), [[undefined, "A"], ["A", "B", "B"]]);
});

test("o gráfico leva junto os rótulos dos dois eixos, inclusive os girados", () => {
  const page = new Page(520, 330);
  page.line(FULL, 10, 30);
  page.fill({ left: 80, top: 80, right: 83, bottom: 220 }).fill({ left: 80, top: 217, right: 420, bottom: 220 });
  for (const [index, value] of ["300", "200", "100"].entries()) page.word(value, 50, 100 + index * 45, { tall: 12 });
  // Rótulo girado: mais alto que largo, com uma caixa por palavra.
  for (let x = 100; x < 400; x += 30) {
    page.fill({ left: x, top: 226, right: x + 8, bottom: 250 });
    page.words.push({ text: "122", xMin: x, xMax: x + 9, yMin: 225, yMax: 251 });
  }
  page.line(FULL, 10, 300);
  const blocks = page.blocks();
  assert.deepEqual(kinds(blocks), ["text", "figure", "text"]);
  const { left, bottom } = blocks[1];
  assert.ok(left <= 50 && bottom >= 250, "nenhum número do eixo fica fora da figura");
});

test("o fio do rodapé não vira figura nem engole a última alternativa", () => {
  const page = new Page(520, 160);
  page.line(FULL, 10, 30);
  page.word("A", 10, 80, { marker: true }); page.line("resposta", 40, 80);
  page.fill({ left: 10, top: 100, right: 500, bottom: 103 });
  assert.deepEqual(kinds(page.blocks()), ["text", "text"]);
});

test("colunas lado a lado ficam inteiras, na posição impressa", () => {
  const page = new Page(520, 160);
  page.line(FULL, 10, 30);
  page.line("coluna um", 10, 80); page.line("coluna dois", 300, 80);
  assert.deepEqual(kinds(page.blocks()), ["text", "figure"]);
});

test("uma linha entregue como palavra única é separada pelos espaços da tinta", () => {
  const page = new Page(520, 80);
  const text = "texto sem espaco nenhum na camada do pdf";
  const right = page.ink(text, 10, 30);
  page.words.push({ text: "ƚĞǆƚŽ", xMin: 10, xMax: right, yMin: 14, yMax: 34 });
  assert.equal(page.blocks()[0].words.length, text.split(" ").length);
});

test("um endereço longo ganha pontos de quebra para caber na tela estreita", () => {
  const page = new Page(620, 80);
  page.word("https://exemplo.invalid/um/caminho/bem/longo/que/nao/tem/nenhum/espaco", 10, 30);
  const { words } = page.blocks()[0];
  assert.ok(words.length > 1);
  assert.ok(words.every(({ left, right }: Box) => right - left <= TALL * 7));
});
