import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

// O bootstrap do deploy (DEP-2, scripts/bootstrap-content.ts) publica toda
// conferência do nível de cima de data/agent-reviews e busca a prova e o
// gabarito só no catálogo do Inep. Uma conferência de outra família nesse
// nível derruba a carga de conteúdo no início do contêiner, ou publicaria
// antes das salvaguardas do ADR-017. Ela espera em held/ até o POS-IMP1.
const REVIEWS = "data/agent-reviews";
const readJson = (file: string) => JSON.parse(readFileSync(file, "utf8"));

const bootstrapCatalog = new Set(
  (readJson("data/official-sources.json").documents as { id: string }[]).map((doc) => doc.id),
);
const topLevelReviews = readdirSync(REVIEWS).filter((name) => name.endsWith(".json"));

test("every review the deploy bootstrap publishes has its exam and key in the catalog it reads", () => {
  assert.ok(topLevelReviews.length > 0);
  for (const name of topLevelReviews) {
    const exam = String(readJson(path.join(REVIEWS, name)).document);
    const answerKey = exam.replace(/-exam$/, "-answer-key");
    assert.ok(
      bootstrapCatalog.has(exam) && bootstrapCatalog.has(answerKey),
      `${name}: ${exam} não está em data/official-sources.json. Deixe a conferência em ${REVIEWS}/held/ ` +
        "até o bootstrap ler o catálogo da família e as salvaguardas do ADR-017 existirem.",
    );
  }
});

test("held reviews stay out of the bootstrap and name an exam of another catalog", () => {
  const held = readdirSync(path.join(REVIEWS, "held")).filter((name) => name.endsWith(".json"));
  const poscomp = new Set(
    (readJson("data/poscomp-sources.json").documents as { id: string }[]).map((doc) => doc.id),
  );
  assert.ok(held.length > 0);
  for (const name of held) {
    const exam = String(readJson(path.join(REVIEWS, "held", name)).document);
    assert.ok(!topLevelReviews.includes(name), `${name} aparece também no nível de cima`);
    assert.ok(poscomp.has(exam), `${name}: prova ${exam} fora do catálogo do POSCOMP`);
  }
});
