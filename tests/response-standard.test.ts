import { test } from "node:test";
import assert from "node:assert/strict";
import { matchStandards, parseCriteria, standardBlocks } from "../scripts/lib/response-standard.mjs";

// Textos TEST ONLY no formato dos enunciados do Inep.
test("evaluation items are read from the prompt values, or the whole question counts as one item", () => {
  assert.deepEqual(parseCriteria("Faça o que se pede.\na) Explique X. (valor: 5,0 pontos)\nb) Proponha Y.\n(valor: 5,0 pontos)"), [
    { label: "a", points: 5 },
    { label: "b", points: 5 },
  ]);
  assert.deepEqual(parseCriteria("Discorra sobre TEST ONLY. (valor: 10,0 pontos)"), [{ label: null, points: 10 }]);
  assert.deepEqual(parseCriteria("Sem valor indicado"), [{ label: null, points: 10 }]);
  // 2011 escreve "(valor = 2,0 pontos)" em um item e "(valor: 8,0 pontos)" no outro.
  assert.deepEqual(parseCriteria("a) descreva TEST ONLY (valor = 2,0 pontos)\nb) escreva TEST ONLY (valor: 8,0 pontos)."), [
    { label: "a", points: 2 },
    { label: "b", points: 8 },
  ]);
});

test("response standard blocks match by heading number, else by order only when the count agrees", () => {
  const box = (page: number) => [{ page, x0: 0, y0: 0, x1: 10, y1: 10 }];
  const numbered = [{ number: 4, boxes: box(1) }, { number: 3, boxes: box(2) }];
  assert.deepEqual([...matchStandards(numbered, [3, 4]).keys()].sort(), [3, 4]);
  const ordered = [{ number: null, boxes: box(1) }, { number: null, boxes: box(2) }];
  assert.equal(matchStandards(ordered, [1, 2]).get(2)![0].page, 2);
  assert.equal(matchStandards(ordered, [1, 2, 3]).size, 0); // contagem diferente: ninguém adivinha
});

test("standardBlocks recognizes PADRÃO RESPOSTA without DE and stops before new course section headers", () => {
  const word = (text: string, xMin: number, yMin: number) => ({
    text, xMin, yMin, xMax: xMin + text.length * 6, yMax: yMin + 12,
  });
  const pages = [
    {
      width: 600,
      height: 800,
      words: [
        word("QUESTÃO", 36, 60), word("DISCURSIVA", 90, 60), word("02", 160, 60),
        word("PADRÃO", 36, 120), word("RESPOSTA", 90, 120),
        word("Resposta", 36, 150), word("esperada.", 90, 150),
        word("TECNOLOGIA", 36, 230), word("EM", 110, 230), word("REDES", 130, 230),
        word("DE", 170, 230), word("COMPUTADORES", 190, 230),
      ],
    },
  ];
  const blocks = standardBlocks(pages);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].number, 2);
  assert.ok(blocks[0].boxes[0].y1 < 250);
});
