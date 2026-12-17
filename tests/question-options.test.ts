import { test } from "node:test";
import assert from "node:assert/strict";
import { compareWording, compareValues, hasOptionText, optionLetter } from "../apps/web/src/question-options";

test("letra por posição e nenhuma transcrição parcial na folha", () => {
  assert.equal(optionLetter(2), "C");
  const options = [{ text: "73 61" }, { text: "112" }];
  assert.equal(hasOptionText({ presentation: "IMAGE", options }), false);
  assert.equal(hasOptionText({ options }), true);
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

test("a comparação destaca diferenças literais e preserva espaços, acentos e sinais", () => {
  const diff = compareWording("I, II e III.", "I, II e IV.");
  assert.equal(diff?.left.change, "III.");
  assert.equal(diff?.right.change, "IV.");
  assert.equal(compareWording("a", "b"), null);
  assert.equal(compareWording("iguais", "iguais"), null);
  const text = "um café  <b> & chá";
  assert.equal(Object.values(compareWording(text, "um café  novo & chá")!.left).join(""), text);
});
