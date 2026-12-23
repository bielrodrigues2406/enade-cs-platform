// Gera o mapa da página de uma prova já recortada (ADR-024): para cada recorte, a posição das palavras,
// das figuras e das alternativas A–E, tirada do PDF oficial. Não lê, não transcreve e não publica nada.
// Uso: npm run build:page-maps -- <documento> --pdf <arquivo.pdf> [--only Q9,Q12]
// Precisa de pdftotext e pdftohtml (poppler-utils) e de convert (ImageMagick).
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs, promisify } from "node:util";
import { annotatePdfOptionFonts, parseBboxHtml } from "./lib/extraction-layout.mjs";
import { parsePgm } from "./lib/extraction-graphics.mjs";
import { bodyMetrics, linesOf, parseFonts, wordsInCrop } from "./lib/page-map-lines.mjs";
import { returnCrumbs, separateDrawings } from "./lib/page-map-drawings.mjs";
import { blocksOf, tagOptions } from "./lib/page-map-blocks.mjs";

const run = promisify(execFile);
const BUFFER = { maxBuffer: 256 * 1024 * 1024 };
const LETTERS = "ABCDE";

const USAGE = "Uso: npm run build:page-maps -- <documento> --pdf <arquivo.pdf> [--only Q9,Q12]";

function readArguments() {
  const { positionals: [document], values: { pdf, only } } = parseArgs({
    allowPositionals: true, options: { pdf: { type: "string" }, only: { type: "string" } },
  });
  if (!document || !pdf) throw new Error(USAGE);
  return { document, pdf, only: only?.split(",") };
}

/** Confere que o PDF é o mesmo de que saíram os recortes e lê as palavras e as fontes dele. */
async function readPdf(pdf, expectedSha256) {
  const sha256 = createHash("sha256").update(await readFile(pdf)).digest("hex");
  if (sha256 !== expectedSha256) throw new Error("O PDF não é o que gerou os recortes desta prova.");
  const [{ stdout: bbox }, { stdout: xml }] = await Promise.all([
    run("pdftotext", ["-bbox", pdf, "-"], BUFFER), run("pdftohtml", ["-xml", "-i", "-stdout", pdf], BUFFER),
  ]);
  const { pages } = annotatePdfOptionFonts(parseBboxHtml(bbox), xml);
  return { pages, fonts: parseFonts(xml, pages) };
}

async function readInk(file) {
  const { stdout } = await run("convert", [file, "-colorspace", "Gray", "-depth", "8", "pgm:-"], { ...BUFFER, encoding: "buffer" });
  return parsePgm(stdout);
}

async function readFragment(fragment, directory, { pages, fonts }, dpi) {
  const ink = await readInk(path.join(directory, fragment.file));
  return { ink, words: wordsInCrop(pages[fragment.page - 1], fonts[fragment.page - 1], fragment, ink, dpi) };
}

function mapBlocks({ ink, words }, metrics) {
  const { drawings, text, crumbs } = separateDrawings(ink, words, metrics);
  returnCrumbs(text, crumbs, metrics);
  return blocksOf(linesOf(text), drawings, metrics);
}

/** Forma gravada: palavras em listas curtas, na ordem [esquerda, topo, direita, pé, linha de base, espaço]. */
function record({ kind, left, top, right, bottom, words, indent = 0, hanging = 0, ...rest }) {
  const block = { kind, box: [left, top, right, bottom], ...rest };
  if (kind !== "text") return block;
  return { ...block, indent, hanging, words: words.map((w) => [w.left, w.top, w.right, w.bottom, w.base, w.space]) };
}

/** O tamanho do texto é medido na questão inteira: um recorte só com figura e fonte não tem texto corrido. */
async function mapQuestion(item, directory, source, dpi) {
  const read = await Promise.all(item.fragments.map((fragment) => readFragment(fragment, directory, source, dpi)));
  const metrics = bodyMetrics(read.flatMap(({ words }) => words));
  const tagged = tagOptions(read.map((fragment) => mapBlocks(fragment, metrics)), LETTERS);
  return item.fragments.map(({ sha256, width, height }, index) => ({
    question: item.key, crop: sha256, width, height, xHeight: metrics.xHeight, blocks: tagged[index].map(record),
  }));
}

async function main() {
  const { document, pdf, only } = readArguments();
  const manifest = JSON.parse(await readFile(`data/question-crop-manifests/${document}.json`, "utf8"));
  const source = await readPdf(pdf, manifest.examSha256);
  const directory = `data/question-crops/${document}`;
  // Anulada ou retida não é publicada e não tem recorte no repositório.
  const files = new Set(await readdir(directory));
  const objective = manifest.items.filter(({ key, kind, fragments }) =>
    kind === "OBJECTIVE" && (!only || only.includes(key)) && fragments.every(({ file }) => files.has(file)));
  const pages = (await Promise.all(objective.map((item) => mapQuestion(item, directory, source, manifest.renderer.dpi)))).flat();
  await mkdir("data/page-maps", { recursive: true });
  const map = { schemaVersion: 1, document, examSha256: manifest.examSha256, pages };
  await writeFile(`data/page-maps/${document}.json`, `${JSON.stringify(map).replace(/(\{"question")/g, "\n$1")}\n`);
  const missing = objective.filter(({ key }) => !pages.some((page) => page.question === key && page.blocks.some(({ option }) => option)));
  console.log(`${objective.length} questões, ${pages.length} recortes; sem A–E: ${missing.map(({ key }) => key).join(", ") || "nenhuma"}`);
}

await main();
