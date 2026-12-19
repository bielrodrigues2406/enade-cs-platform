import { test } from "node:test";
import assert from "node:assert/strict";
import { catalogRowLabel, catalogRowMeta, editionHeading } from "../apps/web/src/catalog-row";

const official = {
  title: "POSCOMP 2026 · Questão 1",
  topic: "Matemática",
  subject: "Sistemas lineares e eliminação de Gauss",
  origin: "OFFICIAL",
  authorCredit: "SBC",
  modality: "POS_GRADUACAO",
  year: 2026,
};

test("an official question is titled by its subject, with the exam reference in the metadata", () => {
  assert.deepEqual(catalogRowLabel(official), { heading: "Sistemas lineares e eliminação de Gauss", reference: "POSCOMP 2026 · Questão 1" });
  assert.deepEqual(catalogRowMeta(official), ["Matemática", "POSCOMP 2026 · Questão 1", "Pós-graduação", "Oficial · SBC"]);
});

test("without its own subject an official question keeps its title and does not repeat it", () => {
  for (const subject of [null, "", "Matemática"]) {
    const row = { ...official, subject };
    assert.deepEqual(catalogRowLabel(row), { heading: "POSCOMP 2026 · Questão 1", reference: null });
    assert.deepEqual(catalogRowMeta(row), ["Matemática", "Pós-graduação", "Oficial · SBC"]);
  }
});

test("the year shows only when the title does not already carry it", () => {
  const row = { ...official, subject: null, title: "Questão de redes 61", modality: "BACHARELADO", year: 2021, authorCredit: "Inep" };
  assert.deepEqual(catalogRowMeta(row), ["Matemática", "2021", "Bacharelado", "Oficial · Inep"]);
});

test("authored and generated questions keep their own title", () => {
  const authored = { title: "Custo do mergesort", topic: "Algoritmos", subject: "Ordenação", origin: "AUTHORED", demonstration: true };
  assert.deepEqual(catalogRowLabel(authored), { heading: "Custo do mergesort", reference: null });
  assert.deepEqual(catalogRowMeta(authored), ["Algoritmos", "Autoral demonstrativa"]);
  const generated = { ...authored, origin: "AI_GENERATED", demonstration: false };
  assert.deepEqual(catalogRowMeta(generated), ["Algoritmos", "Gerada por IA"]);
});

test("only adjacent questions from the same original and source share an edition heading", () => {
  const row = { ...official, familyId: "POSCOMP", editionId: "a", questionNumber: 1 };
  assert.equal(editionHeading(row), "POSCOMP 2026 · Pós-graduação · Oficial · SBC");
  assert.equal(editionHeading({ ...row, questionNumber: 2 }, row), null);
  assert.ok(editionHeading(row, { ...row, editionId: "b" }));
  assert.ok(editionHeading(row, { ...row, origin: "AI_GENERATED" }));
  assert.equal(editionHeading({ ...row, origin: "AUTHOR" }), null);
});
