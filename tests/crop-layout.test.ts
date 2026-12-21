import { test } from "node:test";
import assert from "node:assert/strict";
import { cropLayout, type Box, type CropLayout, type Paragraph } from "../apps/web/src/crop-layout";
import { cropSheet, printedSize } from "../apps/web/src/crop-sheet";

// Páginas sintéticas: letras são barras com altura de minúscula, ascendente ou descendente.
const X_HEIGHT = 16, LEADING = 40, WORD = 58, SPACE = 12;

class Paper {
  readonly gray: Uint8Array;
  constructor(readonly width: number, readonly height: number) { this.gray = new Uint8Array(width * height).fill(255); }

  fill(left: number, top: number, right: number, bottom: number) {
    for (let y = top; y < bottom; y++) this.gray.fill(0, y * this.width + left, y * this.width + right);
    return this;
  }

  /** Desenha palavras sobre a linha de base e devolve onde a próxima começaria. */
  words(left: number, base: number, widths: number[], { space = SPACE, ascender = 9 } = {}) {
    for (const width of widths) {
      for (let x = left, letter = 0; x < left + width; x += 8, letter++) {
        const top = letter % 3 === 0 ? base - X_HEIGHT - ascender : base - X_HEIGHT;
        this.fill(x, top, Math.min(x + 5, left + width), base + (letter % 5 === 4 ? 7 : 0));
        this.fill(x, base - X_HEIGHT, Math.min(x + 7, left + width), base - X_HEIGHT + 3);
      }
      left += width + space;
    }
    return left;
  }

  layout() { return cropLayout(this.gray, this.width, this.height); }
}

const line = (count: number) => Array<number>(count).fill(WORD);
const paragraphs = (layout: CropLayout | null) => layout!.blocks.filter((block): block is Paragraph => block.kind === "paragraph");
const inside = (x: number, y: number, box: Box) => x >= box.left && x < box.right && y >= box.top && y < box.bottom;

/** Coluna de 14 palavras: 14 × 58 + 13 × 12 = 968 px, de 20 a 988. */
const page = (height: number) => new Paper(1010, height);

test("linhas cheias seguidas viram um parágrafo só e o espaço maior abre outro", () => {
  const paper = page(320);
  paper.words(20, 50, line(14));
  paper.words(20, 50 + LEADING, line(14));
  paper.words(20, 50 + 2 * LEADING, line(4));
  paper.words(20, 50 + 4 * LEADING, line(14));
  paper.words(20, 50 + 5 * LEADING, line(2));
  assert.deepEqual(paragraphs(paper.layout()).map(block => block.words.length), [32, 16]);
});

test("cada alternativa abre um parágrafo com recuo, mesmo quando a anterior enche a linha", () => {
  const paper = page(420);
  paper.words(20, 50, line(14));
  paper.words(20, 50 + LEADING, line(3));
  for (let option = 0; option < 5; option++) {
    paper.words(20, 170 + option * LEADING, [26]);
    paper.words(70, 170 + option * LEADING, option === 1 ? line(13) : line(3));
  }
  const [, ...options] = paragraphs(paper.layout());
  assert.deepEqual(options.map(block => block.words.length), [4, 14, 4, 4, 4]);
  assert.ok(options.every(block => block.hanging === 50));
});

test("palavra curta repetida na margem não vira lista", () => {
  const paper = page(320);
  for (let index = 0; index < 5; index++) paper.words(20, 50 + index * LEADING, [26, ...line(13), 8]);
  assert.equal(paragraphs(paper.layout()).length, 1);
});

test("palavra do enunciado com a largura do marcador não abre parágrafo", () => {
  const paper = page(480);
  paper.words(20, 50, line(14));
  // Mesma largura e mesmo vão das letras das alternativas lá embaixo.
  paper.words(70, 50 + LEADING, line(13));
  paper.words(20, 50 + LEADING, [26]);
  paper.words(20, 50 + 2 * LEADING, line(5));
  for (let option = 0; option < 5; option++) {
    paper.words(20, 240 + option * LEADING, [26]);
    paper.words(70, 240 + option * LEADING, line(3));
  }
  assert.deepEqual(paragraphs(paper.layout()).map(block => block.words.length), [33, 4, 4, 4, 4, 4]);
});

test("o primeiro item colado no enunciado cheio abre a lista", () => {
  const paper = page(320);
  paper.words(20, 50, line(14));
  for (let option = 0; option < 5; option++) {
    paper.words(20, 90 + option * LEADING, [26]);
    paper.words(70, 90 + option * LEADING, line(3));
  }
  assert.deepEqual(paragraphs(paper.layout()).map(block => block.words.length), [14, 4, 4, 4, 4, 4]);
});

test("figura e rótulos continuam inteiros entre os parágrafos", () => {
  const paper = page(520);
  paper.words(20, 50, line(14));
  paper.words(20, 50 + LEADING, line(5));
  paper.fill(200, 140, 800, 146).fill(200, 140, 206, 380).fill(794, 140, 800, 380).fill(200, 374, 800, 380);
  paper.words(430, 400, [WORD, WORD]);
  paper.words(20, 480, line(14));
  const layout = paper.layout()!;
  assert.deepEqual(layout.blocks.map(block => block.kind), ["paragraph", "figure", "paragraph"]);
  const figure = layout.blocks[1] as Box;
  assert.equal(figure.top, 140);
  assert.ok(figure.left <= 200 && figure.right >= 800 && figure.bottom >= 400);
});

