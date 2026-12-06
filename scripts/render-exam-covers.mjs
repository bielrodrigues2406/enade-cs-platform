#!/usr/bin/env node
// Capas das provas para a estante da página inicial: a página 1 de cada
// caderno oficial publicado (com conferência no nível de cima de
// data/agent-reviews), em WebP de 300 e 600 px de largura. O PDF é achado pelo SHA-256 do inventário de estudo e conferido
// antes de ser lido. As imagens e o manifesto vão para data/exam-covers, como
// os recortes das questões (ADR-010), e a API as serve só para edições públicas.
//
// Uso: node scripts/render-exam-covers.mjs [--sources .local/sources] [--output data/exam-covers]
// Precisa de pdftoppm (poppler-utils) e convert (ImageMagick).
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs, promisify } from "node:util";
import { publishedExams } from "./lib/published-reviews.mjs";

const run = promisify(execFile);

const WIDTHS = [300, 600];
/** A4 a 150 dpi tem 1240 px: sobra resolução para reduzir a 600 px sem serrilhar. */
const RENDER_DPI = 150;
const WEBP_QUALITY = 80;
/**
 * Cadernos cuja página 1 já é a questão 1, sem capa (conferido no PDF). A
 * imagem existe assim mesmo, e o manifesto diz `titlePage: false` para a web
 * não pôr o caderno na frente do leque.
 */
const PAGE_ONE_IS_QUESTION = new Set(["poscomp-2026-exam"]);

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

async function toolVersion(command, args) {
  const { stdout, stderr } = await run(command, args);
  return (stdout || stderr).split("\n")[0].trim();
}

/**
 * Cadernos publicados, na ordem do inventário. A capa acompanha a publicação:
 * quem tira uma conferência de held/ gera a capa no mesmo commit.
 */
async function publishedEditions() {
  const inventory = JSON.parse(await readFile("data/study-analysis/inventory.json", "utf8"));
  const published = await publishedExams();
  return inventory.editions.filter((edition) => published.has(edition.document))
    .map(({ document, sha256: pdfSha256 }) => ({ document, pdfSha256 }));
}

/** Bytes do PDF oficial, ou null se ele não estiver na pasta ou tiver outro hash. */
async function officialPdf(sources, edition) {
  const path = join(sources, `${edition.pdfSha256}.pdf`);
  const bytes = await readFile(path).catch(() => null);
  if (!bytes) return null;
  if (sha256(bytes) !== edition.pdfSha256) throw new Error(`${path}: o conteúdo não confere com o SHA-256 do nome.`);
  return path;
}

async function renderFirstPage(pdfPath, work) {
  const png = join(work, "page");
  await run("pdftoppm", ["-f", "1", "-l", "1", "-r", String(RENDER_DPI), "-png", "-singlefile", pdfPath, png]);
  return `${png}.png`;
}

async function writeWebp(png, width, output, file) {
  const path = join(output, file);
  await run("convert", [png, "-resize", `${width}x`, "-strip", "-quality", String(WEBP_QUALITY), path]);
  const bytes = await readFile(path);
  const [, height] = (await toolVersion("identify", ["-format", "%w %h", path])).split(" ").map(Number);
  return { file, width, height, sha256: sha256(bytes), bytes: bytes.length };
}

async function main() {
  const { values } = parseArgs({ options: {
    sources: { type: "string", default: ".local/sources" },
    output: { type: "string", default: "data/exam-covers" },
  } });
  const output = resolve(values.output);
  await mkdir(output, { recursive: true });
  for (const file of await readdir(output)) if (file.endsWith(".webp")) await rm(join(output, file));
  const work = await mkdtemp(join(tmpdir(), "exam-covers-"));
  const covers = [];
  const missing = [];
  try {
    for (const edition of await publishedEditions()) {
      const pdfPath = await officialPdf(resolve(values.sources), edition);
      if (!pdfPath) { missing.push(edition.document); continue; }
      const png = await renderFirstPage(pdfPath, work);
      const images = [];
      for (const width of WIDTHS) images.push(await writeWebp(png, width, output, `${edition.document}-${width}.webp`));
      covers.push({ ...edition, titlePage: !PAGE_ONE_IS_QUESTION.has(edition.document), images });
      console.log(`${edition.document}: ${images.map((image) => `${image.width}×${image.height}`).join(", ")}`);
    }
  } finally { await rm(work, { recursive: true, force: true }); }
  const renderer = {
    page: 1, dpi: RENDER_DPI, format: "image/webp", quality: WEBP_QUALITY,
    pdftoppm: await toolVersion("pdftoppm", ["-v"]), imagemagick: await toolVersion("convert", ["-version"]),
  };
  await writeFile(join(output, "manifest.json"), `${JSON.stringify({ schemaVersion: 1, renderer, covers }, null, 2)}\n`);
  console.log(`${covers.length} capas em ${values.output}`);
  if (missing.length) console.log(`Sem o PDF em ${values.sources}: ${missing.join(", ")}`);
}

await main();
