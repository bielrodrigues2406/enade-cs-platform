import { test } from "node:test";
import assert from "node:assert/strict";
import { groupEditions, missingLabel } from "../apps/web/src/edition-groups.js";
import type { Program } from "../apps/web/src/exam-tracks.js";
import type { Edition } from "../apps/web/src/exam.types.js";

const program = (name: string, degree: string | null): Program => ({ id: name, name, degree, paths: [] });
const edition = (year: number, modality: string, area = "Ciência da Computação") =>
  ({ id: `${year}-${modality}-${area}`, year, modality, area, missing: [] }) as unknown as Edition;

test("as provas seguem a ordem dos cursos da trilha; as sem curso ficam no fim", () => {
  const groups = groupEditions(
    [edition(2024, "COMPARTILHADO"), edition(2021, "LICENCIATURA"), edition(2021, "BACHARELADO"), edition(2017, "BACHARELADO")],
    [program("Ciência da Computação", "Bacharelado"), program("Ciência da Computação", "Licenciatura")],
  );
  assert.deepEqual(groups.slice(0, 2).map((group) => [group.name, group.detail, group.editions.map((item) => item.year)]), [
    ["Ciência da Computação", "Bacharelado", [2021, 2017]],
    ["Ciência da Computação", "Licenciatura", [2021]],
  ]);
  assert.deepEqual(groups[2].editions.map((item) => item.year), [2024]);
  assert.equal(groups[2].detail, null);
});

test("sem divisão por curso, a trilha vira um grupo só, na ordem da API", () => {
  const groups = groupEditions([edition(2026, "BACHARELADO"), edition(2025, "BACHARELADO")], []);
  assert.deepEqual(groups.map((group) => group.editions.map((item) => item.year)), [[2026, 2025]]);
});

test("o aviso nomeia até três questões ausentes e resume o resto", () => {
  assert.equal(missingLabel({ missing: [] }), "");
  assert.equal(missingLabel({ missing: [5] }), "Questão 5 indisponível nesta edição.");
  assert.equal(missingLabel({ missing: [5, 9, 12] }), "Questões 5, 9 e 12 indisponíveis nesta edição.");
  assert.equal(missingLabel({ missing: [1, 2, 3, 4] }), "4 questões indisponíveis nesta edição.");
});
