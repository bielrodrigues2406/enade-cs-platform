import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pageTitles } from "../apps/api/src/page-head.js";
import type { ExamTrack } from "../apps/web/src/exam-tracks.js";
import {
  DEFAULT_PAGE_TITLE,
  MISSING_PAGE_TITLE,
  editionEndpoint,
  keyLabel,
  parsePublicAddress,
  questionEndpoint,
} from "../apps/web/src/public-pages.js";

// Leitura do endereço das páginas públicas na web (ADR-019). Precisa concordar
// com o servidor: o que ele responde como página a web abre como página, e o
// resto dentro de uma trilha servida é "página não encontrada".

function track(id: string, path: string, available = true): ExamTrack {
  return {
    id,
    path,
    name: id,
    description: "",
    family: { id: "ENADE", slug: path.split("/")[1], name: "", fullName: "", authorCredit: "" },
    course: { slug: "computacao", name: "Computação" },
    counts: { official: 1, authored: 0, generated: 0, discursive: 0, editions: 1, fullExams: 0 },
    available,
  };
}

const ENADE = track("enade-computacao", "/enade/computacao");
const PND = track("pnd-computacao", "/pnd/computacao", false);
const POSCOMP = track("poscomp", "/poscomp");
const TRACKS = [POSCOMP, ENADE, PND];

test("edition and question addresses are read under an available track", () => {
  assert.deepEqual(parsePublicAddress(TRACKS, "/enade/computacao/2021-bacharelado"), {
    kind: "edition", track: ENADE, segment: "2021-bacharelado", path: "/enade/computacao/2021-bacharelado",
  });
  assert.deepEqual(parsePublicAddress(TRACKS, "/poscomp/2024"), {
    kind: "edition", track: POSCOMP, segment: "2024", path: "/poscomp/2024",
  });
  assert.deepEqual(parsePublicAddress(TRACKS, "/enade/computacao/2021-bacharelado/q7"), {
    kind: "question", track: ENADE, segment: "2021-bacharelado", number: 7, path: "/enade/computacao/2021-bacharelado/q7",
  });
  // Caderno de área irmã (adendo à ADR-018): a área no segmento.
  assert.deepEqual(parsePublicAddress(TRACKS, "/enade/computacao/2021-analise-e-desenvolvimento-de-sistemas/q12"), {
    kind: "question", track: ENADE, segment: "2021-analise-e-desenvolvimento-de-sistemas", number: 12,
    path: "/enade/computacao/2021-analise-e-desenvolvimento-de-sistemas/q12",
  });
  assert.deepEqual(parsePublicAddress(TRACKS, "/poscomp/2024/q70/"), {
    kind: "question", track: POSCOMP, segment: "2024", number: 70, path: "/poscomp/2024/q70",
  });
});

test("other paths under an available track are a missing page, with the trailing slash dropped", () => {
  for (const path of [
    "/enade/computacao/21",
    "/enade/computacao/2021-B",
    "/enade/computacao/2021-bacharelado/q0",
    "/enade/computacao/2021-bacharelado/q07",
    "/enade/computacao/2021-bacharelado/q1000",
    "/enade/computacao/2021-bacharelado/questao-1",
    "/enade/computacao/2021-bacharelado/q1/extra",
    "/poscomp/2024-x",
    "/enade/computacao/2021-sistemas--informacao",
    "/enade/computacao/2021-a-b-c-d-e-f-g",
  ]) {
    const address = parsePublicAddress(TRACKS, path);
    assert.equal(address?.kind, "missing", path);
    assert.equal(address?.track, path.startsWith("/poscomp") ? POSCOMP : ENADE, path);
  }
  assert.deepEqual(parsePublicAddress(TRACKS, "/enade/computacao/2021-bacharelado/q1/extra/"), {
    kind: "missing", track: ENADE, path: "/enade/computacao/2021-bacharelado/q1/extra",
  });
});

test("paths outside available tracks are not public pages", () => {
  for (const path of [
    "/",
    "/questoes",
    "/enade/computacao",
    "/enade/computacao/",
    "/enade/computacaox/2021",
    "/pnd/computacao/2021",
    "/api/tracks/poscomp/editions/2024",
  ]) {
    assert.equal(parsePublicAddress(TRACKS, path), null, path);
  }
});

test("the longest available track path wins when one track path prefixes another", () => {
  const family = track("enade", "/enade");
  const address = parsePublicAddress([family, ENADE], "/enade/computacao/2021-bacharelado");
  assert.equal(address?.kind, "edition");
  assert.equal(address?.track, ENADE);
  assert.equal(parsePublicAddress([family, ENADE], "/enade/2021")?.track, family);
});

test("endpoints encode the track and the segment", () => {
  assert.equal(editionEndpoint("poscomp", "2024"), "/api/tracks/poscomp/editions/2024");
  assert.equal(
    questionEndpoint("enade-computacao", "2021-bacharelado", 12),
    "/api/tracks/enade-computacao/editions/2021-bacharelado/questions/12",
  );
  assert.equal(editionEndpoint("a/b", "c d"), "/api/tracks/a%2Fb/editions/c%20d");
});

test("the answer key label follows D10 without naming the institution", () => {
  assert.equal(keyLabel("ONLY_PUBLISHED"), "Gabarito publicado");
  assert.equal(keyLabel("DECLARED"), "Gabarito definitivo");
  assert.equal(keyLabel(null), "Gabarito definitivo");
  assert.equal(keyLabel(undefined), "Gabarito definitivo");
});

test("web titles match the server's: missing page and the index.html default", () => {
  assert.equal(MISSING_PAGE_TITLE, pageTitles.missing);
  const index = readFileSync(new URL("../apps/web/src/index.html", import.meta.url), "utf8");
  assert.equal(index.match(/<title>([^<]*)<\/title>/)?.[1], DEFAULT_PAGE_TITLE);
});
