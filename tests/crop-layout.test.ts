import { test } from "node:test";
import assert from "node:assert/strict";
import { cropLayout } from "../apps/web/src/crop-layout";
import type { Box, PageLayout, Paragraph } from "../apps/web/src/page-layout";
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
const paragraphs = (layout: PageLayout | null) => layout!.blocks.filter((block): block is Paragraph => block.kind === "paragraph");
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

/** Gráfico de 20 a 988 px, com moldura e o eixo embaixo. */
const chart = (paper: Paper, top: number, bottom: number) =>
  paper.fill(20, top, 988, top + 4).fill(20, bottom - 4, 988, bottom).fill(20, top, 24, bottom).fill(984, top, 988, bottom);

test("valores do eixo, mesmo girados em duas fileiras, ficam no gráfico", () => {
  const paper = page(640);
  paper.words(20, 50, line(14));
  paper.words(20, 50 + LEADING, line(5));
  chart(paper, 140, 400);
  for (let left = 24; left < 960; left += 40) paper.words(left, 432, [15], { ascender: 4 });
  for (let left = 24; left < 960; left += 40) paper.words(left, 466, [15], { ascender: 4 });
  paper.words(20, 560, line(14));
  paper.words(20, 560 + LEADING, line(3));
  const { blocks } = paper.layout()!;
  assert.deepEqual(blocks.map(block => block.kind), ["paragraph", "figure", "paragraph"]);
  assert.ok((blocks[1] as Box).bottom >= 466, "o rótulo não pode ser distribuído como texto");
});

test("a numeração acima de uma fita acompanha a fita", () => {
  const paper = page(420);
  paper.words(20, 50, line(14));
  paper.words(20, 50 + LEADING, line(5));
  for (let left = 40; left < 960; left += 80) paper.words(left, 170, [16]);
  chart(paper, 184, 230);
  paper.words(20, 330, line(14));
  paper.words(20, 330 + LEADING, line(3));
  const { blocks } = paper.layout()!;
  assert.deepEqual(blocks.map(block => block.kind), ["paragraph", "figure", "paragraph"]);
  assert.ok((blocks[1] as Box).top < 160);
});

test("o fio de rodapé não leva a última alternativa", () => {
  const paper = page(420);
  paper.words(20, 50, line(14));
  for (let option = 0; option < 5; option++) {
    paper.words(20, 130 + option * LEADING, [26]);
    paper.words(70, 130 + option * LEADING, [16, 16, 40]);
  }
  paper.fill(20, 310, 988, 316);
  assert.equal(paragraphs(paper.layout()).length, 6);
});

test("muitas linhas soltas devolvem o recorte original", () => {
  const paper = page(700);
  for (let index = 0; index < 4; index++) paper.words(20, 50 + index * LEADING, line(14));
  // Duas colunas de texto: cada linha tem um vão que não é espaço entre palavras.
  const columns = (base: number) => { paper.words(20, base, line(3)); paper.words(600, base, line(3)); };
  for (let index = 0; index < 4; index++) {
    columns(260 + index * 2 * LEADING);
    paper.words(20, 260 + (index * 2 + 1) * LEADING, line(14));
  }
  assert.equal(paper.layout(), null);
});

test("a referência em letra menor não emenda no enunciado", () => {
  const paper = page(320);
  paper.words(20, 50, line(14));
  paper.words(20, 50 + LEADING, line(14));
  const small = (base: number) => {
    for (let left = 20; left < 980; left += 50) paper.fill(left, base - 17, left + 40, base - 14).fill(left, base - 11, left + 40, base);
  };
  small(120);
  paper.words(20, 160, line(14));
  paper.words(20, 200, line(14));
  assert.deepEqual(paragraphs(paper.layout()).map(block => block.words[0].top < 100), [true, false, false]);
});

test("itens de marcador com larguras diferentes abrem parágrafo", () => {
  const paper = page(320);
  paper.words(20, 50, line(14));
  paper.words(20, 50 + LEADING, line(2));
  const item = (base: number, marker: number) => { paper.words(20, base, [marker]); paper.words(90, base, line(13)); };
  item(160, 24);
  item(200, 34);
  assert.equal(paragraphs(paper.layout()).length, 3);
});

test("a continuação do item \"( )\" fica no mesmo parágrafo, com o marcador inteiro", () => {
  const paper = page(400);
  paper.words(20, 50, line(14));
  paper.words(20, 50 + LEADING, line(4));
  for (const base of [160, 260]) {
    paper.fill(20, base - 26, 26, base).fill(44, base - 26, 50, base);
    paper.words(80, base, [...line(12), 66]);
    paper.words(80, base + LEADING, line(4));
  }
  const [, ...items] = paragraphs(paper.layout());
  assert.deepEqual(items.map(item => item.words.length), [18, 18]);
  assert.ok(items[0].words[0].left === 20 && items[0].words[0].right === 50, "os dois parênteses são uma peça só");
});

test("o recuo do código é preservado na folha", () => {
  const paper = page(520);
  paper.words(20, 50, line(14));
  paper.words(20, 50 + LEADING, line(4));
  [0, 1, 2, 2, 1, 0].forEach((level, index) => paper.words(20 + level * 60, 180 + index * LEADING, line(4)));
  const layout = paper.layout()!;
  const [, ...code] = cropSheet(layout).blocks;
  assert.deepEqual(code.map(block => Math.round(block.inset * printedSize(layout))), [0, 60, 120, 120, 60, 0]);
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
