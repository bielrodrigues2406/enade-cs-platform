import { fail } from "./api-error.js";
import { closedRecord, SHA, type JsonRecord } from "./assisted-publication-validation.js";
import type { CatalogDocument } from "./source-catalog.js";

/**
 * Recibo da cópia de renderização sem a marcação de gabarito (POS-PUB2).
 *
 * As cópias da SBC de 2011–2014 pintam de vermelho a alternativa correta. O
 * extrator recorta as questões de uma cópia em que `scripts/hide-answer-marks.py`
 * troca só esse vermelho por preto e grava o recibo em `renderCopy` no
 * manifesto de recortes. A imagem de produção não tem Python, então a
 * publicação não refaz a cópia: confere o recibo contra o catálogo e contra o
 * gerador fixado abaixo. A reprodução da cópia a partir do PDF original fica no
 * teste `tests/render-copy-receipt.test.ts`, quando o PDF está disponível.
 */

/** SHA-256 de `scripts/hide-answer-marks.py`. Mudar o gerador exige refazer os recortes. */
export const RENDER_COPY_GENERATOR_SHA256 = "23c4bd36c9f83fa6e880ca14331b06168fed68880413144bc49ee78c34315412";
export const RENDER_COPY_ALGORITHM = "RED_ANSWER_MARKS_TO_BLACK_V1";
const PYPDF_VERSION = "6.10.0";
const TOOL = `scripts/hide-answer-marks.py com pypdf ${PYPDF_VERSION}`;
const PURPOSE = "Somente recortes; texto, páginas e procedência vêm do PDF original.";
const ANSWER_MARK_STYLES = new Set(["RED_FILL"]);
const LABEL = "Recibo da cópia de renderização";

export type RenderCopyPage = { page: number; fill: number; stroke: number };
export type RenderCopyReceipt = { outputSha256: string; pages: RenderCopyPage[] };

/** Verdadeiro quando o catálogo avisa que o PDF traz a resposta assinalada. */
export function hasAnswerMarks(exam: CatalogDocument): boolean {
  if (exam.answerMarks === undefined) return false;
  if (!ANSWER_MARK_STYLES.has(exam.answerMarks))
    fail(`${exam.id}: marcação de resposta desconhecida no catálogo.`, 409);
  return true;
}

/**
 * Exige o recibo nas provas com resposta assinalada e o recusa nas demais.
 * Devolve `null` quando a prova não tem marcação.
 */
export function parseRenderCopyReceipt(value: unknown, exam: CatalogDocument): RenderCopyReceipt | null {
  if (!hasAnswerMarks(exam)) {
    if (value !== undefined) fail('Manifesto de recortes: campo inesperado "renderCopy".', 400);
    return null;
  }
  if (value === undefined)
    fail("A prova traz a resposta assinalada: os recortes precisam sair da cópia sem marcação (renderCopy).", 409);

  const receipt = closedRecord(value, [
    "schemaVersion", "algorithm", "generatorSha256", "pypdfVersion",
    "derivedFrom", "output", "pages", "tool", "purpose",
  ], LABEL);
  assertGenerator(receipt);
  const outputSha256 = assertFileBinding(receipt, exam);
  return { outputSha256, pages: parsePages(receipt.pages, exam.pageCount) };
}

function assertGenerator(receipt: JsonRecord): void {
  if (
    receipt.schemaVersion !== 1 || receipt.algorithm !== RENDER_COPY_ALGORITHM ||
    receipt.generatorSha256 !== RENDER_COPY_GENERATOR_SHA256 ||
    receipt.pypdfVersion !== PYPDF_VERSION || receipt.tool !== TOOL || receipt.purpose !== PURPOSE
  )
    fail(`${LABEL}: gerador, versão ou algoritmo diferente do fixado no repositório.`, 409);
}

/** A cópia deriva do PDF catalogado e é outro arquivo, com o nome que o extrator dá. */
function assertFileBinding(receipt: JsonRecord, exam: CatalogDocument): string {
  const original = closedRecord(receipt.derivedFrom, ["file", "sha256"], `${LABEL}: origem`);
  const output = closedRecord(receipt.output, ["file", "sha256"], `${LABEL}: cópia`);
  if (original.file !== `${exam.id}.pdf` || original.sha256 !== exam.sha256)
    fail(`${LABEL}: a cópia não deriva do PDF catalogado.`, 409);
  const outputSha256 = output.sha256;
  if (
    output.file !== `${exam.id}.render.pdf` || typeof outputSha256 !== "string" ||
    !SHA.test(outputSha256) || outputSha256 === exam.sha256
  )
    return fail(`${LABEL}: cópia sem nome ou SHA-256 próprios.`, 409);
  return outputSha256;
}

/** Páginas com marcação trocada: em ordem, sem repetição, dentro da prova e com troca de preenchimento. */
function parsePages(value: unknown, pageCount: number | undefined): RenderCopyPage[] {
  if (!Array.isArray(value) || value.length === 0) fail(`${LABEL}: lista de páginas vazia.`, 409);
  let previous = 0;
  return (value as unknown[]).map((raw) => {
    const entry = closedRecord(raw, ["page", "fill", "stroke"], `${LABEL}: página`);
    const { page, fill, stroke } = entry;
    if (
      !Number.isInteger(page) || (page as number) <= previous ||
      (pageCount !== undefined && (page as number) > pageCount) ||
      !Number.isInteger(fill) || (fill as number) < 1 ||
      !Number.isInteger(stroke) || (stroke as number) < 0
    )
      fail(`${LABEL}: página inválida.`, 409);
    previous = page as number;
    return { page: page as number, fill: fill as number, stroke: stroke as number };
  });
}
