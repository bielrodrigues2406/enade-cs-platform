import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { publishedReviewFiles } from "../scripts/lib/published-reviews.mjs";

// O bootstrap do deploy (DEP-2, scripts/bootstrap-content.ts) publica toda
// conferência do nível de cima de data/agent-reviews e busca a prova e o
// gabarito nos catálogos. Uma conferência sem prova ou gabarito catalogado
// fica sem publicação no deploy; a que ainda não pode ser publicada espera
// em held/.
const REVIEWS = "data/agent-reviews";
const HELD = path.join(REVIEWS, "held");
const CATALOGS = ["data/official-sources.json", "data/auxiliary-sources.json", "data/poscomp-sources.json"];
const readJson = (file: string) => JSON.parse(readFileSync(file, "utf8"));
const catalogIds = (file: string) => (readJson(file).documents as { id: string }[]).map((doc) => doc.id);

const bootstrapCatalog = new Set(CATALOGS.filter((file) => existsSync(file)).flatMap(catalogIds));
const poscompCatalog = new Set(catalogIds("data/poscomp-sources.json"));
const jsonFiles = (dir: string) => (existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith(".json")) : []);
/** Os mesmos arquivos que o bootstrap lê. */
const topLevelReviews = (await publishedReviewFiles(REVIEWS)).map((file) => path.basename(file));
const examOf = (file: string) => String(readJson(file).document);

test("every review the deploy bootstrap publishes has its exam and key in a catalog it reads", () => {
  assert.ok(topLevelReviews.length > 0);
  for (const name of topLevelReviews) {
    const exam = examOf(path.join(REVIEWS, name));
    const answerKey = exam.replace(/-exam$/, "-answer-key");
    assert.ok(
      bootstrapCatalog.has(exam) && bootstrapCatalog.has(answerKey),
      `${name}: ${exam} ou seu gabarito fora dos catálogos (${CATALOGS.join(", ")}). Deixe a conferência em ${HELD}/.`,
    );
  }
});

test("the POSCOMP 2022–2026 pilot is published and held reviews stay out of the bootstrap", () => {
  for (const year of [2022, 2023, 2024, 2025, 2026])
    assert.ok(topLevelReviews.includes(`poscomp-${year}-exam.json`), `POSCOMP ${year} fora da publicação`);
  for (const name of jsonFiles(HELD)) {
    assert.ok(!topLevelReviews.includes(name), `${name} aparece também no nível de cima`);
    assert.ok(poscompCatalog.has(examOf(path.join(HELD, name))), `${name}: prova fora do catálogo do POSCOMP`);
  }
});
