import { test } from "node:test";
import assert from "node:assert/strict";
import { withoutDivider } from "../scripts/lib/page-map-ink.mjs";
import { bodyMetrics, wordsInCrop } from "../scripts/lib/page-map-words.mjs";
import { mapPages } from "../scripts/lib/page-map.mjs";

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

  /** O recorte como o gerador o recebe. */
  crop() {
    const ink = withoutDivider(this);
    return { ink, words: wordsInCrop({ words: this.words }, [], { box: { x0: 0, y0: 0, x1: this.width, y1: this.height } }, ink, 72) };
  }
}

/** Blocos de cada página da questão. */
function mapOf(pages: Page[], letters = "ABCDE"): any[][] {
  const crops = pages.map((page) => page.crop());
  return mapPages(crops, bodyMetrics(crops.flatMap(({ words }) => words)), letters);
}
const blocksOf = (page: Page, letters?: string) => mapOf([page], letters)[0];

const FULL = "uma linha cheia sem recuo ocupa a coluna inteira e continua";
const kinds = (blocks: { kind: string }[]) => blocks.map(({ kind }) => kind);
const options = (blocks: { option?: string }[]) => blocks.map(({ option }) => option);

/** Uma alternativa de uma linha: a letra em círculo, na fonte própria dela, e o texto. */
function option(page: Page, letter: string, base: number, text = "uma resposta", left = 10) {
  page.word(letter, left, base, { marker: true });
  page.line(text, left + 30, base);
}

test("linhas cheias formam um parágrafo e cada letra impressa abre uma alternativa", () => {
  const page = new Page(520, 260);
  page.line(FULL, 10, 30); page.line(FULL, 10, 30 + LEADING); page.line("fim da frase", 10, 30 + 2 * LEADING);
  option(page, "A", 130); option(page, "B", 160);
  const blocks = blocksOf(page, "AB");
  assert.deepEqual(options(blocks), [undefined, "A", "B"]);
  assert.equal(blocks[0].words.length, 25);
  assert.equal(blocks[1].hanging, 30, "a segunda linha da alternativa começa sob o texto, não sob a letra");
});

test("o marcador abre um item mesmo quando o espaço da fonte chega como caractere de controle", () => {
  const page = new Page(520, 200);
  page.line(FULL, 10, 30);
  page.line("1. " + FULL.slice(3), 10, 30 + LEADING);
  const marker = page.words.find((word: { text?: string }) => word.text === "1.") as { text: string };
  marker.text = "1.\u0003";
  assert.equal(blocksOf(page).length, 2);
});

test("letras fora de ordem ou faltando deixam a questão sem alternativas localizadas", () => {
  const located = (...letters: string[]) => {
    const page = new Page(520, 60 + letters.length * 30);
    page.line(FULL, 10, 30);
    letters.forEach((letter, index) => option(page, letter, 80 + index * 30));
    return options(blocksOf(page, "ABC")).some(Boolean);
  };
  assert.equal(located("A", "B", "C"), true);
  assert.equal(located("A", "C", "B"), false);
  assert.equal(located("A", "B"), false);
  assert.equal(located("A", "B", "B", "C"), false);
});

test("a alternativa continua no recorte da página seguinte", () => {
  const first = new Page(520, 120), second = new Page(520, 120);
  first.line(FULL, 10, 30); option(first, "A", 80);
  second.line("fim da resposta", 40, 30); option(second, "B", 80);
  assert.deepEqual(mapOf([first, second], "AB").map(options), [[undefined, "A"], ["A", "B"]]);
});

test("alternativas lado a lado não são separadas: a questão fica sem letras localizadas", () => {
  const page = new Page(520, 160);
  page.line(FULL, 10, 30);
  option(page, "A", 80); option(page, "B", 110); option(page, "C", 80, "outra resposta", 300);
  assert.deepEqual(options(blocksOf(page, "ABC")).filter(Boolean), []);
});

test("a alternativa em fração é uma figura que diz onde está a letra", () => {
  const page = new Page(520, 200);
  page.line(FULL, 10, 30);
  ["A", "B"].forEach((letter, index) => {
    const base = 90 + index * 60;
    page.word(letter, 10, base, { marker: true });
    page.word("61", 60, base - 12); page.fill({ left: 55, top: base - 7, right: 95, bottom: base - 5 }); page.word("155", 60, base + 10);
  });
  const [, a, b] = blocksOf(page, "AB");
  for (const [block, letter, base] of [[a, "A", 90], [b, "B", 150]] as const) {
    assert.deepEqual([block.kind, block.option], ["figure", letter]);
    assert.ok(block.top <= base - 22 && block.bottom >= base + 10, "numerador e denominador ficam juntos");
    assert.deepEqual([block.letter.left, block.letter.bottom], [10, base]);
  }
});

