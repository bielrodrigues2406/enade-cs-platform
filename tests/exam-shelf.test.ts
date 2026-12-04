import { test } from "node:test";
import assert from "node:assert/strict";
import {
  editionsCountLabel,
  matchesShelfQuery,
  officialCountLabel,
  shelfFamilies,
  trackCapabilities,
  type ExamTrack,
} from "../apps/web/src/exam-tracks.js";
import { destinationAvailable, studyGroups } from "../apps/web/src/study-navigation.js";
import { originLabel } from "../apps/web/src/origin-label.js";

// Estante de provas, menu por capacidade e crédito da banca (docs/DESIGN-CADERNO.md §4).

function track(id: string, family: string, course: string, overrides: Partial<ExamTrack> = {}): ExamTrack {
  return {
    id,
    path: `/${family.toLowerCase()}`,
    name: `${family} ${course}`,
    description: "",
    family: { id: family, slug: family.toLowerCase(), name: family, fullName: `${family} completo`, authorCredit: family === "POSCOMP" ? "SBC" : "Inep" },
    course: { slug: course.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase(), name: course },
    counts: { official: 10, authored: 0, generated: 0, discursive: 0, editions: 2, fullExams: 1 },
    available: true,
    ...overrides,
  };
}

const enade = track("enade-computacao", "ENADE", "Computação", { counts: { official: 246, authored: 0, generated: 163, discursive: 39, editions: 9, fullExams: 8 } });
const enadeSaude = track("enade-enfermagem", "ENADE", "Enfermagem", { available: false });
const poscomp = track("poscomp", "POSCOMP", "Computação", { counts: { official: 1, authored: 0, generated: 0, discursive: 0, editions: 1, fullExams: 1 } });
const pnd = track("pnd-computacao", "PND", "Computação", { available: false });

test("a estante agrupa por família na ordem da API, disponíveis antes, e manda família sem prova para o fim", () => {
  const groups = shelfFamilies([pnd, enadeSaude, poscomp, enade]);
  assert.deepEqual(groups.map((group) => group.family.id), ["ENADE", "POSCOMP", "PND"]);
  assert.deepEqual(groups[0].tracks.map((item) => item.id), ["enade-computacao", "enade-enfermagem"]);
});

test("a busca da estante ignora acento e caixa e exige todos os termos", () => {
  assert.equal(matchesShelfQuery(enade, ""), true);
  assert.equal(matchesShelfQuery(enade, "computacao"), true);
  assert.equal(matchesShelfQuery(enade, "ENADE inep"), true);
  assert.equal(matchesShelfQuery(poscomp, "sbc"), true);
  assert.equal(matchesShelfQuery(poscomp, "enade"), false);
  assert.equal(matchesShelfQuery(enadeSaude, "computação"), false);
});

test("as contagens da estante usam singular e milhar em português", () => {
  assert.equal(officialCountLabel(poscomp), "1 questão oficial");
  assert.equal(officialCountLabel({ ...enade, counts: { ...enade.counts, official: 1234 } }), "1.234 questões oficiais");
  assert.equal(editionsCountLabel(poscomp), "1 edição");
  assert.equal(editionsCountLabel(enade), "9 edições");
});

test("o menu mostra só o que a prova aberta oferece e nunca deixa grupo de um item", () => {
  const labels = (target: ExamTrack | null) => studyGroups(trackCapabilities(target)).map((group) => `${group.name}: ${group.items.map((item) => item.label).join(", ")}`);
  assert.deepEqual(labels(enade), [
    "Estudar: Biblioteca, Flashcards",
    "Praticar: Banco de questões, Treino parcial, Provas completas, Discursivas, Gabarito ENADE 2026",
    "Revisar: Caderno de erros, Conquistas",
  ]);
  assert.deepEqual(labels(poscomp), [
    "Estudar: Biblioteca, Flashcards",
    "Praticar: Banco de questões, Treino parcial, Provas completas",
    "Revisar: Caderno de erros, Conquistas",
  ]);
  // Curso sem núcleo de Computação: o grupo Estudar some inteiro.
  assert.deepEqual(labels(track("enade-enfermagem", "ENADE", "Enfermagem")), [
    "Praticar: Banco de questões, Treino parcial, Provas completas",
    "Revisar: Caderno de erros, Conquistas",
  ]);
  // Sem trilha carregada, tudo continua disponível, como antes do multiexame.
  assert.equal(labels(null).join("|"), labels(enade).join("|"));
  for (const target of [enade, poscomp, null]) {
    for (const group of studyGroups(trackCapabilities(target))) assert.ok(group.items.length >= 2, group.name);
  }
});

test("trocar para uma prova sem o destino atual sinaliza que ele não existe nela", () => {
  const capabilities = trackCapabilities(poscomp);
  assert.equal(destinationAvailable("discursivas", capabilities), false);
  assert.equal(destinationAvailable("gabarito", capabilities), false);
  assert.equal(destinationAvailable("questoes", capabilities), true);
  assert.equal(destinationAvailable("perfil", capabilities), true);
});

test("a questão oficial leva o crédito da banca, sem supor Inep", () => {
  assert.equal(originLabel({ origin: "OFFICIAL", authorCredit: "SBC" }), "Oficial · SBC");
  assert.equal(originLabel({ origin: "OFFICIAL", authorCredit: "Inep" }), "Oficial · Inep");
  assert.equal(originLabel({ origin: "OFFICIAL" }), "Oficial");
  assert.equal(originLabel({ origin: "AI_GENERATED" }), "Gerada por IA");
  assert.equal(originLabel({ origin: "AUTHOR_CREATED", demonstration: true }), "Autoral demonstrativa");
  assert.equal(originLabel({ origin: "AUTHOR_CREATED" }), "Autoral");
});
