import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  buildPublishedContent,
  chooseExplanation,
  HARNESS_REQUIRED_FROM,
  parseCropFragments,
  parseReview,
  resolveKeyFinality,
  validateItemProvenance,
  type ApprovedVerdict,
} from "../apps/api/src/assisted-publication-validation.js";
import { examFamily } from "../apps/api/src/exam-families.js";
import type { CatalogDocument } from "../apps/api/src/source-catalog.js";

const SHA_A = "a".repeat(64);
const SHA_B = "b".repeat(64);
const SHA_C = "c".repeat(64);

function sampleReview(overrides: Record<string, unknown> = {}) {
  return {
    document: "poscomp-2024-exam",
    examSha256: SHA_A,
    cropsManifestSha256: SHA_B,
    reviewer: "antigravity-review",
    extractor: "claude-extract",
    explainer: "claude-explain",
    harness: {
      extractor: "claude-code",
      explainer: "claude-code",
      reviewer: "antigravity",
    },
    reviewedAt: "2026-12-03T18:00:00Z",
    items: [
      {
        key: "Q1",
        verdict: "APPROVED",
        fragments: [SHA_C],
        answer: "B",
        optionCount: 5,
        area: "Algoritmos",
        subject: "Grafos",
        notes: "Conferido no recorte.",
        studentNote: "Observação ao estudante.",
        explanation: "Explicação conferida.",
        explanationCheck: "OK",
      },
      {
        key: "Q2",
        verdict: "BLOCKED",
        reason: "Recorte cortado na borda.",
      },
    ],
    ...overrides,
  };
}

test("parseReview devolve união discriminada limpa e aceita conferência válida com harness", () => {
  const parsed = parseReview(sampleReview());
  assert.equal(parsed.document, "poscomp-2024-exam");
  assert.equal(parsed.items.length, 2);
  assert.equal(parsed.items[0].verdict, "APPROVED");
  if (parsed.items[0].verdict === "APPROVED") {
    assert.equal(parsed.items[0].answer, "B");
    assert.equal(parsed.items[0].explanation, "Explicação conferida.");
    assert.equal(parsed.items[0].explanationRejected, false);
  }
  assert.equal(parsed.items[1].verdict, "BLOCKED");
  if (parsed.items[1].verdict === "BLOCKED") {
    assert.equal(parsed.items[1].reason, "Recorte cortado na borda.");
  }
});

test("parseReview aplica separação de papéis (ADR-010/D11) e regra de harness a partir de HARNESS_REQUIRED_FROM", () => {
  // Antes da data de corte, harness é opcional.
  const legacy = sampleReview({ reviewedAt: "2026-11-30T12:00:00Z", harness: undefined });
  assert.equal(parseReview(legacy).items.length, 2);

  // Na data de corte ou depois, harness é obrigatório.
  const missingHarness = sampleReview({ reviewedAt: HARNESS_REQUIRED_FROM, harness: undefined });
  assert.throws(() => parseReview(missingHarness), /harness de cada papel/);

  // Mesmo harness entre conferente e extrator ou explicador falha.
  const sameHarness = sampleReview({
    harness: { extractor: "claude-code", explainer: "claude-code", reviewer: "claude-code" },
  });
  assert.throws(() => parseReview(sameHarness), /harness diferente/);

  // Mesmo agente em papéis diferentes falha (ADR-010 / D11).
  assert.throws(
    () => parseReview(sampleReview({ reviewer: "claude-extract" })),
    /não pode conferir a própria extração/,
  );
  assert.throws(
    () => parseReview(sampleReview({ explainer: "claude-extract" })),
    /não pode conferir a própria explicação nem ser o extrator/,
  );

  // Alternativa fora da contagem (4 alternativas, gabarito E) falha.
  const invalidAnswer = sampleReview({
    items: [{
      key: "Q1", verdict: "APPROVED", fragments: [SHA_C], answer: "E", optionCount: 4, area: "Algoritmos",
    }],
  });
  assert.throws(() => parseReview(invalidAnswer), /fora das alternativas/);
});

test("chooseExplanation respeita D11: recusa explícita bloqueia fallback de análise anterior", () => {
  const baseVerdict: ApprovedVerdict = {
    key: "Q1",
    verdict: "APPROVED",
    fragments: [SHA_C],
    answer: "A",
    optionCount: 5,
    area: "Algoritmos",
    subject: null,
    notes: "",
    studentNote: null,
    explanation: null,
    explanationRejected: true,
  };
  const previous = { explanation: "Texto antigo", author: "codex-old" };
  const agents = { explainer: "claude-exp", reviewer: "antigravity-rev" };

  assert.equal(chooseExplanation(baseVerdict, agents, previous), null);
  assert.deepEqual(chooseExplanation({ ...baseVerdict, explanationRejected: false }, agents, previous), {
    explanation: "Texto antigo",
    credit: "Explicação gerada por IA (codex-old), sem revisão humana",
  });
  assert.deepEqual(
    chooseExplanation({ ...baseVerdict, explanation: "Nova", explanationRejected: false }, agents, previous),
    {
      explanation: "Nova",
      credit: "Explicação gerada por IA (claude-exp) e conferida por agente (antigravity-rev); sem revisão humana",
    },
  );
});

