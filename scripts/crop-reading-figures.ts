// Figuras da leitura estruturada (LEIT-1, ADR-021): recorta cada caixa listada
// em data/question-readings/<prova>.json e regrava o arquivo com o registro das
// figuras (scripts/lib/reading-figures.ts). O PDF é achado pelo SHA-256 da
// leitura e conferido antes de ser lido. Uso de desenvolvimento, antes da
// conferência:
//   npm run crop:readings -- --document <prova> [--sources .local/sources]
// Precisa de pdftoppm (poppler-utils), convert e identify (ImageMagick).
import path from "node:path";
import { parseArgs } from "node:util";
import { READING_FOLDERS } from "./lib/publish-reading.js";
import { cropReadingFigures } from "./lib/reading-figures.js";

const USAGE = "Uso: npm run crop:readings -- --document <prova> [--sources .local/sources]";

function options(argv: string[]) {
  const { values } = parseArgs({ args: argv, options: {
    document: { type: "string" },
    sources: { type: "string", default: ".local/sources" },
  } });
  if (!values.document || !/^[a-z0-9-]{1,150}$/.test(values.document)) throw new Error(USAGE);
  return { document: values.document, sources: values.sources ?? ".local/sources" };
}

async function main() {
  const { document, sources } = options(process.argv.slice(2));
  const summary = await cropReadingFigures(document, {
    reading: path.join(READING_FOLDERS.readings, `${document}.json`),
    manifest: path.join(READING_FOLDERS.manifests, `${document}.json`),
    figures: path.join(READING_FOLDERS.figures, document),
    sources,
  });
  console.log(`${document}: ${summary.questions} questões válidas, ${summary.figures} figuras (${(summary.bytes / 1024).toFixed(0)} KB).`);
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
