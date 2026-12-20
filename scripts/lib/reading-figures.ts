// Figuras da leitura estruturada (LEIT-1, ADR-021). Recorta do PDF oficial, a
// 300 DPI e em WebP sem perda, cada caixa listada no arquivo de leitura,
// completa no arquivo o nome, os pixels, o tamanho e o SHA-256 de cada figura e
// valida a leitura como a publicação fará. Usado pelo crop-reading-figures.
// Precisa de pdftoppm (poppler-utils), convert e identify (ImageMagick).
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { parsePageGeometry } from "../../apps/api/src/assisted-publication-validation.js";
import { FIGURE_DPI, parseReading } from "../../apps/api/src/question-reading.js";
import { renderBox, roundBox } from "./pdf-crop.mjs";

type FigureBox = { page: number; box: { x0: number; y0: number; x1: number; y1: number } };
type ReadingFile = { document: string; examSha256: string; items: { key: string; figures: FigureBox[] }[] };

export type ReadingFigurePaths = {
  /** Arquivo de leitura, regravado com o registro de cada figura. */
  reading: string;
  /** Manifesto de recortes da mesma prova: dá a geometria das páginas. */
  manifest: string;
  /** Pasta das figuras da prova, trocada inteira só depois da validação. */
  figures: string;
  /** Pasta com o PDF oficial em `<sha256>.pdf`. */
  sources: string;
};

export type ReadingFigureSummary = { questions: number; figures: number; bytes: number };

/** Mesma forma de chave do validador; a chave vira nome de arquivo. */
const KEY = /^Q[1-9][0-9]{0,3}$/;

const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const json = async (file: string) => JSON.parse(await readFile(file, "utf8"));

/** O PDF oficial na pasta de fontes, pelo SHA-256 da leitura, conferido antes de qualquer recorte. */
async function officialPdf(sources: string, examSha256: string): Promise<string> {
  if (!/^[0-9a-f]{64}$/.test(examSha256)) throw new Error("SHA-256 da prova inválido na leitura.");
  const file = path.join(sources, `${examSha256}.pdf`);
  if (sha256(await readFile(file)) !== examSha256) throw new Error(`${file}: o conteúdo não confere com o SHA-256 da leitura.`);
  return file;
}

/**
 * Recorta em `directory` cada caixa da leitura e troca a caixa pelo registro do
 * recorte. A caixa é arredondada antes do recorte, na precisão que o registro
 * grava: a próxima execução lê a mesma caixa e gera os mesmos bytes.
 */
async function cropFigures(reading: ReadingFile, pdf: string, directory: string): Promise<number> {
  const work = await mkdtemp(path.join(tmpdir(), "reading-figures-"));
  let bytes = 0;
  try {
    for (const item of reading.items) {
      if (!KEY.test(item.key)) throw new Error(`Chave inválida na leitura: ${item.key}`);
      const figures = [];
      for (const [index, { page, box }] of item.figures.entries()) {
        const file = path.join(directory, `${item.key}-f${index + 1}.webp`);
        figures.push(await renderBox(pdf, { page, ...roundBox(box) }, file, { dpi: FIGURE_DPI, work }));
      }
      item.figures = figures;
      bytes += figures.reduce((sum, figure) => sum + figure.byteSize, 0);
    }
  } finally {
    await rm(work, { recursive: true, force: true });
  }
  return bytes;
}

/** Põe `staged` no lugar de `target`. Se a troca falhar, a pasta anterior volta. */
async function replaceDirectory(staged: string, target: string) {
  const previous = `${staged}.previous`;
  const hadPrevious = await rename(target, previous).then(() => true, (error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return false;
    throw error;
  });
  try {
    await rename(staged, target);
  } catch (error) {
    if (hadPrevious) await rename(previous, target);
    throw error;
  }
  await rm(previous, { recursive: true, force: true });
}

/**
 * Recorta as figuras da prova e regrava o arquivo de leitura. Tudo é gerado ao
 * lado da pasta final e só a substitui depois de validado: um erro deixa as
 * figuras e o arquivo de leitura anteriores como estavam.
 */
export async function cropReadingFigures(document: string, paths: ReadingFigurePaths): Promise<ReadingFigureSummary> {
  const reading: ReadingFile = await json(paths.reading);
  const manifest = await json(paths.manifest);
  if (reading.document !== document || manifest.document !== document || manifest.examSha256 !== reading.examSha256)
    throw new Error("A leitura e o manifesto de recortes precisam ser da mesma prova.");
  const pdf = await officialPdf(paths.sources, reading.examSha256);

  await mkdir(path.dirname(paths.figures), { recursive: true });
  const staged = await mkdtemp(`${paths.figures}.staging-`);
  const stagedReading = `${staged}.json`;
  try {
    const bytes = await cropFigures(reading, pdf, staged);
    parseReading(reading, parsePageGeometry(manifest.renderer, manifest.renderer?.pages?.length ?? 0));
    await writeFile(stagedReading, JSON.stringify(reading, null, 2) + "\n");
    await replaceDirectory(staged, paths.figures);
    await rename(stagedReading, paths.reading);
    const figures = reading.items.reduce((sum, item) => sum + item.figures.length, 0);
    return { questions: reading.items.length, figures, bytes };
  } finally {
    await rm(staged, { recursive: true, force: true });
    await rm(stagedReading, { force: true });
  }
}