test("parseCropFragments valida dimensões em pixels (200 DPI), limites de página e duplicidade", () => {
  const pages = [{ width: 595, height: 842 }];
  // Caixa 100x50 pt a 200 DPI = round(277.78) x round(138.89) = 278 x 139 px
  const validFrag = {
    file: "Q1-1.webp",
    page: 1,
    box: { x0: 10, y0: 20, x1: 110, y1: 70 },
    sha256: SHA_C,
    width: 278,
    height: 139,
    byteSize: 1024,
  };
  const parsed = parseCropFragments({ fragments: [validFrag] }, "Q1", pages);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].file, "Q1-1.webp");

  // Pixels divergentes da caixa (> 2 px) falham.
  assert.throws(
    () => parseCropFragments({ fragments: [{ ...validFrag, width: 320 }] }, "Q1", pages),
    /incompatível com os pixels/,
  );

  // Fragmento repetido na mesma caixa falha.
  assert.throws(
    () => parseCropFragments({ fragments: [validFrag, { ...validFrag, file: "Q1-2.webp" }] }, "Q1", pages),
    /fragmento repetido/,
  );
});

test("validateItemProvenance valida vínculo de catálogo, PND, Licenciatura e quantidade de alternativas", () => {
  const exam: CatalogDocument & { sha256: string } = {
    id: "pnd-2025-computacao-pv-4",
    family: "PND",
    course: "computacao",
    year: 2025,
    kind: "EXAM",
    area: "Computação",
    modality: "DOCENTE",
    officialUrl: "https://download.inep.gov.br/pnd/2025.pdf",
    sha256: SHA_A,
  };
  const matchingKey: CatalogDocument = {
    id: "pnd-2025-computacao-gb-4",
    family: "PND",
    course: "computacao",
    year: 2025,
    kind: "ANSWER_KEY",
    area: "Computação",
    modality: "DOCENTE",
    officialUrl: "https://download.inep.gov.br/pnd/2025-gb.pdf",
    sha256: SHA_B,
  };
  const wrongTypeKey: CatalogDocument = { ...matchingKey, id: "pnd-2025-computacao-gb-2", sha256: SHA_C };
  const catalog = new Map<string, CatalogDocument>([
    [exam.id, exam],
    [matchingKey.id, matchingKey],
    [wrongTypeKey.id, wrongTypeKey],
  ]);
  const verdict: ApprovedVerdict = {
    key: "Q1", verdict: "APPROVED", fragments: [SHA_C], answer: "A", optionCount: 4,
    area: "Algoritmos", subject: null, notes: "", studentNote: null, explanation: null, explanationRejected: false,
  };
  const item = {
    source: {
      examId: exam.id, examSha256: exam.sha256,
      answerKeyId: matchingKey.id, answerKeySha256: matchingKey.sha256,
      answerKeyDefinitive: true, answerKeyPage: 1,
    },
  };

  const ok = validateItemProvenance(item, verdict, exam, catalog, 4, null);
  assert.equal(ok.ok, true);

  const badBlueprint = validateItemProvenance(item, verdict, exam, catalog, 5, null);
  assert.equal(badBlueprint.ok, false);
  if (!badBlueprint.ok) assert.match(badBlueprint.reason, /quantidade de alternativas/);

  const badPndType = validateItemProvenance(
    { source: { ...item.source, answerKeyId: wrongTypeKey.id, answerKeySha256: wrongTypeKey.sha256 } },
    verdict, exam, catalog, 4, null,
  );
  assert.equal(badPndType.ok, false);
  if (!badPndType.ok) assert.match(badPndType.reason, /tipo do gabarito PND/);
});

test("buildPublishedContent preserva a ordem canônica dos campos no assisted_digest", () => {
  const exam: CatalogDocument = {
    id: "poscomp-2026-exam", family: "POSCOMP", course: "computacao", year: 2026,
    kind: "EXAM", area: "Computação", modality: "POS_GRADUACAO",
    officialUrl: "https://www.sbc.org.br/wp-content/uploads/2026/09/prova.pdf", sha256: SHA_A,
  };
  const verdict: ApprovedVerdict = {
    key: "Q1", verdict: "APPROVED", fragments: [SHA_C], answer: "D", optionCount: 4,
    area: "Matemática", subject: "Álgebra Linear", notes: "ok", studentNote: null,
    explanation: "Determinante -2.", explanationRejected: false,
  };
  const { content, contentDigest } = buildPublishedContent({
    family: examFamily("POSCOMP"),
    exam,
    item: { number: 1, prompt: "Calcule o determinante.", options: [{ letter: "D", text: "-2" }] },
    verdict,
    review: { explainer: "antigravity", reviewer: "claude" },
    previousExplanation: undefined,
    images: [{ sha256: SHA_C, page: 1, box: { x0: 1, y0: 2, x1: 3, y1: 4 } }],
    keySourceId: "key-uuid",
    keyPage: 1,
  });

  // A ordem das chaves do objeto entra diretamente em JSON.stringify() para assisted_digest.
  assert.deepEqual(Object.keys(content), [
    "title", "topic", "subject", "reviewNote", "prompt", "options",
    "correctOptionId", "explanation", "explanationCredit", "images", "keySource", "keyPage",
  ]);
  assert.equal(content.title, "POSCOMP 2026 · Questão 1");
  assert.equal(content.options.length, 4);
  assert.equal(contentDigest, createHash("sha256").update(JSON.stringify(content)).digest("hex"));
  assert.equal(resolveKeyFinality(exam, true, { documents: {} }), "DECLARED");
});
