import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { answerKeyFrom, loadKeyTranscription } from "../scripts/lib/answer-key-transcription.mjs";
import { parsePoscompAnswerKey } from "../scripts/lib/poscomp-extraction.mjs";

// Gabarito só em imagem: transcrição visual versionada, usada pelo extrator só
// quando o PDF não tem texto (docs/POSCOMP-INVENTORY.md §5.2). Documento e
// leituras sintéticos são TEST ONLY; o último teste confere o arquivo real.
const keyDoc = { id: "test-only-poscomp-answer-key", sha256: "a".repeat(64), pageCount: 1 };
const grid = (row: string) => ["Gabaritos Definitivos", "1 - Mestrado/Doutorado", row, "2 - Autoavaliação", row];
const reading = (harness: string, row = "01 - D   02 - *   03 - A") =>
  ({ reader: `test-only-${harness}`, harness, date: "2026-12-03", lines: grid(row) });
const transcription = (content: Record<string, unknown> = {}) => ({
  file: "data/answer-key-transcriptions/test-only-poscomp-answer-key.json",
  sha256: "b".repeat(64),
  content: { schemaVersion: 1, document: keyDoc.id, sha256: keyDoc.sha256, page: 1,
    readings: [reading("harness-one"), reading("harness-two")], ...content },
});
const read = (keyText: string, given: ReturnType<typeof transcription> | null) =>
  answerKeyFrom({ keyDoc, keyText, transcription: given, readKey: parsePoscompAnswerKey });

test("a key with text is read from the PDF text, page by page", () => {
  const key = read("Gabarito Definitivo\n01 - D   02 - *\f03 - A", null);
  assert.deepEqual([...key.answers], [["Q1", "D"], ["Q2", "ANULADA"], ["Q3", "A"]]);
  assert.equal(key.definitive, true);
  assert.deepEqual([...key.pages], [["Q1", 1], ["Q2", 1], ["Q3", 2]]);
  assert.equal(key.transcription, null);
});

test("an image-only key without a transcription yields no answers", () => {
  const key = read("\f", null);
  assert.equal(key.answers.size, 0);
  assert.equal(key.definitive, false);
  assert.equal(key.transcription, null);
});

test("agreeing readings from two harnesses give the answers, the page and the provenance", () => {
  const key = read("\f", transcription());
  assert.deepEqual([...key.answers], [["Q1", "D"], ["Q2", "ANULADA"], ["Q3", "A"]]);
  assert.equal(key.definitive, true);
  assert.deepEqual([...key.pages], [["Q1", 1], ["Q2", 1], ["Q3", 1]]);
  assert.deepEqual(key.transcription, {
    method: "VISUAL_TRANSCRIPTION",
    file: "data/answer-key-transcriptions/test-only-poscomp-answer-key.json",
    sha256: "b".repeat(64),
    readers: [
      { reader: "test-only-harness-one", harness: "harness-one", date: "2026-12-03" },
      { reader: "test-only-harness-two", harness: "harness-two", date: "2026-12-03" },
    ],
  });
});

test("the PDF text prevails: a transcription for a key with text is an error", () => {
  assert.throws(() => read("01 - D", transcription()), /tem texto, que prevalece/);
});

test("a transcription must belong to the catalog file and to one of its pages", () => {
  assert.throws(() => read("\f", transcription({ sha256: "c".repeat(64) })), /não transcreve o arquivo/);
  assert.throws(() => read("\f", transcription({ document: "test-only-other-key" })), /não transcreve o arquivo/);
  assert.throws(() => read("\f", transcription({ schemaVersion: 2 })), /não transcreve o arquivo/);
  assert.throws(() => read("\f", transcription({ page: 2 })), /página da transcrição/);
});

test("a transcription needs two complete readings from different harnesses that agree", () => {
  const independent = /duas leituras independentes/;
  assert.throws(() => read("\f", transcription({ readings: [reading("harness-one")] })), independent);
  assert.throws(() => read("\f", transcription({ readings: [reading("harness-one"), reading("harness-one")] })), independent);
  assert.throws(() => read("\f", transcription({ readings: [reading("harness-one"), { ...reading("harness-two"), date: "" }] })), independent);
  assert.throws(() => read("\f", transcription({ readings: [reading("harness-one"), reading("harness-two", "01 - D   02 - *   03 - B")] })), /divergem/);
  assert.throws(() => read("\f", transcription({ readings: [reading("harness-one", ""), reading("harness-two", "")] })), /não tem respostas/);
  // A cópia da Autoavaliação dentro de uma leitura também precisa repetir a grade.
  const copied = { ...reading("harness-two"), lines: [...grid("01 - D   02 - *   03 - A").slice(0, 4), "01 - D   02 - *   03 - C"] };
  assert.throws(() => read("\f", transcription({ readings: [reading("harness-one"), copied] })), /Autoavaliação difere/);
});

test("the committed 2025 transcription matches the catalog and the inventory table", async () => {
  const catalog = JSON.parse(readFileSync("data/poscomp-sources.json", "utf8"));
  const doc = catalog.documents.find((d: { id: string }) => d.id === "poscomp-2025-answer-key");
  assert.equal(doc.textLayer, "IMAGE_ONLY");
  const loaded = await loadKeyTranscription(doc);
  assert.ok(loaded);
  const key = answerKeyFrom({ keyDoc: doc, keyText: "\f", transcription: loaded, readKey: parsePoscompAnswerKey });
  assert.equal(key.answers.size, 70);
  assert.equal(key.definitive, true);
  assert.deepEqual([...key.answers].filter(([, answer]) => answer === "ANULADA").map(([k]) => Number(k.slice(1))), doc.annulled);
  assert.deepEqual(new Set(key.pages.values()), new Set([1]));
  assert.deepEqual(key.transcription?.readers.map((r) => r.harness), ["antigravity", "claude-code"]);
  const inventory = readFileSync("docs/POSCOMP-INVENTORY.md", "utf8").split("### 5.2")[1].split("\n---\n")[0];
  const table = [...inventory.matchAll(/(\d{2})-([A-E*])/g)].map(([, n, a]) => [`Q${Number(n)}`, a === "*" ? "ANULADA" : a]);
  assert.deepEqual([...key.answers], table);
  // Sem transcrição registrada, nada é carregado; id fora do padrão é recusado.
  assert.equal(await loadKeyTranscription({ id: "poscomp-2024-answer-key" }), null);
  await assert.rejects(loadKeyTranscription({ id: "../official-sources" }), /Id de gabarito inválido/);
});
