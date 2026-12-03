import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

type SourceDoc = {
  year: number;
  kind: "EXAM" | "ANSWER_KEY" | "RESPONSE_STANDARD";
  officialUrl: string;
  httpStatus: number;
  byteSize: number | null;
  exceeds10MiB: boolean;
};

type CourseEntry = {
  slug: string;
  trackId: string;
  trackPath: string;
  name: string;
  modality: "BACHARELADO" | "CST";
  macroArea: string;
  pilotPriority: number;
  latestOfficialStats: {
    referenceYear: number;
    inscritos: number | null;
    participantes: number | null;
    source: string;
  };
  editions2010To2023: number[];
  documentCount: number;
  documents: SourceDoc[];
};

type Enade2027Catalog = {
  schemaVersion: number;
  officialPages: { year: number; url: string; httpStatus: number; sha256: string }[];
  courses: CourseEntry[];
};

const CATALOG_PATH = path.resolve("data/enade-2027-sources.json");
const catalog = JSON.parse(readFileSync(CATALOG_PATH, "utf8")) as Enade2027Catalog;

const INEP_HOSTS = new Set(["download.inep.gov.br", "www.gov.br"]);
const SLUG_RE = /^[a-z][a-z0-9-]{1,39}$/;
const TRACK_ID_RE = /^[a-z][a-z0-9-]{1,59}$/;

test("ENADE 2027 inventory covers all 17 official areas with migration-036-compatible slugs", () => {
  assert.equal(catalog.schemaVersion, 1);
  assert.equal(catalog.courses.length, 17);

  const bacharelados = catalog.courses.filter((c) => c.modality === "BACHARELADO");
  const csts = catalog.courses.filter((c) => c.modality === "CST");
  assert.equal(bacharelados.length, 14);
  assert.equal(csts.length, 3);

  const slugs = new Set<string>();
  const priorities = new Set<number>();
  for (const c of catalog.courses) {
    assert.match(c.slug, SLUG_RE, `Invalid course slug: ${c.slug}`);
    assert.match(c.trackId, TRACK_ID_RE, `Invalid trackId: ${c.trackId}`);
    assert.equal(c.trackPath, `/enade/${c.slug}`);
    assert.ok(!slugs.has(c.slug), `Duplicate slug: ${c.slug}`);
    assert.ok(!priorities.has(c.pilotPriority), `Duplicate priority: ${c.pilotPriority}`);
    slugs.add(c.slug);
    priorities.add(c.pilotPriority);
  }
});

test("every ENADE 2027 source URL is HTTPS on an official Inep host, verified HTTP 200, and deduplicated per course", () => {
  assert.ok(catalog.officialPages.length >= 9);
  for (const page of catalog.officialPages) {
    assert.equal(page.httpStatus, 200);
    assert.match(page.sha256, /^[a-f0-9]{64}$/);
  }

  let totalDocs = 0;
  let over10MiB = 0;
  for (const course of catalog.courses) {
    assert.equal(course.documentCount, course.documents.length);
    assert.ok(course.documents.length >= 9, `${course.slug} should have at least 3 editions (9 docs)`);
    const seen = new Set<string>();
    for (const doc of course.documents) {
      totalDocs++;
      const parsed = new URL(doc.officialUrl);
      assert.equal(parsed.protocol, "https:", `Non-HTTPS URL: ${doc.officialUrl}`);
      assert.ok(INEP_HOSTS.has(parsed.hostname), `Unexpected host: ${parsed.hostname}`);
      assert.equal(doc.httpStatus, 200, `Expected HTTP 200 for ${doc.officialUrl}`);
      assert.ok(["EXAM", "ANSWER_KEY", "RESPONSE_STANDARD"].includes(doc.kind));
      assert.ok(doc.year >= 2010 && doc.year <= 2023);
      assert.ok(typeof doc.byteSize === "number" && doc.byteSize > 0, `Missing byteSize for ${doc.officialUrl}`);
      assert.equal(doc.exceeds10MiB, doc.byteSize > 10 * 1024 * 1024);
      if (doc.exceeds10MiB) over10MiB++;
      assert.ok(!seen.has(doc.officialUrl), `Duplicate URL in ${course.slug}: ${doc.officialUrl}`);
      seen.add(doc.officialUrl);
    }
  }

  assert.equal(totalDocs, 235);
  assert.equal(over10MiB, 8);
});

test("pilot top-5 health courses exceed 150k official enrollees combined and stay under 10 MiB in 2023", () => {
  const top5 = ["enfermagem", "farmacia", "fisioterapia", "odontologia", "nutricao"];
  let sum = 0;
  for (const slug of top5) {
    const course = catalog.courses.find((c) => c.slug === slug);
    assert.ok(course, `Missing top-5 course ${slug}`);
    assert.ok(typeof course.latestOfficialStats.inscritos === "number");
    sum += course.latestOfficialStats.inscritos;
    const docs2023 = course.documents.filter((d) => d.year === 2023);
    assert.equal(docs2023.length, 3, `${slug} 2023 must have EXAM + ANSWER_KEY + RESPONSE_STANDARD`);
    assert.ok(docs2023.every((d) => !d.exceeds10MiB), `${slug} 2023 docs should be under 10 MiB`);
  }
  assert.equal(sum, 152746);
});
