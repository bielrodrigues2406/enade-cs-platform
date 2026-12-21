// Recorte de uma caixa do PDF em WebP sem perda e sem metadados, com o registro
// que os manifestos guardam. Usado pelos extratores de objetivas e discursivas
// e pelas figuras da leitura conferida (ADR-021).
// Precisa de pdftoppm (poppler-utils), convert e identify (ImageMagick).
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const round = (value) => Math.round(value * 100) / 100;

/** Caixa em pontos com duas casas, a precisão gravada nos registros de recorte. */
export const roundBox = (box) => ({ x0: round(box.x0), y0: round(box.y0), x1: round(box.x1), y1: round(box.y1) });

/** Registro de um recorte já gravado: caixa em pontos (duas casas), pixels, bytes e SHA-256. */
export async function cropRecord(file, box) {
  const bytes = await readFile(file);
  const { stdout } = await run("identify", ["-format", "%w %h", file]);
  const [width, height] = stdout.trim().split(" ").map(Number);
  return {
    file: path.basename(file),
    page: box.page,
    box: roundBox(box),
    width,
    height,
    byteSize: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
}

/**
 * Recorta `box` (página e coordenadas em pontos) do PDF a `dpi` e grava `file`.
 * Os pixels seguem o arredondamento que a API confere em parseCropList:
 * round(x1 · dpi/72) − round(x0 · dpi/72). `work` guarda o PNG intermediário.
 */
export async function renderBox(pdf, box, file, { dpi, work }) {
  const scale = dpi / 72;
  const px = (value) => Math.round(value * scale);
  const png = path.join(work, path.basename(file, ".webp"));
  await run("pdftoppm", ["-r", String(dpi), "-f", String(box.page), "-l", String(box.page),
    "-x", String(px(box.x0)), "-y", String(px(box.y0)),
    "-W", String(px(box.x1) - px(box.x0)), "-H", String(px(box.y1) - px(box.y0)),
    "-png", "-singlefile", pdf, png]);
  await run("convert", [`${png}.png`, "-strip", "-define", "webp:lossless=true", "-define", "webp:method=6", file]);
  await rm(`${png}.png`);
  return cropRecord(file, box);
}
