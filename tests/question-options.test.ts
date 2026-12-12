import { test } from "node:test";
import assert from "node:assert/strict";
import { compareValues, hasOptionText, optionLetter } from "../apps/web/src/question-options";

test("letra por posição e nenhuma transcrição parcial na folha", () => {
  assert.equal(optionLetter(2), "C");
  assert.equal(hasOptionText({ options: [{ text: "uma" }, { text: " " }] }), false);
});

test("só compara números nos pares com mesmas chaves na mesma ordem", () => {
  assert.deepEqual(compareValues("A: -1 B: 9", "A: 2 B: 9")?.map(c => c.different), [true, false]);
  for (const left of ["A: -1", "B: 9 A: 1", "A: 1 A: 2", "A: 1 B: 2.", "A: 1 B: 2 <img>"]) {
    assert.equal(compareValues(left, "A: 1 B: 2"), null);
  }
});

test("D26 mantém o comentário bloqueado para o ENEM", async () => {
  const { allowsExplanation } = await import("../apps/api/src/exam-families");
  assert.equal(allowsExplanation("ENEM"), false);
  assert.equal(allowsExplanation("ENADE"), true);
});
