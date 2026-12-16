import { strict as assert } from "node:assert";
import { test } from "node:test";
import { publicExplanationCredit } from "../apps/api/src/public-explanation-credit.js";

test("preserva o crédito editorial e informa a revisão sem exibir identificadores internos", () => {
  assert.equal(publicExplanationCredit("Explicação gerada por IA (agente-a) e conferida por agente (agente-b); sem revisão humana"),
    "Explicação gerada e conferida por IA, sem revisão humana.");
  assert.equal(publicExplanationCredit("Explicação gerada por IA (agente-a), sem revisão humana"),
    "Explicação gerada por IA, sem revisão humana.");
  assert.equal(publicExplanationCredit("Equipe (revisão técnica)"), "Equipe (revisão técnica)");
  assert.equal(publicExplanationCredit(null), null);
});
