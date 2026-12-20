// Publica a leitura estruturada conferida de uma prova (LEIT-1, ADR-021).
// Uso administrativo, sem rota HTTP:
//   npm run publish:readings -- --review data/question-reading-reviews/<prova>.json
// A leitura (data/question-readings/<prova>.json), as figuras
// (data/question-reading-figures/<prova>/) e o manifesto de recortes ficam
// commitados. As questões da prova precisam estar publicadas (publish:assisted).
import { db } from "../apps/api/src/database.js";
import { describeReadings, publishReadingReview } from "./lib/publish-reading.js";

function reviewFile(argv: string[]) {
  if (argv.length !== 2 || argv[0] !== "--review")
    throw new Error("Uso: npm run publish:readings -- --review data/question-reading-reviews/<prova>.json");
  return argv[1];
}

try {
  const summary = await publishReadingReview(reviewFile(process.argv.slice(2)));
  console.log(describeReadings(summary));
  if (summary.rejected.length) process.exitCode = 1;
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  await db.end();
}
