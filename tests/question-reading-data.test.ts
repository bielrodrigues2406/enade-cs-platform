import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parsePageGeometry } from "../apps/api/src/assisted-publication-validation.js";
import { parseReading } from "../apps/api/src/question-reading.js";
import { READING_FOLDERS, readingReviewFiles } from "../scripts/lib/publish-reading.js";

// As leituras commitadas (ADR-021) precisam passar no validador da publicação
// e bater com as figuras da pasta. Uma edição à mão sem `npm run crop:readings`
// aparece aqui, antes da conferência e do bootstrap do deploy.
const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const readJson = (file: string) => JSON.parse(readFileSync(file, "utf8"));
const readings = readdirSync(READING_FOLDERS.readings).filter((name) => name.endsWith(".json"));

test("every committed reading passes the publication validator and matches its figure files", () => {
  assert.ok(readings.length > 0);
  for (const name of readings) {
    const document = path.basename(name, ".json");
    const manifest = readJson(path.join(READING_FOLDERS.manifests, name));
    const pages = parsePageGeometry(manifest.renderer, manifest.renderer.pages.length);
    const reading = parseReading(readJson(path.join(READING_FOLDERS.readings, name)), pages);
    assert.equal(reading.document, document);
    assert.equal(reading.examSha256, manifest.examSha256, `${name}: leitura e manifesto de provas diferentes`);

    const folder = path.join(READING_FOLDERS.figures, document);
    const figures = [...reading.items.values()].flatMap((item) => item.figures);
    for (const figure of figures) {
      const bytes = readFileSync(path.join(folder, figure.file));
      assert.equal(bytes.length, figure.byteSize, `${document}/${figure.file}: tamanho`);
      assert.equal(sha256(bytes), figure.sha256, `${document}/${figure.file}: SHA-256`);
    }
    const unused = (existsSync(folder) ? readdirSync(folder) : []).filter((file) => !figures.some((f) => f.file === file));
    assert.deepEqual(unused, [], `${document}: figuras fora da leitura`);
  }
});

test("every released reading review was made on the committed reading", async () => {
  for (const file of await readingReviewFiles()) {
    const review = readJson(file);
    const reading = readFileSync(path.join(READING_FOLDERS.readings, `${review.document}.json`));
    assert.equal(review.readingSha256, sha256(reading), `${file}: conferência feita sobre outra versão da leitura`);
  }
});
