import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { optionNotesEnabled, readOptionNotes } from "../apps/api/src/option-notes-sample.js";

// Notas de amostra do protótipo da Mesa de prova (ADR-024).
const DIRECTORY = "data/option-notes-sample";
const json = (file: string) => JSON.parse(readFileSync(file, "utf8"));

test("a amostra nunca sai em produção, mesmo com a variável ligada", () => {
  assert.equal(optionNotesEnabled({ NODE_ENV: "production", OPTION_NOTES_SAMPLE: "1" }), false);
  assert.equal(optionNotesEnabled({ NODE_ENV: "test" }), false);
  assert.equal(optionNotesEnabled({ NODE_ENV: "test", OPTION_NOTES_SAMPLE: "1" }), true);
  assert.ok(readFileSync(".dockerignore", "utf8").split("\n").includes(DIRECTORY), "a pasta fica fora da imagem Docker");
});

test("cada nota explica uma alternativa errada e se apresenta como amostra", () => {
  const files = readdirSync(DIRECTORY).map(file => ({ file, sample: json(`${DIRECTORY}/${file}`) }));
  assert.equal(files.flatMap(({ sample }) => sample.items).length, 5);
  for (const { file, sample: { examSha256, credit, items } } of files) {
    assert.match(credit, /amostra/i);
    const { examSha256: exam, items: questions } = json(`data/question-crop-manifests/${file}`);
    assert.equal(examSha256, exam);
    for (const { question, notes } of items) {
      assert.ok(questions.some(({ key }: { key: string }) => key === `Q${question}`), `Q${question}`);
      assert.equal(Object.keys(notes).length, 4, `Q${question}: quatro erradas`);
      assert.ok(Object.values<string>(notes).every(note => note.trim().length > 40), `Q${question}`);
    }
  }
});

test("as notas são achadas pela prova e pelo número, e uma pasta ausente não quebra a API", () => {
  const [{ examSha256, items: [first] }] = readdirSync(DIRECTORY).map(file => json(`${DIRECTORY}/${file}`));
  assert.deepEqual(readOptionNotes(DIRECTORY).get(`${examSha256}:${first.question}`)?.byLetter, first.notes);
  assert.equal(readOptionNotes("data/nao-existe").size, 0);
});
