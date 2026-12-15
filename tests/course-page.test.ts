import { test } from "node:test";
import assert from "node:assert/strict";
import type { ExamTrack, TrackArea, TrackFormat } from "../apps/web/src/exam-tracks.js";
import {
  areaRows,
  courseAskLead,
  courseFan,
  courseKicker,
  courseLead,
  currentFormat,
  formatPeriods,
  scopePath,
} from "../apps/web/src/course-page.js";
import type { Shelf, ShelfBook } from "../apps/web/src/landing-collection.js";

// Regras da página de curso (PORT-2): linha acima do título, texto da dobra,
// leque, endereço de outro escopo, formato da prova e áreas. Os dados imitam
// GET /api/tracks, GET /api/tracks/:id e as estantes de GET /api/collection.

function track(id: string, family: string, overrides: Partial<ExamTrack> = {}): ExamTrack {
  return {
    id,
    path: `/${id}`,
    name: `${family} Computação`,
    description: "",
    family: { id: family, slug: family.toLowerCase(), name: family, fullName: `${family} por extenso`, authorCredit: family === "POSCOMP" ? "SBC" : "Inep" },
    course: { slug: "computacao", name: "Computação" },
    counts: { official: 246, authored: 0, generated: 0, discursive: 0, editions: 9, fullExams: 8 },
    years: { first: 2005, last: 2021 },
    available: true,
    ...overrides,
  };
}

const enade = track("enade-computacao", "ENADE");
const poscomp = { ...track("poscomp", "POSCOMP"), name: "POSCOMP", counts: { ...enade.counts, editions: 1 }, years: { first: 2025, last: 2025 } };
const pnd = track("pnd-computacao", "PND", { available: false, counts: { ...enade.counts, editions: 0 }, years: null });

function book(path: string, year: number, degree: string | null, titlePage = true): ShelfBook {
  return { path, year, degree, numbers: [1], firstPath: `${path}/q1`, cover: { small: `${path}/s.webp`, large: `${path}/l.webp`, titlePage } };
}

const enadeShelf: Shelf = {
  track: enade,
  books: [
    book("/enade/computacao/2021-bacharelado", 2021, "Bacharelado"),
    book("/enade/computacao/2021-licenciatura", 2021, "Licenciatura"),
    book("/enade/computacao/2017-bacharelado", 2017, "Bacharelado"),
    book("/enade/computacao/2005", 2005, null),
  ],
  questions: 4,
  first: 2005,
  last: 2021,
};

test("the subtitle adds degrees or the exam name in full without repeating the course", () => {
  assert.deepEqual(courseKicker(enade, enadeShelf), "Bacharelado e Licenciatura");
  // O título já identifica o curso.
  assert.deepEqual(courseKicker(enade, null), "");
  assert.deepEqual(courseKicker(poscomp, null), "POSCOMP por extenso");
});

test("the lead uses the track counts, with the right article, and says when the exams are on the way", () => {
  assert.equal(
    courseLead(enade),
    "As 9 provas oficiais de 2005 a 2021, com o gabarito do Inep.",
  );
  assert.match(courseLead(poscomp), /^A prova oficial de 2025, com o gabarito da SBC\./);
  assert.equal(
    courseLead(pnd),
    "Questões oficiais em preparação.",
  );
  assert.equal(courseAskLead(pnd), "Busque um assunto. As provas da PND Computação onde ele caiu se acendem.");
});

test("the course fan keeps the most recent title pages in odd number, and another scope keeps the subject", () => {
  assert.deepEqual(courseFan(enadeShelf), [
    "/enade/computacao/2021-bacharelado",
    "/enade/computacao/2021-licenciatura",
    "/enade/computacao/2017-bacharelado",
  ]);
  assert.deepEqual(courseFan(null), []);
  assert.equal(scopePath("/poscomp", " árvore b "), "/poscomp?q=%C3%A1rvore+b");
  assert.equal(scopePath("/", "  "), "/");
});

const formats: TrackFormat[] = [
  { id: "old", yearFrom: 2004, yearTo: 2025, modality: null, minutes: 240, questionCount: null, optionCount: 5, blocks: [] },
  {
    id: "new",
    yearFrom: 2026,
    yearTo: 2100,
    modality: null,
    minutes: 240,
    questionCount: null,
    optionCount: 4,
    blocks: [
      { label: "Formação Geral", first: 1, last: 15 },
      { label: "Componente específico", first: 16, last: 45 },
    ],
  },
];

test("the exam format reads the current blocks and every period, newest first", () => {
  assert.deepEqual(currentFormat(formats), {
    since: 2026,
    facts: "45 questões · 4 h · 4 alternativas",
    parts: [
      { label: "Formação Geral", range: "Q1–Q15", count: 15 },
      { label: "Componente específico", range: "Q16–Q45", count: 30 },
    ],
    mapLabel: "Mapa da prova: 15 questões de Formação Geral e 30 questões de Componente específico.",
  });
  assert.equal(currentFormat([formats[0]]), null);
  assert.deepEqual(formatPeriods(formats), [
    { years: "2026 em diante", facts: "45 questões · 4 h · 4 alternativas" },
    { years: "2004–2025", facts: "4 h · 5 alternativas" },
  ]);
});

test("areas put the exam's common base first and skip the empty ones", () => {
  const area = (name: string, scope: TrackArea["scope"], official: number, generated = 0): TrackArea =>
    ({ slug: name, name, scope, official, authored: 0, generated });
  assert.deepEqual(
    areaRows([area("Algoritmos", "COURSE", 24, 15), area("Formação Geral", "FAMILY", 1), area("Vazia", "COURSE", 0), area("Segurança", "COURSE", 0, 9)]),
    [
      { name: "Formação Geral", count: "1 oficial", total: 1 },
      { name: "Algoritmos", count: "24 oficiais · 15 geradas por IA", total: 39 },
      { name: "Segurança", count: "9 geradas por IA", total: 9 },
    ],
  );
});
