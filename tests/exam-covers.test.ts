import { test } from "node:test";
import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readCoverStore } from "../apps/api/src/exam-covers.js";
import { publishedExams } from "../scripts/lib/published-reviews.mjs";

// Capas das provas sem banco: cada prova publicada tem a sua em data/exam-covers,
// conferida com o manifesto e com o PDF do inventário, e uma imagem adulterada
// não é servida. Prova só extraída, sem conferência publicada, não precisa de capa.
// A rota e o mapa do acervo ficam em public-pages.test.ts.

type Manifest = { covers: { document: string; pdfSha256: string; titlePage: boolean; images: { file: string; width: number }[] }[] };

const manifest = JSON.parse(readFileSync("data/exam-covers/manifest.json", "utf8")) as Manifest;
const inventory = JSON.parse(readFileSync("data/study-analysis/inventory.json", "utf8")) as
  { editions: { document: string; sha256: string }[] };

test("every published edition has a committed cover of its own official PDF, in two widths", async () => {
  const published = await publishedExams();
  const editions = inventory.editions.filter((edition) => published.has(edition.document));
  assert.equal(editions.length, published.size, "toda prova publicada está no inventário");
  assert.deepEqual(manifest.covers.map((cover) => cover.document), editions.map((edition) => edition.document));
  for (const cover of manifest.covers) {
    assert.equal(cover.pdfSha256, editions.find((edition) => edition.document === cover.document)!.sha256, cover.document);
    assert.deepEqual(cover.images.map((image) => image.width), [300, 600], cover.document);
  }
  assert.deepEqual(manifest.covers.filter((cover) => !cover.titlePage).map((cover) => cover.document), ["poscomp-2026-exam"],
    "só o POSCOMP 2026 começa na questão 1");
  const store = await readCoverStore("data/exam-covers");
  assert.equal(store.byExam.size, manifest.covers.length);
  assert.equal(store.images.size, manifest.covers.length * 2, "cada imagem conferida pelo hash");
});

test("a cover whose bytes differ from the manifest stops the reading; no manifest means no covers", async () => {
  const directory = mkdtempSync(join(tmpdir(), "exam-covers-"));
  try {
    assert.equal((await readCoverStore(directory)).byExam.size, 0);
    const [cover] = manifest.covers;
    writeFileSync(join(directory, "manifest.json"), JSON.stringify({ covers: [cover] }));
    for (const image of cover.images) copyFileSync(join("data/exam-covers", image.file), join(directory, image.file));
    assert.equal((await readCoverStore(directory)).byExam.size, 1);
    writeFileSync(join(directory, cover.images[0].file), "TEST ONLY adulterada");
    await assert.rejects(readCoverStore(directory), /não confere com o manifesto/);
  } finally { rmSync(directory, { recursive: true, force: true }); }
});
