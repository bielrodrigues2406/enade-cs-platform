// Conferências publicadas: só os .json do nível de cima de data/agent-reviews.
// As subpastas ficam de fora: explanations/ e superseded/, e held/ (conferidas,
// mas ainda sem publicação liberada). O bootstrap publica estes arquivos e a
// estante só tem capa de prova publicada; os dois leem a regra daqui.
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

export const REVIEWS_DIRECTORY = "data/agent-reviews";

/** Arquivos de conferência publicados, em ordem alfabética. */
export async function publishedReviewFiles(directory = REVIEWS_DIRECTORY) {
  const entries = await readdir(directory, { withFileTypes: true });
  return entries.filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => join(directory, entry.name)).sort();
}

/** Provas com ao menos uma conferência publicada. */
export async function publishedExams(directory = REVIEWS_DIRECTORY) {
  const exams = new Set();
  for (const file of await publishedReviewFiles(directory))
    exams.add(String(JSON.parse(await readFile(file, "utf8")).document ?? ""));
  return exams;
}
