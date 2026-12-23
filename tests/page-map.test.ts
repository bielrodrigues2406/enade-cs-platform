import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { readPageMap } from "../apps/web/src/page-map";
import { locatesOptions, printedStrips, reflowedStrips } from "../apps/web/src/exam-paper";
import type { PageLayout } from "../apps/web/src/page-layout";

// Mapas versionados em data/page-maps e a leitura deles na web (ADR-024).
type Page = { question: string; crop: string; width: number; height: number; xHeight: number; blocks: any[] };
type Fragment = { file: string; sha256: string; width: number; height: number };
const json = (file: string) => JSON.parse(readFileSync(file, "utf8"));
const documents = readdirSync("data/page-maps").map(file => json(`data/page-maps/${file}`));
const byQuestion = (pages: Page[]) => [...Map.groupBy(pages, ({ question }) => question)];
const read = (page: Page) => readPageMap(page, page);

for (const { document, examSha256, pages } of documents as { document: string; examSha256: string; pages: Page[] }[]) {
  test(`${document}: cada mapa descreve um recorte versionado e é aceito pela web`, () => {
    const manifest = json(`data/question-crop-manifests/${document}.json`);
    const fragments = new Map<string, Fragment>(manifest.items.flatMap((item: any) => item.fragments).map((fragment: Fragment) => [fragment.sha256, fragment]));
    assert.equal(examSha256, manifest.examSha256);
    for (const page of pages) {
      const fragment = fragments.get(page.crop)!;
      const file = `data/question-crops/${document}/${fragment.file}`;
      assert.ok(existsSync(file) && createHash("sha256").update(readFileSync(file)).digest("hex") === page.crop, `${page.question}: recorte`);
      assert.deepEqual([page.width, page.height], [fragment.width, fragment.height]);
      assert.ok(read(page), `${page.question}: mapa`);
    }
  });

  test(`${document}: nada se perde entre o mapa e as tiras da folha`, () => {
    for (const page of pages) {
      const layout = read(page)!;
      const words = layout.blocks.reduce((sum, block) => sum + (block.kind === "paragraph" ? block.words.length : 0), 0);
      const reflowed = reflowedStrips(layout).flatMap(({ blocks }) => blocks);
      assert.equal(reflowed.reduce((sum, block) => sum + (block.kind === "paragraph" ? block.words.length : 0), 0), words, page.question);
      // A folha impressa é fatiada de alto a baixo, sem repetir nem pular um pedaço.
      const height = printedStrips(layout).flatMap(({ blocks }) => blocks).reduce((sum, block) => sum + (block.kind === "figure" ? block.width / block.ratio : 0), 0);
      const bottom = Math.max(...page.blocks.map(({ box }) => box[3]));
      const em = printedStrips(layout)[0].blocks[0] as { width: number };
      assert.ok(height / em.width * page.width >= bottom - 1, page.question);
    }
  });
}

test("ENADE 2021 Bacharelado: as cinco letras são localizadas nas 33 questões", () => {
  const { pages } = documents.find(({ document }) => document === "enade-2021-bacharelado-exam");
  const questions = byQuestion(pages);
  assert.equal(questions.length, 33);
  for (const [question, parts] of questions) assert.ok(locatesOptions(parts.map(part => read(part)!), 5), question);
});

test("ENADE 2021 Q27: o histograma fica inteiro, com o eixo girado, numa figura só", () => {
  const { pages } = documents.find(({ document }) => document === "enade-2021-bacharelado-exam");
  const [page] = pages.filter(({ question }: Page) => question === "Q27");
  const figures = page.blocks.filter(({ kind }: any) => kind === "figure");
  assert.equal(figures.length, 1);
  assert.ok(figures[0].box[3] - figures[0].box[1] > page.height / 3);
});

test("ENADE 2017 Q9: alternativas desenhadas lado a lado não têm letra localizada, e a questão usa o cartão", () => {
  const { pages } = documents.find(({ document }) => document === "enade-2017-bacharelado-exam");
  assert.equal(locatesOptions(pages.map((page: Page) => read(page)!), 5), false);
});

test("ENADE 2014: na alternativa que é uma figura, a caneta cai sobre a letra impressa nos dois formatos da folha", () => {
  const { pages } = documents.find(({ document }) => document === "enade-2014-bacharelado-exam");
  for (const page of pages as Page[]) {
    const layout = read(page)!;
    assert.ok(locatesOptions([layout], 5), page.question);
    for (const strips of [printedStrips(layout), reflowedStrips(layout)]) {
      for (const { option, blocks: [figure] } of strips.filter(({ option }) => option)) {
        assert.ok(figure.kind === "figure" && figure.bubble, `${page.question} ${option}`);
        const { box, bubble } = figure, width = box.right - box.left, height = box.bottom - box.top;
        const left = box.left + bubble.left / 100 * width, top = box.top + bubble.top / 100 * height;
        const found = [left, top, left + bubble.width / 100 * width, top + bubble.height / 100 * height].map(Math.round);
        assert.deepEqual(found, page.blocks.find(block => block.option === option).letter, `${page.question} ${option}`);
      }
    }
  }
});

const valid = () => ({
  width: 100, height: 60, xHeight: 8,
  blocks: [
    { kind: "heading", box: [0, 0, 50, 10] },
    { kind: "text", box: [0, 12, 90, 24], indent: 0, hanging: 0, words: [[0, 12, 40, 22, 20, 6], [46, 12, 90, 24, 20, 0]] },
    { kind: "figure", box: [10, 30, 90, 58], option: "A", letter: [10, 40, 18, 48] },
  ],
});
const change = (edit: (map: any) => void) => { const map = valid(); edit(map); return readPageMap(map, { width: 100, height: 60 }); };

test("o título impresso sai da folha recomposta e o espaço acima do texto é contado sem ele", () => {
  const { blocks } = change(() => {}) as PageLayout;
  assert.deepEqual(blocks.map(({ kind, before }) => [kind, before]), [["paragraph", 12], ["figure", 6]]);
});

test("um mapa com qualquer medida impossível é recusado inteiro", () => {
  const broken: Record<string, (map: any) => void> = {
    "outro recorte": map => { map.width = 101; },
    "sem altura de letra": map => { map.xHeight = 0; },
    "sem blocos": map => { map.blocks = []; },
    "bloco fora da página": map => { map.blocks[2].box[3] = 61; },
    "caixa invertida": map => { map.blocks[2].box = [90, 30, 10, 58]; },
    "tipo desconhecido": map => { map.blocks[2].kind = "html"; },
    "letra desconhecida": map => { map.blocks[2].option = "F"; },
    "letra impressa fora da página": map => { map.blocks[2].letter[2] = 101; },
    "letra impressa sem alternativa": map => { delete map.blocks[2].option; },
    "texto sem palavras": map => { map.blocks[1].words = []; },
    "palavra com texto no lugar de medida": map => { map.blocks[1].words[0][4] = "20"; },
    "palavra sem linha de base": map => { map.blocks[1].words[0].length = 4; },
  };
  for (const [name, edit] of Object.entries(broken)) assert.equal(change(edit), null, name);
  for (const value of [null, "", [], {}, { width: 100, height: 60 }]) assert.equal(readPageMap(value, { width: 100, height: 60 }), null);
});
