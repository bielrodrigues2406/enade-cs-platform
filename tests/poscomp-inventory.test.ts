import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

type EditionEntry = {
  year: number;
  applied: boolean;
  pilot: boolean;
  optionCount: number | null;
  questionCount: number | null;
  minutes: number | null;
  annulled: number[] | null;
  examAvailability: string;
  answerKeyAvailability: string;
};

type DocumentEntry = {
  id: string;
  family: string;
  course: string;
  year: number;
  modality: string;
  kind: "EXAM" | "ANSWER_KEY";
  officialUrl: string | null;
  mirrorUrl: string | null;
  sha256: string;
  byteSize: number;
  pageCount: number;
  status: string;
  isFinal?: boolean | null;
  textLayer: string;
  optionCount?: number;
  questionCount?: number;
};

type PoscompCatalog = {
  schemaVersion: number;
  task: string;
  editions: EditionEntry[];
  editais: { id: string; year: number; officialUrl: string; sha256: string; byteSize: number; pageCount: number }[];
  documents: DocumentEntry[];
  blueprintCorrectionsForMigration037: {
    replaceBlueprintId: string;
    confirmedBlueprints: { id: string; yearFrom: number; yearTo: number; optionCount: number; questionCount: number; minutes: number }[];
  };
};

const catalog: PoscompCatalog = JSON.parse(
  readFileSync(path.resolve("data", "poscomp-sources.json"), "utf8"),
);

const SHA256 = /^[a-f0-9]{64}$/;
const PINNED_MIRROR = /^https:\/\/raw\.githubusercontent\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/[a-f0-9]{40}\/.+\.pdf$/;
const OFFICIAL_SBC = /^https:\/\/www\.sbc\.org\.br\/[^?#\s]+\.pdf$/;
const MAX_PDF_BYTES = 10 * 1024 * 1024;

test("POS-INV1 covers every calendar year from 2002 to 2026 without gaps", () => {
  const years = catalog.editions.map((e) => e.year).sort((a, b) => a - b);
  const expected = Array.from({ length: 25 }, (_, i) => 2002 + i);
  assert.deepEqual(years, expected);

  const cancelled = catalog.editions.filter((e) => !e.applied).map((e) => e.year).sort((a, b) => a - b);
  assert.deepEqual(cancelled, [2020, 2021]);
  assert.equal(catalog.editions.filter((e) => e.applied).length, 23);
});

test("POS-INV1 pilot editions 2022–2026 capture the 2026 four-option change and blueprints", () => {
  const pilot = catalog.editions.filter((e) => e.pilot).sort((a, b) => a.year - b.year);
  assert.deepEqual(pilot.map((e) => e.year), [2022, 2023, 2024, 2025, 2026]);
  for (const edition of pilot) {
    assert.equal(edition.questionCount, 70);
    assert.equal(edition.minutes, 240);
    assert.equal(edition.optionCount, edition.year === 2026 ? 4 : 5);
    assert.ok(Array.isArray(edition.annulled) && edition.annulled.length >= 1);
  }
  const blueprints = catalog.blueprintCorrectionsForMigration037.confirmedBlueprints;
  assert.equal(blueprints.find((b) => b.id === "poscomp-computacao-2022-2025")?.optionCount, 5);
  assert.equal(blueprints.find((b) => b.id === "poscomp-computacao-2026")?.optionCount, 4);
});

test("POS-INV1 documents have unique IDs, valid hashes, safe URLs, and respect 10 MiB limit", () => {
  const ids = new Set<string>();
  for (const doc of catalog.documents) {
    assert.ok(!ids.has(doc.id), `duplicate id: ${doc.id}`);
    ids.add(doc.id);
    assert.equal(doc.family, "POSCOMP");
    assert.equal(doc.course, "computacao");
    assert.equal(doc.modality, "POS_GRADUACAO");
    assert.match(doc.sha256, SHA256, doc.id);
    assert.ok(doc.byteSize > 0 && doc.byteSize <= MAX_PDF_BYTES, `${doc.id} exceeds 10 MiB`);
    assert.ok(doc.pageCount >= 1 && doc.pageCount <= 100, doc.id);
    if (doc.officialUrl) assert.match(doc.officialUrl, OFFICIAL_SBC, doc.id);
    if (doc.mirrorUrl) assert.match(doc.mirrorUrl, PINNED_MIRROR, doc.id);
  }
  for (const edital of catalog.editais) {
    assert.match(edital.officialUrl, OFFICIAL_SBC, edital.id);
    assert.match(edital.sha256, SHA256, edital.id);
  }
});

test("POS-INV1 flags known provenance hazards explicitly (2012 provisional key, 2025 image key)", () => {
  const key2012 = catalog.documents.find((d) => d.id === "poscomp-2012-answer-key");
  assert.equal(key2012?.isFinal, false);
  const key2025 = catalog.documents.find((d) => d.id === "poscomp-2025-answer-key");
  assert.equal(key2025?.textLayer, "IMAGE_ONLY");
  const exam2026 = catalog.documents.find((d) => d.id === "poscomp-2026-exam");
  assert.equal(exam2026?.optionCount, 4);
});

test("POS-IMP1: the pilot documents the SBC never published resolve to the POSCOMP page as mirror copies", async () => {
  // Migration 038: o leitor de catálogo da API (e o bootstrap) dá a página
  // oficial a cópia de documento sem PDF da SBC; o catálogo continua como o
  // inventário registrou (sem officialUrl).
  const { sourceCatalog } = await import("../apps/api/src/source-catalog.js");
  const { EXAM_FAMILIES } = await import("../apps/api/src/exam-families.js");
  const page = EXAM_FAMILIES.POSCOMP.officialPageUrl;
  const byId = new Map((await sourceCatalog()).map((document) => [document.id, document]));
  for (const id of ["poscomp-2023-answer-key", "poscomp-2025-exam", "poscomp-2025-answer-key", "poscomp-2026-exam", "poscomp-2026-answer-key"]) {
    const document = byId.get(id);
    assert.equal(document?.officialUrl, page, id);
    assert.match(document?.mirrorUrl ?? "", /^https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/[a-f0-9]{40}\//, id);
  }
  // O que a SBC publicou mantém o PDF oficial, inclusive a prova 2022 (404 hoje, cópia catalogada).
  assert.match(byId.get("poscomp-2024-exam")?.officialUrl ?? "", /^https:\/\/www\.sbc\.org\.br\/.+\.pdf$/);
  assert.match(byId.get("poscomp-2022-exam")?.officialUrl ?? "", /\.pdf$/);
  const raw = JSON.parse(readFileSync(path.resolve("data/poscomp-sources.json"), "utf8")).documents as { id: string; officialUrl: string | null }[];
  assert.equal(raw.find((document) => document.id === "poscomp-2025-exam")?.officialUrl, null);
});
