// Cópia de renderização sem a marcação de gabarito (POSCOMP 2011–2014).
// As cópias da SBC pintam de vermelho a alternativa correta; os recortes
// precisam sair sem essa pista. A cópia é gerada localmente pelo script do
// repositório e serve só para desenhar páginas: texto e procedência continuam
// vindo do PDF original catalogado.
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

export const ANSWER_MARKS_ALGORITHM = "RED_ANSWER_MARKS_TO_BLACK_V1";
export const ANSWER_MARK_STYLES = new Set(["RED_FILL"]);
const repository = fileURLToPath(new URL("../../", import.meta.url));
const run = promisify(execFile);
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

/** Verdadeiro quando o catálogo avisa que o PDF traz a resposta assinalada. */
export function hasAnswerMarks(document) {
  if (document.answerMarks === undefined) return false;
  if (!ANSWER_MARK_STYLES.has(document.answerMarks))
    throw new Error(`${document.id}: answerMarks desconhecido (${document.answerMarks}).`);
  return true;
}

/** Confere o recibo do subprocesso contra os arquivos que de fato existem. */
export function validateRenderCopyReceipt(receipt, expected) {
  const pages = receipt?.pages;
  if (receipt?.schemaVersion !== 1 || receipt.algorithm !== ANSWER_MARKS_ALGORITHM ||
    receipt.derivedFrom?.sha256 !== expected.originalSha256 ||
    receipt.output?.sha256 !== expected.outputSha256 ||
    receipt.output?.file !== expected.outputFileName ||
    receipt.generatorSha256 !== expected.generatorSha256 ||
    !Array.isArray(pages) || pages.length === 0 ||
    pages.some((page) => !Number.isInteger(page.page) || !(page.fill > 0)))
    throw new Error("O recibo da cópia de renderização não corresponde aos arquivos.");
  return receipt;
}

/** Gera a cópia sem marcação em `workDirectory` e devolve caminho e recibo. */
export async function createAnswerFreeRenderCopy({ document, originalPath, workDirectory,
  python = "python3" }, runner = run) {
  const original = await readFile(originalPath);
  if (sha256(original) !== document.sha256)
    throw new Error("O PDF original da cópia de renderização não corresponde ao catálogo.");
  const script = join(repository, "scripts/hide-answer-marks.py");
  const output = join(workDirectory, `${document.id}.render.pdf`);
  try {
    await runner(python, ["-I", script, originalPath, output], { timeout: 60000, maxBuffer: 1024 * 1024 });
  } catch {
    throw new Error("Não foi possível gerar a cópia sem marcação. Confira Python com pypdf 6.10.0 (scripts/requirements-pdf.txt).");
  }
  const receipt = validateRenderCopyReceipt(JSON.parse(await readFile(`${output}.json`, "utf8")), {
    originalSha256: document.sha256,
    outputFileName: basename(output),
    outputSha256: sha256(await readFile(output)),
    generatorSha256: sha256(await readFile(script)),
  });
  return { path: output, receipt };
}
