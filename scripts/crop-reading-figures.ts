// Figuras da leitura estruturada (LEIT-1, ADR-021). Recorta do PDF oficial, a
// 300 DPI e em WebP sem perda, cada caixa listada em
// data/question-readings/<prova>.json, completa no próprio arquivo o nome, os
// pixels, o tamanho e o SHA-256 de cada figura e valida a leitura como a
// publicação fará. O PDF é achado pelo SHA-256 da leitura e conferido antes de
// ser lido. Uso de desenvolvimento, antes da conferência:
//   npm run crop:readings -- --document <prova> [--sources .local/sources]
// Precisa de pdftoppm (poppler-utils), convert e identify (ImageMagick).
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { parsePageGeometry } from "../apps/api/src/assisted-publication-validation.js";
import { FIGURE_DPI, parseReading } from "../apps/api/src/question-reading.js";
import { renderBox } from "./lib/pdf-crop.mjs";
import { READING_FOLDERS } from "./lib/publish-reading.js";

type FigureBox = { page: number; box: { x0: number; y0: number; x1: number; y1: number } };
type ReadingFile = { document: string; examSha256: string; items: { key: string; figures: FigureBox[] }[] };

const USAGE = "Uso: npm run crop:readings -- --document <prova> [--sources .local/sources]";
/** Mesma forma de chave do validador; a chave vira nome de arquivo. */
const KEY = /^Q[1-9][0-9]{0,3}$/;

const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const json = async (file: string) => JSON.parse(await readFile(file, "utf8"));

function options(argv: string[]) {
  const { values } = parseArgs({ args: argv, options: {
    document: { type: "string" },
    sources: { type: "string", default: ".local/sources" },
  } });
  if (!values.document || !/^[a-z0-9-]{1,150}$/.test(values.document)) throw new Error(USAGE);
  return { document: values.document, sources: values.sources ?? ".local/sources" };
}

/** O PDF oficial na pasta de fontes, pelo SHA-256 da leitura, conferido antes de qualquer recorte. */
async function officialPdf(sources: string, examSha256: string): Promise<string> {
  if (!/^[0-9a-f]{64}$/.test(examSha256)) throw new Error("SHA-256 da prova inválido na leitura.");
  const file = path.join(sources, `${examSha256}.pdf`);
  if (sha256(await readFile(file)) !== examSha256) throw new Error(`${file}: o conteúdo não confere com o SHA-256 da leitura.`);
  return file;
}

/** Recria a pasta de figuras da prova e troca cada caixa da leitura pelo registro do recorte. */
async function cropFigures(reading: ReadingFile, pdf: string, directory: string): Promise<number> {
  await rm(directory, { recursive: true, force: true });
  await mkdir(directory, { recursive: true });
  const work = await mkdtemp(path.join(tmpdir(), "reading-figures-"));
  let bytes = 0;
  try {
    for (const item of reading.items) {
      if (!KEY.test(item.key)) throw new Error(`Chave inválida na leitura: ${item.key}`);
      const figures = [];
      for (const [index, { page, box }] of item.figures.entries()) {
        const file = path.join(directory, `${item.key}-f${index + 1}.webp`);
        figures.push(await renderBox(pdf, { page, ...box }, file, { dpi: FIGURE_DPI, work }));
      }
      item.figures = figures;
      bytes += figures.reduce((sum, figure) => sum + figure.byteSize, 0);
    }
  } finally {
    await rm(work, { recursive: true, force: true });
  }
  return bytes;
}

async function main() {
  const { document, sources } = options(process.argv.slice(2));
  const readingFile = path.join(READING_FOLDERS.readings, `${document}.json`);
  const reading: ReadingFile = await json(readingFile);
  const manifest = await json(path.join(READING_FOLDERS.manifests, `${document}.json`));
  if (reading.document !== document || manifest.document !== document || manifest.examSha256 !== reading.examSha256)
    throw new Error("A leitura e o manifesto de recortes precisam ser da mesma prova.");
  const pdf = await officialPdf(sources, reading.examSha256);
  const bytes = await cropFigures(reading, pdf, path.join(READING_FOLDERS.figures, document));
  parseReading(reading, parsePageGeometry(manifest.renderer, manifest.renderer?.pages?.length ?? 0));
  await writeFile(readingFile, JSON.stringify(reading, null, 2) + "\n");
  const figures = reading.items.reduce((sum, item) => sum + item.figures.length, 0);
  console.log(`${document}: ${reading.items.length} questões válidas, ${figures} figuras (${(bytes / 1024).toFixed(0)} KB).`);
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
