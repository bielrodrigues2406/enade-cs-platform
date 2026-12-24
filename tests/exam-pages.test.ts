import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { bookletView, readBookletStore } from "../apps/api/src/exam-booklets.js";
import type { PublicEdition } from "../apps/api/src/public-catalog.js";
import { printedQuestions } from "../scripts/lib/exam-pages.mjs";
import { publishedExams } from "../scripts/lib/published-reviews.mjs";

// Páginas do caderno (ADR-025), sem banco: a posição das questões e das letras
// na página e a integridade do que está no repositório.

test("areas and letters become fractions of the printed page", () => {
  const fragment = (page: number, sha256: string) => ({ page, sha256, box: { x0: 100, y0: 200, x1: 300, y1: 400 } });
  const manifest = {
    renderer: { pages: [{ page: 1, width: 400, height: 800 }, { page: 2, width: 400, height: 800 }] },
    items: [
      { number: 1, kind: "DISCURSIVE", fragments: [fragment(1, "d")] },
      { number: 1, kind: "OBJECTIVE", fragments: [fragment(1, "a"), fragment(2, "b")] },
    ],
  };
  const blocks = [
    { kind: "text", words: [[0, 0, 10, 10]] },
    { kind: "text", option: "A", words: [[0, 500, 50, 550, 545, 9], [60, 500, 90, 550, 545, 9]] },
    { kind: "text", option: "A", words: [[60, 560, 90, 600, 595, 9]] },
    { kind: "figure", option: "B", letter: [0, 750, 50, 800] },
  ];
  const [question, ...others] = printedQuestions(manifest, { pages: [{ crop: "b", width: 1000, height: 1000, blocks }] });
  assert.deepEqual(others, [], "a discursiva não entra");
  assert.deepEqual(question.areas, [{ page: 1, box: [0.25, 0.25, 0.5, 0.25] }, { page: 2, box: [0.25, 0.25, 0.5, 0.25] }]);
  assert.deepEqual(question.letters, {
    A: { page: 2, box: [0.25, 0.375, 0.025, 0.0125] }, B: { page: 2, box: [0.25, 0.4375, 0.025, 0.0125] },
  });
});

test("every booklet belongs to a published exam, with intact pages and all letters of its questions", async () => {
  const published = await publishedExams();
  const { byExam, pages } = await readBookletStore("data/exam-pages");
  assert.ok(byExam.size);
  for (const [sha256, { file }] of pages) assert.equal(createHash("sha256").update(readFileSync(file)).digest("hex"), sha256, file);
  for (const booklet of byExam.values()) {
    const { document } = booklet as unknown as { document: string };
    assert.ok(published.has(document), document);
    const maps = JSON.parse(readFileSync(join("data/page-maps", `${document}.json`), "utf8")) as { pages: { question: string }[] };
    const mapped = new Set(maps.pages.map(({ question }) => Number(question.slice(1))));
    for (const { number, letters, areas } of booklet.questions) {
      assert.ok(areas.every(({ page }) => page > 1 && page <= booklet.pages.length), `${document} Q${number}`);
      if (mapped.has(number)) assert.equal(Object.keys(letters).join(""), "ABCDE", `${document} Q${number}`);
    }
  }
});

test("only published questions get an address, and without a folder there is no booklet", async () => {
  const place = { page: 2, box: [0, 0, 1, 1] as [number, number, number, number] };
  const manifest = {
    examSha256: "e".repeat(64), width: 10, height: 20, pages: [{ file: "01.webp", sha256: "a".repeat(64) }],
    questions: [1, 2].map((number) => ({ number, areas: [place], letters: {} })),
  };
  const edition = { questions: [{ number: 2, path: "/p/q2", subject: null, topic: "Redes" }] } as unknown as PublicEdition;
  assert.deepEqual(bookletView(manifest, edition), {
    width: 10, height: 20, pages: [`/api/exam-pages/${"a".repeat(64)}.webp`],
    questions: [{ number: 2, areas: [place], letters: {}, path: "/p/q2", subject: "Redes" }],
  });
  assert.equal((await readBookletStore("data/nao-existe")).byExam.size, 0);
});
