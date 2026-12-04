import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assertCatalogBinding,
  buildIntakePayload,
  canonicalDigest,
  canonicalJson,
  parseAssistedReviews,
  parseEditableContent,
  parseReportEnvelope,
  parseReportItem,
  validateTextCopyEvidence,
} from "../apps/api/src/question-imports-validation.js";
import type { CatalogDocument } from "../apps/api/src/source-catalog.js";

const SHA_EXAM = "1".repeat(64);
const SHA_KEY = "2".repeat(64);
const SHA_GEN = "3".repeat(64);
const SHA_OUT = "4".repeat(64);
const CALIBRI_MAP_SHA = "f20d49d5a2c2f9a768d8139f7b37d36a13118744158433c3afce42a1bb5f8f05";

const EXAM_2014: CatalogDocument & { sha256: string } = {
  id: "enade-2014-bacharelado-exam",
  family: "ENADE",
  course: "computacao",
  year: 2014,
  kind: "EXAM",
  area: "Ciência da Computação",
  modality: "BACHARELADO",
  officialUrl: "https://download.inep.gov.br/educacao_superior/enade/provas/2014/03_computacao_bacharelado.pdf",
  sha256: SHA_EXAM,
};

const KEY_2014: CatalogDocument = {
  id: "enade-2014-bacharelado-key",
  family: "ENADE",
  course: "computacao",
  year: 2014,
  kind: "ANSWER_KEY",
  area: "Ciência da Computação",
  modality: "BACHARELADO",
  officialUrl: "https://download.inep.gov.br/educacao_superior/enade/gabaritos/2014/03_gab_computacao_bacharelado.pdf",
  sha256: SHA_KEY,
};

test("canonicalJson e canonicalDigest independem da ordem das chaves do objeto", () => {
  const a = { z: 1, a: { c: 3, b: [2, { y: "k", x: "j" }] } };
  const b = { a: { b: [2, { x: "j", y: "k" }], c: 3 }, z: 1 };
  assert.equal(canonicalJson(a), canonicalJson(b));
  assert.equal(canonicalDigest(a), canonicalDigest(b));
});

test("validateTextCopyEvidence aceita recibo Calibri válido apenas para 2014/2017 e recusa desvios", () => {
  const validExtraction = {
    method: "PDF_TEXT",
    textCopy: {
      schemaVersion: 1,
      algorithm: "CALIBRI_TOUNICODE_V1",
      generatorSha256: SHA_GEN,
      pypdfVersion: "6.10.0",
      derivedFrom: { file: `${EXAM_2014.id}.pdf`, sha256: SHA_EXAM },
      output: { file: `${EXAM_2014.id}.pdf`, sha256: SHA_OUT },
      map: { file: "calibri-cid-unicode.json", sha256: CALIBRI_MAP_SHA },
      fixedFonts: ["ABCDEF+Calibri", "Calibri-Bold"],
      tool: "scripts/repair-calibri-text.py com pypdf 6.10.0",
      purpose: "Somente extração de texto; imagem e procedência vêm do PDF original.",
    },
  };
  assert.equal(validateTextCopyEvidence(validExtraction, EXAM_2014), true);
  assert.equal(validateTextCopyEvidence({ method: "PDF_TEXT" }, EXAM_2014), false);

  // Edição fora de 2014/2017 é recusada.
  assert.throws(
    () => validateTextCopyEvidence(validExtraction, { ...EXAM_2014, id: "enade-2021-bacharelado-exam", year: 2021 }),
    /caderno permitido/,
  );

  // Hash igual ao original (sem derivação real) é recusado.
  assert.throws(
    () =>
      validateTextCopyEvidence(
        { ...validExtraction, textCopy: { ...validExtraction.textCopy, output: { file: `${EXAM_2014.id}.pdf`, sha256: SHA_EXAM } } },
        EXAM_2014,
      ),
    /mapa fixado/,
  );
});