test("o branco no meio de uma alternativa longa não passa o fim dela para a seguinte", () => {
  const page = new Page(520, 460);
  page.line(FULL, 10, 30);
  option(page, "A", 90, "primeira função da resposta");
  for (const base of [160, 186, 212, 238]) page.line("segunda função da mesma resposta", 40, base);
  option(page, "B", 266); option(page, "C", 306); option(page, "D", 346); option(page, "E", 386);
  const blocks = blocksOf(page);
  assert.equal(Math.max(...blocks.filter(({ option }) => option === "A").map(({ bottom }) => bottom)), 242);
  assert.equal(Math.min(...blocks.filter(({ option }) => option === "B").map(({ top }) => top)), 256);
});

test("índice encostado na palavra não transforma a linha em figura", () => {
  const page = new Page(520, 120);
  const right = page.word("soma", 10, 30);
  page.word("i", right, 36, { tall: 12 });
  page.line("continua sem recuo ocupa a coluna inteira e segue", right + LETTER + SPACE, 30);
  page.line("outra linha", 10, 30 + LEADING);
  assert.deepEqual(kinds(blocksOf(page)), ["text"]);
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
  const blocks = blocksOf(page);
  assert.deepEqual(kinds(blocks), ["text", "figure", "text"]);
  const { left, bottom } = blocks[1];
  assert.ok(left <= 50 && bottom >= 250, "nenhum número do eixo fica fora da figura");
});

test("o rodapé do caderno não entra na última alternativa", () => {
  const footers: Record<string, (page: Page) => void> = {
    "só o fio": () => {},
    "fio e nome do curso": page => page.line("20 sistemas de informacao", 10, 150),
    "área livre ao lado do fio": page => page.line("area livre", 10, 134),
    "número da página cortado pela borda": page => page.fill({ left: 480, top: 150, right: 488, bottom: 160 }),
  };
  for (const [name, draw] of Object.entries(footers)) {
    const page = new Page(520, 160);
    page.line(FULL, 10, 30); option(page, "A", 80);
    page.fill({ left: name.startsWith("área") ? 120 : 10, top: 124, right: 510, bottom: 127 });
    draw(page);
    const blocks = blocksOf(page, "A");
    assert.deepEqual(kinds(blocks), ["text", "text"], name);
    assert.ok(blocks[1].bottom <= 84, name);
  }
});

test("o fio que divide as colunas não cerca a página como uma moldura", () => {
  const page = new Page(520, 160);
  page.line(FULL.slice(0, 50), 10, 30); option(page, "A", 80);
  page.fill({ left: 510, top: 0, right: 513, bottom: 150 }).fill({ left: 10, top: 147, right: 513, bottom: 150 });
  assert.deepEqual(kinds(blocksOf(page, "A")), ["text", "text"]);
});

test("numa fonte mais alta que a entrelinha, a caixa da letra não alcança a linha de baixo", () => {
  const page = new Page(520, 160);
  page.line(FULL, 10, 30);
  for (const [index, letter] of ["A", "B"].entries()) {
    const base = 80 + index * 18;
    page.line("resposta", 40, base);
    page.ink(letter, 10, base);
    page.words.push({ text: letter, xMin: 10, xMax: 18, yMin: base - 14, yMax: base + 12, pdfOptionFontMarker: true });
  }
  const [, a, b] = blocksOf(page, "AB");
  assert.deepEqual([a, b].map(({ kind, words }) => [kind, words[0].bottom]), [["text", 80], ["text", 98]]);
});

test("colunas lado a lado ficam inteiras, na posição impressa", () => {
  const page = new Page(520, 160);
  page.line(FULL, 10, 30);
  page.line("coluna um", 10, 80); page.line("coluna dois", 300, 80);
  assert.deepEqual(kinds(blocksOf(page)), ["text", "figure"]);
});

test("uma linha entregue como palavra única é separada pelos espaços da tinta", () => {
  const page = new Page(520, 80);
  const text = "texto sem espaco nenhum na camada do pdf";
  const right = page.ink(text, 10, 30);
  page.words.push({ text: "ƚĞǆƚŽ", xMin: 10, xMax: right, yMin: 14, yMax: 34 });
  assert.equal(blocksOf(page)[0].words.length, text.split(" ").length);
});

test("um endereço longo ganha pontos de quebra para caber na tela estreita", () => {
  const page = new Page(620, 80);
  page.word("https://exemplo.invalid/um/caminho/bem/longo/que/nao/tem/nenhum/espaco", 10, 30);
  const { words } = blocksOf(page)[0];
  assert.ok(words.length > 1);
  assert.ok(words.every(({ left, right }: Box) => right - left <= TALL * 7));
});
