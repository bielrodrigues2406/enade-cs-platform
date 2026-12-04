import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCurationContent } from "../apps/api/src/curation-validation.js";

const VALID_UUID_A = "11111111-1111-4111-8111-111111111111";
const VALID_UUID_B = "22222222-2222-4222-8222-222222222222";

function basePayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    title: "Questão de teste sobre grafos",
    topic: "Algoritmos",
    prompt: "Considere um grafo conexo com n vértices e n - 1 arestas.",
    authorCredit: "Prof. Ana",
    explanation: "Uma árvore com n vértices possui exatamente n - 1 arestas.",
    correctOptionId: "A",
    options: [
      { id: "A", text: "É sempre uma árvore." },
      { id: "B", text: "Possui ao menos um ciclo." },
    ],
    ...overrides,
  };
}

test("parseCurationContent accepts valid AUTHOR_CREATED payloads and defaults explanationCredit", () => {
  const defaulted = parseCurationContent(basePayload());
  assert.equal(defaulted.origin, "AUTHOR_CREATED");
  assert.equal(defaulted.provenance, null);
  assert.equal(defaulted.authorCredit, "Prof. Ana");
  assert.equal(defaulted.explanationCredit, "Prof. Ana");

  const explicit = parseCurationContent(basePayload({ explanationCredit: "Revisor Bruno" }));
  assert.equal(explicit.explanationCredit, "Revisor Bruno");
});

test("parseCurationContent accepts valid OFFICIAL payloads and clears client authorCredit", () => {
  const parsed = parseCurationContent(
    basePayload({
      origin: "OFFICIAL",
      authorCredit: "Inep",
      explanationCredit: "Comentário editorial CadernoCC",
      provenance: {
        examSourceId: VALID_UUID_A,
        keySourceId: VALID_UUID_B,
        page: 5,
        keyPage: 1,
        questionNumber: 12,
      },
    }),
  );
  assert.equal(parsed.origin, "OFFICIAL");
  assert.equal(parsed.authorCredit, "");
  assert.equal(parsed.explanationCredit, "Comentário editorial CadernoCC");
  assert.deepEqual(parsed.provenance, {
    examSourceId: VALID_UUID_A,
    keySourceId: VALID_UUID_B,
    page: 5,
    keyPage: 1,
    questionNumber: 12,
  });
});

test("parseCurationContent rejects invalid origin, provenance and option shapes", () => {
  assert.throws(() => parseCurationContent(basePayload({ origin: "AI_GENERATED" })), /Origem inválida/);
  assert.throws(
    () =>
      parseCurationContent(
        basePayload({
          provenance: { examSourceId: VALID_UUID_A, keySourceId: VALID_UUID_B, page: 1, keyPage: 1, questionNumber: 1 },
        }),
      ),
    /procedência oficial/,
  );
  assert.throws(
    () =>
      parseCurationContent(
        basePayload({
          origin: "OFFICIAL",
          explanationCredit: "Editorial",
          provenance: { examSourceId: "bad-uuid", keySourceId: VALID_UUID_B, page: 1, keyPage: 1, questionNumber: 1 },
        }),
      ),
    /fontes, páginas/,
  );
  assert.throws(
    () =>
      parseCurationContent(
        basePayload({
          origin: "OFFICIAL",
          explanationCredit: "Editorial",
          provenance: { examSourceId: VALID_UUID_A, keySourceId: VALID_UUID_B, page: 0, keyPage: 1, questionNumber: 1 },
        }),
      ),
    /fontes, páginas/,
  );
  assert.throws(
    () => parseCurationContent(basePayload({ options: [{ id: "A", text: "Única" }] })),
    /2 a 5 alternativas/,
  );
  assert.throws(
    () =>
      parseCurationContent(
        basePayload({
          options: [
            { id: "A!", text: "Opção 1" },
            { id: "B", text: "Opção 2" },
          ],
          correctOptionId: "B",
        }),
      ),
    /Identificador de alternativa inválido/,
  );
  assert.throws(
    () =>
      parseCurationContent(
        basePayload({
          options: [
            { id: "A", text: "Opção 1" },
            { id: "A", text: "Opção 2" },
          ],
        }),
      ),
    /Alternativas repetidas/,
  );
  assert.throws(
    () => parseCurationContent(basePayload({ correctOptionId: "C" })),
    /gabarito incompatível/,
  );
});
