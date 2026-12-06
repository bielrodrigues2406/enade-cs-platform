import { test } from "node:test";
import assert from "node:assert/strict";
import {
  findTrackByPath,
  formatMinutesLabel,
  modalityLabel,
  parseTrackPath,
  supportsEnade2026Format,
  trackSpineSlug,
  withTrackParam,
  type ExamTrack,
} from "../apps/web/src/exam-tracks.js";

const SAMPLE_TRACKS: ExamTrack[] = [
  {
    id: "enade-computacao",
    path: "/enade/computacao",
    name: "ENADE · Computação",
    description: "Provas oficiais do ENADE de Computação.",
    family: { id: "ENADE", slug: "enade", name: "ENADE", fullName: "Exame Nacional de Desempenho dos Estudantes", authorCredit: "Inep" },
    course: { slug: "computacao", name: "Computação" },
    counts: { official: 246, authored: 0, generated: 120, discursive: 39, editions: 6, fullExams: 6 },
    available: true,
  },
  {
    id: "poscomp",
    path: "/poscomp",
    name: "POSCOMP",
    description: "Exame Nacional para Ingresso na Pós-Graduação em Computação.",
    family: { id: "POSCOMP", slug: "poscomp", name: "POSCOMP", fullName: "Exame Nacional para Ingresso na Pós-Graduação em Computação", authorCredit: "SBC" },
    course: { slug: "computacao", name: "Computação" },
    counts: { official: 68, authored: 0, generated: 0, discursive: 0, editions: 1, fullExams: 1 },
    available: true,
  },
];

test("parseTrackPath accepts /<family> and /<family>/<course> and rejects app routes", () => {
  assert.deepEqual(parseTrackPath("/poscomp"), { canonicalPath: "/poscomp", familySlug: "poscomp", courseSlug: null });
  assert.deepEqual(parseTrackPath("/poscomp/"), { canonicalPath: "/poscomp", familySlug: "poscomp", courseSlug: null });
  assert.deepEqual(parseTrackPath("/enade/computacao"), { canonicalPath: "/enade/computacao", familySlug: "enade", courseSlug: "computacao" });
  assert.deepEqual(parseTrackPath("/pnd/computacao"), { canonicalPath: "/pnd/computacao", familySlug: "pnd", courseSlug: "computacao" });

  for (const reserved of [
    "/",
    "/questoes",
    "/gabarito-2026",
    "/provas",
    "/treino",
    "/caderno",
    "/biblioteca",
    "/biblioteca/algoritmos",
    "/flashcards",
    "/discursivas",
    "/conquistas",
    "/perfil",
    "/curadoria",
    "/administracao",
    "/aulas",
    "/api/tracks",
    "/ENADE/computacao",
    "/enade/a/b",
    "/enade--2/computacao",
    "/enade/computacao-",
  ]) {
    assert.equal(parseTrackPath(reserved), null, `should reject ${reserved}`);
  }
});

test("findTrackByPath resolves canonical track and normalizes trailing slashes", () => {
  assert.equal(findTrackByPath(SAMPLE_TRACKS, "/enade/computacao")?.id, "enade-computacao");
  assert.equal(findTrackByPath(SAMPLE_TRACKS, "/poscomp/")?.id, "poscomp");
  assert.equal(findTrackByPath(SAMPLE_TRACKS, "/enade/medicina"), null);
  assert.equal(findTrackByPath(SAMPLE_TRACKS, "/questoes"), null);
});

test("withTrackParam appends track query parameter only when active", () => {
  assert.equal(withTrackParam("catalog", null), "catalog");
  assert.equal(withTrackParam("catalog", undefined), "catalog");
  assert.equal(withTrackParam("catalog", "poscomp"), "catalog?track=poscomp");
  assert.equal(withTrackParam("catalog?limit=20&offset=0", "enade-computacao"), "catalog?limit=20&offset=0&track=enade-computacao");
});

test("modality, family, duration and spine helpers cover multi-exam values", () => {
  assert.equal(modalityLabel("BACHARELADO"), "Bacharelado");
  assert.equal(modalityLabel("LICENCIATURA"), "Licenciatura");
  assert.equal(modalityLabel("CST"), "Curso superior de tecnologia");
  assert.equal(modalityLabel("COMUM"), "Caderno compartilhado");
  assert.equal(modalityLabel("POS_GRADUACAO"), "Pós-graduação");
  assert.equal(modalityLabel("DOCENTE"), "Docente");

  assert.equal(formatMinutesLabel(240), "4 h");
  assert.equal(formatMinutesLabel(270), "4 h 30 min");
  assert.equal(formatMinutesLabel(45), "45 min");
  assert.equal(formatMinutesLabel(null), null);
  assert.equal(formatMinutesLabel(undefined), null);
  assert.equal(formatMinutesLabel(0), null);

  assert.equal(trackSpineSlug(SAMPLE_TRACKS[0]), "enade");
  assert.equal(trackSpineSlug(SAMPLE_TRACKS[1]), "poscomp");
  assert.equal(trackSpineSlug(null), "enade");

  assert.equal(supportsEnade2026Format(null), true);
  assert.equal(supportsEnade2026Format("enade-computacao"), true);
  assert.equal(supportsEnade2026Format("poscomp"), false);
});

test("o início usa o formato vigente da trilha e o descreve sem inventar dados", async () => {
  const { latestFormat, formatFactsLabel, formatMapLabel } = await import("../apps/web/src/exam-tracks.js");
  const old = { id: "poscomp-2022", yearFrom: 2022, yearTo: 2025, modality: null, minutes: 240, questionCount: 70, optionCount: 5,
    blocks: [{ label: "Matemática", first: 1, last: 20 }, { label: "Fundamentos da Computação", first: 21, last: 50 }, { label: "Tecnologia de Computação", first: 51, last: 70 }] };
  const current = { ...old, id: "poscomp-2026", yearFrom: 2026, yearTo: 2100, optionCount: 4 };
  const withoutBlocks = { ...old, id: "enade-2004", yearFrom: 2027, questionCount: null, blocks: [] };
  assert.equal(latestFormat([old, current, withoutBlocks])?.id, "poscomp-2026");
  assert.equal(latestFormat([withoutBlocks]), null);
  assert.equal(formatFactsLabel(current), "70 questões · 4 h · 4 alternativas");
  assert.equal(formatFactsLabel({ ...current, questionCount: null, minutes: 0 }), "70 questões · 4 alternativas");
  assert.equal(formatMapLabel(current), "Mapa da prova: 20 questões de Matemática, 30 questões de Fundamentos da Computação e 20 questões de Tecnologia de Computação.");
  assert.equal(formatMapLabel({ ...current, blocks: [{ label: "Formação Geral", first: 1, last: 1 }] }), "Mapa da prova: 1 questão de Formação Geral.");
});
