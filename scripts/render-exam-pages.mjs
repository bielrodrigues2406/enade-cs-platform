#!/usr/bin/env node
// Páginas de uma prova já publicada, para abrir o caderno na web (ADR-025): o PDF
// oficial inteiro em imagens, com a posição de cada questão e de cada letra.
//
// Uso: npm run render:pages -- <documento> --pdf <arquivo.pdf>
// Precisa de pdftoppm (poppler-utils) e de convert e identify (ImageMagick).
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { availableParallelism, tmpdir } from "node:os";
import path from "node:path";
import { parseArgs, promisify } from "node:util";
import { printedQuestions } from "./lib/exam-pages.mjs";

const run = promisify(execFile);

const USAGE = "Uso: npm run render:pages -- <documento> --pdf <arquivo.pdf>";
/** Nítida numa tela 2x com o caderno aberto a 540 px por página. */
const WIDTH = 1080;
const RENDER_DPI = 200;
/** A capa é colorida. O miolo é impresso em preto: 16 tons bastam e pesam menos. */
const COVER = ["-quality", "80"];
const INNER = ["-colorspace", "Gray", "-colors", "16", "-define", "webp:lossless=true", "-define", "webp:method=6"];

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));

/** Uma página do PDF em WebP. O nome é o número da página no caderno. */
async function renderPage(pdf, page, work, output) {
  const png = path.join(work, String(page));
  await run("pdftoppm", ["-f", String(page), "-l", String(page), "-r", String(RENDER_DPI), "-png", "-singlefile", pdf, png]);
  const file = `${String(page).padStart(2, "0")}.webp`;
  const target = path.join(output, file);
  await run("convert", [`${png}.png`, "-resize", `${WIDTH}x`, "-strip", ...(page === 1 ? COVER : INNER), target]);
  return { file, sha256: sha256(await readFile(target)) };
}

async function renderPages(pdf, total, output) {
  const work = await mkdtemp(path.join(tmpdir(), "exam-pages-"));
  const pages = [];
  try {
    while (pages.length < total) {
      const batch = Array.from({ length: Math.min(availableParallelism(), total - pages.length) }, (_, index) => pages.length + index + 1);
      pages.push(...await Promise.all(batch.map((page) => renderPage(pdf, page, work, output))));
    }
  } finally { await rm(work, { recursive: true, force: true }); }
  return pages;
}

async function main() {
  const { positionals: [document], values: { pdf } } = parseArgs({ allowPositionals: true, options: { pdf: { type: "string" } } });
  if (!document || !pdf) throw new Error(USAGE);
  const manifest = await readJson(`data/question-crop-manifests/${document}.json`);
  const pageMap = await readJson(`data/page-maps/${document}.json`);
  if (sha256(await readFile(pdf)) !== manifest.examSha256) throw new Error("O PDF não é o que gerou os recortes desta prova.");
  const output = path.join("data", "exam-pages", document);
  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  const pages = await renderPages(pdf, manifest.renderer.pages.length, output);
  const { stdout } = await run("identify", ["-format", "%w %h", path.join(output, pages[0].file)]);
  const [width, height] = stdout.split(" ").map(Number);
  const booklet = { schemaVersion: 1, document, examSha256: manifest.examSha256, width, height, pages, questions: printedQuestions(manifest, pageMap) };
  await writeFile(path.join(output, "manifest.json"), `${JSON.stringify(booklet)}\n`);
  console.log(`${document}: ${pages.length} páginas, ${booklet.questions.length} objetivas.`);
}

await main();