test("parseEditableContent rejeita alternativas repetidas ou gabarito fora de A-E", () => {
  const parsed = parseEditableContent({
    title: "ENADE 2014 · Questão 10",
    topic: "Algoritmos",
    prompt: "Enunciado",
    options: [{ id: "A", text: "Um" }, { id: "B", text: "Dois" }],
    correctOptionId: "B",
    explanation: "",
    explanationCredit: "",
    keyPage: 1,
  });
  assert.equal(parsed.correctOptionId, "B");

  assert.throws(
    () =>
      parseEditableContent({
        title: "T", topic: "", prompt: "",
        options: [{ id: "A", text: "1" }, { id: "A", text: "2" }],
        correctOptionId: "A", explanation: "", explanationCredit: "", keyPage: null,
      }),
    /Alternativas repetidas/,
  );
  assert.throws(
    () =>
      parseEditableContent({
        title: "T", topic: "", prompt: "",
        options: [{ id: "A", text: "1" }],
        correctOptionId: "F", explanation: "", explanationCredit: "", keyPage: null,
      }),
    /Gabarito inválido/,
  );
});

test("assertCatalogBinding exige mesma família e tipo correspondente na PND", () => {
  const pndExam: CatalogDocument = {
    id: "pnd-2025-computacao-pv-4", family: "PND", course: "computacao", year: 2025,
    kind: "EXAM", area: "Computação", modality: "DOCENTE",
    officialUrl: "https://download.inep.gov.br/pnd/pv4.pdf", sha256: SHA_EXAM,
  };
  const pndKeyOk: CatalogDocument = { ...pndExam, id: "pnd-2025-computacao-gb-4", kind: "ANSWER_KEY", sha256: SHA_KEY };
  const pndKeyWrong: CatalogDocument = { ...pndKeyOk, id: "pnd-2025-computacao-gb-2" };

  assert.doesNotThrow(() => assertCatalogBinding(pndExam, pndKeyOk));
  assert.throws(() => assertCatalogBinding(pndExam, pndKeyWrong), /tipo de gabarito/);
  assert.throws(() => assertCatalogBinding(pndExam, KEY_2014), /família do gabarito/);
});

test("parseReportItem e buildIntakePayload detectam fora de escopo em caderno COMUM e produzem estado HOLD", () => {
  const catalog = new Map<string, CatalogDocument>([[EXAM_2014.id, EXAM_2014], [KEY_2014.id, KEY_2014]]);
  const report = {
    document: EXAM_2014.id,
    completeness: { missing: [], unexpected: [] },
    items: [
      {
        key: "Q45",
        kind: "OBJECTIVE",
        number: 45,
        pages: [12, 12],
        status: "rascunho",
        flags: [],
        courseScope: ["Engenharia de Computação"],
        answer: "C",
        prompt: "Enunciado exclusivo de Engenharia de Computação.",
        options: [{ letter: "A", text: "a" }, { letter: "B", text: "b" }, { letter: "C", text: "c" }],
        source: { examId: EXAM_2014.id, examSha256: SHA_EXAM, answerKeyId: KEY_2014.id, answerKeySha256: SHA_KEY, answerKeyDefinitive: true },
      },
    ],
  };
  const envelope = parseReportEnvelope(report, undefined, catalog);
  const parsed = parseReportItem(envelope.rawItems[0], new Set(), { pageCount: 20, modality: "COMUM" }, false);
  assert.deepEqual(parsed.pages, [12]);
  assert.ok(parsed.flags.includes("fora-escopo-ciencia-computacao"));

  const reviews = parseAssistedReviews(
    {
      schemaVersion: 1,
      origin: "ASSISTED",
      author: "claude",
      humanReviewed: false,
      items: [{
        examId: EXAM_2014.id, examSha256: SHA_EXAM, key: "Q45",
        topic: "Redes", explanation: "Texto", notes: ["n1"], issues: [], disposition: "CONTENT_CHECKED",
      }],
    },
    catalog,
  );
  const payload = buildIntakePayload({
    parsed,
    envelope,
    exam: { year: 2014, modality: "COMUM" },
    answerKey: { pageCount: 1 },
    keyDocument: KEY_2014,
    analysis: reviews.get(`${EXAM_2014.id}/Q45`),
  });
  assert.equal(payload.state, "HOLD");
  assert.equal(payload.content.keyPage, 1);
  assert.match(payload.content.title, /Caderno compartilhado · Questão 45$/);
  assert.equal(payload.machineDigest.length, 64);
});