test("o número da questão com fio sai, porque a página já o mostra", () => {
  const paper = page(260);
  paper.words(20, 45, [90, 30]);
  paper.fill(180, 30, 988, 36);
  paper.words(20, 110, line(14));
  paper.words(20, 110 + LEADING, line(6));
  const layout = paper.layout()!;
  assert.equal(layout.blocks.length, 1);
  assert.ok(paragraphs(layout)[0].words.every(word => word.top > 60));
});

test("o fio da coluna não une as linhas", () => {
  const paper = page(240);
  for (let index = 0; index < 4; index++) paper.words(20, 50 + index * LEADING, line(index === 3 ? 3 : 13));
  paper.fill(1000, 0, 1003, 240);
  assert.equal(paragraphs(paper.layout())[0].words.length, 42);
});

test("partes de fórmula fora da linha de base ficam numa peça só", () => {
  const paper = page(260);
  const left = paper.words(20, 60, line(5));
  paper.fill(left, 20, left + 40, 34).fill(left, 44, left + 40, 47).fill(left, 58, left + 40, 84);
  paper.fill(left + 52, 68, left + 72, 84);
  paper.words(left + 90, 60, line(7));
  paper.words(20, 60 + LEADING + 14, line(14));
  paper.words(20, 60 + 2 * LEADING + 14, line(3));
  const [first] = paragraphs(paper.layout());
  const formula = first.words.find(word => inside(left + 10, 25, word))!;
  assert.ok(inside(left + 60, 75, formula), "o termo rebaixado não pode ir para outra linha");
});

test("pingo e sublinhado ficam com a linha a que pertencem, mesmo com a entrelinha apertada", () => {
  const paper = page(320);
  for (let index = 0; index < 4; index++) paper.words(20, 170 + index * LEADING, line(14));
  const end = paper.words(20, 50, line(6), { space: 10 });
  paper.fill(end - 8, 60, end + 6, 62).words(end + 8, 50, line(6), { space: 10 });
  // Sem ascendentes na segunda linha, o pingo do "i" vira uma faixa solta entre as duas.
  paper.words(20, 84, line(13), { ascender: 0 });
  paper.fill(470, 64, 474, 66);
  const words = paragraphs(paper.layout()).flatMap(block => block.words);
  const underscore = words.find(word => inside(end + 5, 61, word))!;
  assert.ok(underscore.top < 50, "o sublinhado acompanha a primeira linha");
  const dot = words.find(word => inside(472, 65, word))!;
  assert.ok(dot.bottom > 75, "o pingo acompanha a segunda linha");
});

test("linhas de código ligadas por um sublinhado são exibidas juntas", () => {
  const paper = page(260);
  const end = paper.words(20, 50, line(6), { space: 10 });
  paper.words(end + 12, 50, line(6), { space: 10 });
  paper.fill(end - 8, 60, end + 10, 62);
  paper.words(20, 85, line(5));
  paper.words(20, 150, line(13));
  paper.words(20, 150 + LEADING, line(3));
  assert.deepEqual(paper.layout()!.blocks.map(block => block.kind), ["figure", "paragraph"]);
});

test("nenhuma tinta fica fora das peças", () => {
  const paper = page(520);
  paper.words(20, 50, line(14));
  paper.words(20, 90, line(9));
  paper.fill(300, 150, 640, 330);
  for (let index = 0; index < 4; index++) paper.words(20, 390 + index * LEADING, [26, ...line(3)]);
  const layout = paper.layout()!;
  const pieces = layout.blocks.flatMap((block): Box[] => block.kind === "figure" ? [block] : block.words);
  for (let y = 0; y < paper.height; y++) for (let x = 0; x < paper.width; x++) {
    if (paper.gray[y * paper.width + x] === 0) assert.ok(pieces.some(piece => inside(x, y, piece)), `${x},${y}`);
  }
});

test("sem linhas de texto mensuráveis, o recorte original é mantido", () => {
  assert.equal(page(200).layout(), null);
  assert.equal(page(400).fill(100, 40, 900, 360).layout(), null);
  const noise = page(200);
  for (let index = 0; index < noise.gray.length; index++) noise.gray[index] = (index * 7919) % 256;
  assert.equal(noise.layout(), null);
});

test("a folha usa em, para acompanhar o tamanho de texto do aluno", () => {
  const paper = page(320);
  paper.words(20, 50, line(14));
  paper.words(20, 50 + LEADING, line(14));
  const layout = paper.layout()!;
  const sheet = cropSheet(layout);
  assert.ok(Math.abs(sheet.width * printedSize(layout) - paper.width) < 0.01);
  const [block] = sheet.blocks;
  assert.ok(block.kind === "paragraph" && block.before === 0);
  assert.ok(block.words.every(word => word.width < 14), "nenhuma palavra passa de 14 em em 320 px");
});
