// Publica a conferência de uma leitura estruturada (LEIT-1, ADR-021) a partir
// dos arquivos do repositório: a leitura do extrator, as figuras recortadas e
// o manifesto de recortes da prova (geometria das páginas). Usado pelo
// publish-readings e pelo bootstrap-content.
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { publishReadings, type ReadingPublicationSummary } from "../../apps/api/src/question-reading-publication.js";
import { publishedReviewFiles } from "./published-reviews.mjs";

export const READING_FOLDERS = {
  readings: "data/question-readings",
  figures: "data/question-reading-figures",
  /** Só o nível de cima é publicado; `held/` espera a liberação de Gabriel. */
  reviews: "data/question-reading-reviews",
  manifests: "data/question-crop-manifests",
};

const json = async (file: string) => JSON.parse(await readFile(file, "utf8"));

/** Conferências de leitura liberadas (nível de cima da pasta), em ordem alfabética. */
export async function readingReviewFiles(): Promise<string[]> {
  return publishedReviewFiles(READING_FOLDERS.reviews).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
}

export async function publishReadingReview(reviewFile: string): Promise<ReadingPublicationSummary> {
  const review = await json(reviewFile);
  const document = String(review.document ?? "");
  if (!/^[a-z0-9-]{1,150}$/.test(document)) throw new Error(`Prova inválida na conferência ${reviewFile}.`);
  const readingBytes = await readFile(path.join(READING_FOLDERS.readings, `${document}.json`));
  return publishReadings({
    review,
    reading: JSON.parse(readingBytes.toString("utf8")),
    readingSha256: createHash("sha256").update(readingBytes).digest("hex"),
    manifest: await json(path.join(READING_FOLDERS.manifests, `${document}.json`)),
    readFigure: (file) => {
      if (!/^Q[0-9]{1,4}-f[0-9]{1,2}\.webp$/.test(file)) throw new Error(`Nome de figura inválido: ${file}`);
      return readFile(path.join(READING_FOLDERS.figures, document, file));
    },
  });
}

export function describeReadings(summary: ReadingPublicationSummary): string {
  const lines = [
    `${summary.document} (leitura): ${summary.published.length} publicadas, ${summary.unchanged.length} sem mudança, ` +
      `${summary.withdrawn.length} retiradas, ${summary.blocked.length} bloqueadas na conferência, ` +
      `${summary.rejected.length} recusadas na publicação (extração ${summary.extractor}, conferência ${summary.reviewer}).`,
  ];
  for (const item of summary.rejected) lines.push(`  recusada ${item.key}: ${item.reason}`);
  for (const item of summary.blocked) lines.push(`  bloqueada ${item.key}: ${item.reason}`);
  return lines.join("\n");
}
