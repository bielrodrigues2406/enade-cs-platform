import { createHash } from "node:crypto";
import { fail } from "./api-error.js";
import { object, text } from "./editorial.js";
import type { CatalogDocument } from "./source-catalog.js";

/**
 * Regras puras de validação e normalização da fila de importação de questões
 * (`CQ2-API2`). Sem acesso ao banco nem ao disco: concentra a checagem de
 * relatórios de extração, recibos Calibri, análises assistidas e montagem de
 * `machine_digest` determinístico.
 */

export const UUID = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
export const SHA = /^[a-f0-9]{64}$/;
export const KEY = /^[QD][1-9][0-9]{0,3}$/;
const CALIBRI_MAP_SHA256 = "f20d49d5a2c2f9a768d8139f7b37d36a13118744158433c3afce42a1bb5f8f05";
export const MAX_REPORT_BYTES = 8 * 1024 * 1024;
const MAX_ITEM_BYTES = 200_000;

export type IntakeContent = {
  title: string;
  topic: string;
  prompt: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  explanation: string;
  explanationCredit: string;
  keyPage: number | null;
};

export type AssistedReviewEntry = Record<string, unknown> & {
  key: string;
  examId: string;
  examSha256: string;
  author: string;
  topic: string;
  explanation: string;
  notes: string[];
  issues: { code: string; note: string }[];
  disposition: string;
};

export type ParsedReportEnvelope = {
  documentId: string;
  document: CatalogDocument & { sha256: string };
  completeness: Record<string, unknown>;
  extractionMetadata: unknown;
  warnings: unknown;
  hasDerivedText: boolean;
  rawItems: unknown[];
};

export type ParsedReportItem = {
  raw: Record<string, unknown>;
  key: string;
  number: number;
  kind: "OBJECTIVE" | "DISCURSIVE" | "UNKNOWN";
  pages: number[];
  flags: string[];
  status: string;
  prompt: string;
  choices: { id: string; text: string }[];
  correctOptionId: string;
  provenance: {
    examId: unknown;
    examSha256: unknown;
    answerKeyId: unknown;
    answerKeySha256: unknown;
    answerKeyDefinitive: unknown;
    answerKeyPage: unknown;
    answerKeyVariant: unknown;
  };
};

export function closedImportRecord(value: unknown, names: readonly string[]): Record<string, unknown> {
  const input = object(value);
  if (Object.keys(input).some((key) => !names.includes(key)))
    return fail("Há campos desconhecidos nos dados de importação.", 400);
  return input;
}

export function boundedInt(value: unknown, max: number, name: string, min = 1): number {
  if (!Number.isSafeInteger(value) || (value as number) < min || (value as number) > max)
    return fail(`${name} inválido.`, 400);
  return value as number;
}

export function stringList(value: unknown, name: string, maxItems = 100, maxLength = 160): string[] {
  if (!Array.isArray(value) || value.length > maxItems)
    return fail(`${name} inválidos.`, 400);
  return (value as unknown[]).map((v) => text(v, name, maxLength));
}

export function optionalImportText(value: unknown, name: string, max: number): string {
  return value === undefined || value === null ? "" : text(value, name, max, 0);
}

/** Serialização JSON com chaves ordenadas para preservar `machine_digest` determinístico. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    const input = value as Record<string, unknown>;
    return `{${Object.keys(input).sort().map((key) => `${JSON.stringify(key)}:${canonicalJson(input[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export const canonicalDigest = (value: unknown): string =>
  createHash("sha256").update(canonicalJson(value)).digest("hex");

export function assertCatalogBinding(exam: CatalogDocument, key: CatalogDocument): void {
  if (exam.family !== key.family) fail("A família do gabarito não corresponde à prova.", 400);
  if (exam.family === "PND") {
    const examType = /-pv-(\d+)$/.exec(exam.id)?.[1];
    const keyType = /-gb-(\d+)$/.exec(key.id)?.[1];
    if (!examType || examType !== keyType) fail("O tipo de gabarito não corresponde ao caderno da PND.", 400);
  }
}

/**
 * This receipt records a declared text derivation, not a signature or a source
 * verification. The temporary copy is not an official source or retained here.
 */
export function validateTextCopyEvidence(value: unknown, document: CatalogDocument): boolean {
  if (value === undefined) return false;
  const metadata = object(value);
  if (metadata.textCopy === undefined) return false;
  const format = /^enade-(2014|2017)-(bacharelado|licenciatura)-exam$/.exec(document.id);
  if (
    !format || document.kind !== "EXAM" || document.year !== Number(format[1]) ||
    document.modality !== (format[2] === "bacharelado" ? "BACHARELADO" : "LICENCIATURA") ||
    document.auxiliary === true || document.originalBytesAvailable === false || metadata.method !== "PDF_TEXT"
  )
    return fail("A cópia de texto Calibri não corresponde ao caderno permitido.", 400);

  const receipt = closedImportRecord(metadata.textCopy, [
    "schemaVersion", "algorithm", "generatorSha256", "pypdfVersion",
    "derivedFrom", "map", "output", "fixedFonts", "tool", "purpose",
  ]);
  if (
    receipt.schemaVersion !== 1 || receipt.algorithm !== "CALIBRI_TOUNICODE_V1" ||
    receipt.pypdfVersion !== "6.10.0" ||
    typeof receipt.generatorSha256 !== "string" || !SHA.test(receipt.generatorSha256) ||
    receipt.tool !== "scripts/repair-calibri-text.py com pypdf 6.10.0" ||
    receipt.purpose !== "Somente extração de texto; imagem e procedência vêm do PDF original."
  )
    return fail("Recibo da cópia de texto inválido.", 400);

  const original = closedImportRecord(receipt.derivedFrom, ["file", "sha256"]);
  const output = closedImportRecord(receipt.output, ["file", "sha256"]);
  const map = closedImportRecord(receipt.map, ["file", "sha256"]);
  const filename = `${document.id}.pdf`;
  if (
    original.file !== filename || original.sha256 !== document.sha256 ||
    output.file !== filename || typeof output.sha256 !== "string" || !SHA.test(output.sha256) ||
    output.sha256 === document.sha256 || map.file !== "calibri-cid-unicode.json" ||
    map.sha256 !== CALIBRI_MAP_SHA256
  )
    return fail("O recibo de texto não está vinculado ao PDF original e ao mapa fixado.", 400);

  if (
    !Array.isArray(receipt.fixedFonts) || !receipt.fixedFonts.length || receipt.fixedFonts.length > 12 ||
    receipt.fixedFonts.some(
      (font) =>
        typeof font !== "string" ||
        !/^(?:[A-Z]{6}\+)?Calibri(?:-(?:Bold|Italic|BoldItalic))?(?:-Identity-H)?$/.test(font),
    ) ||
    new Set(receipt.fixedFonts).size !== receipt.fixedFonts.length
  )
    return fail("Fontes corrigidas inválidas no recibo de texto.", 400);
  return true;
}

export function parseEditableContent(value: unknown): IntakeContent {
  const input = closedImportRecord(value, [
    "title", "topic", "prompt", "options", "correctOptionId", "explanation", "explanationCredit", "keyPage",
  ]);
  if (!Array.isArray(input.options) || input.options.length > 5)
    return fail("Use até cinco alternativas na fila de importação.", 400);
  const options = (input.options as unknown[]).map((raw) => {
    const item = closedImportRecord(raw, ["id", "text"]);
    const id = text(item.id, "Identificador da alternativa", 1);
    if (!/^[A-E]$/.test(id)) return fail("Alternativa inválida.", 400);
    return { id, text: text(item.text, "Alternativa", 4000, 0) };
  });
  if (new Set(options.map((o) => o.id)).size !== options.length)
    return fail("Alternativas repetidas.", 400);
  const correctOptionId = text(input.correctOptionId, "Gabarito", 1, 0);
  if (correctOptionId && !/^[A-E]$/.test(correctOptionId)) return fail("Gabarito inválido.", 400);
  return {
    title: text(input.title, "Título", 160),
    topic: text(input.topic, "Assunto", 80, 0),
    prompt: text(input.prompt, "Enunciado", 24000, 0),
    options,
    correctOptionId,
    explanation: text(input.explanation, "Explicação", 4000, 0),
    explanationCredit: text(input.explanationCredit, "Crédito da análise", 160, 0),
    keyPage: input.keyPage == null ? null : boundedInt(input.keyPage, 1000, "Página do gabarito"),
  };
}

export function parseAssistedReviews(
  value: unknown,
  catalog: ReadonlyMap<string, CatalogDocument>,
): Map<string, AssistedReviewEntry> {
  const map = new Map<string, AssistedReviewEntry>();
  if (value === undefined) return map;
  const input = closedImportRecord(value, ["schemaVersion", "origin", "author", "humanReviewed", "items"]);
  if (
    input.schemaVersion !== 1 || input.origin !== "ASSISTED" || input.humanReviewed !== false ||
    !Array.isArray(input.items) || input.items.length > 2000
  )
    return fail("A revisão importada deve ser assistida, sem aprovação humana.", 400);
  const author = text(input.author, "Autor da análise assistida", 160);
  for (const raw of input.items as unknown[]) {
    const item = closedImportRecord(raw, [
      "examId", "examSha256", "key", "topic", "explanation", "notes", "issues", "disposition", "duplicateOf",
    ]);
    const examId = text(item.examId, "Prova da análise", 150);
    const examSha256 = text(item.examSha256, "SHA-256 da análise", 64);
    const key = text(item.key, "Questão da análise", 5);
    const document = catalog.get(examId);
    if (
      !KEY.test(key) || Number(key.slice(1)) > 1000 || !SHA.test(examSha256) ||
      document?.kind !== "EXAM" || document.sha256 !== examSha256
    )
      return fail("A análise não corresponde ao PDF catalogado.", 400);
    if (
      !["CONTENT_CHECKED", "MANUAL_REQUIRED"].includes(item.disposition as string) ||
      !Array.isArray(item.issues) || item.issues.length > 50
    )
      return fail("Estado ou pendências da análise inválidos.", 400);
    const issues = (item.issues as unknown[]).map((v) => {
      const issue = closedImportRecord(v, ["code", "note"]);
      return {
        code: text(issue.code, "Código da pendência", 100),
        note: text(issue.note, "Pendência da análise", 2000),
      };
    });
    if (item.duplicateOf !== undefined) {
      const duplicate = closedImportRecord(item.duplicateOf, ["examId", "key"]);
      if (
        !catalog.has(text(duplicate.examId, "Prova equivalente", 150)) ||
        !KEY.test(text(duplicate.key, "Questão equivalente", 5))
      )
        return fail("Referência de questão equivalente inválida.", 400);
    }
    const identity = `${examId}/${key}`;
    if (map.has(identity)) return fail("Análises repetidas para a mesma questão.", 400);
    map.set(identity, {
      ...item,
      examId,
      examSha256,
      key,
      author,
      topic: text(item.topic, "Assunto da análise", 80, 0),
      explanation: text(item.explanation, "Explicação assistida", 4000, 0),
      notes: stringList(item.notes, "Notas da análise", 60, 2000),
      issues,
      disposition: item.disposition as string,
    });
  }
  return map;
}

export function parseReportEnvelope(
  report: unknown,
  review: unknown,
  catalog: ReadonlyMap<string, CatalogDocument>,
): ParsedReportEnvelope {
  if (
    Buffer.byteLength(JSON.stringify(report), "utf8") > MAX_REPORT_BYTES ||
    (review !== undefined && Buffer.byteLength(JSON.stringify(review), "utf8") > MAX_REPORT_BYTES)
  )
    return fail("Relatório acima do limite de 8 MiB.", 400);
  const input = closedImportRecord(report, ["document", "completeness", "items", "extraction", "warnings"]);
  const documentId = text(input.document, "Documento", 150);
  const found = catalog.get(documentId) ?? fail("Prova não arquivada no catálogo.", 400);
  if (found.kind !== "EXAM" || !SHA.test(found.sha256 ?? ""))
    return fail("Prova não arquivada no catálogo.", 400);
  const document = found as CatalogDocument & { sha256: string };
  const completeness = closedImportRecord(input.completeness, ["missing", "unexpected"]);
  stringList(completeness.missing, "Questões ausentes", 1000, 100);
  stringList(completeness.unexpected, "Questões inesperadas", 1000, 100);
  if (input.warnings !== undefined) stringList(input.warnings, "Avisos", 100, 2000);
  const hasDerivedText = validateTextCopyEvidence(input.extraction, document);
  if (!Array.isArray(input.items) || input.items.length < 1 || input.items.length > 1000)
    return fail("O relatório deve conter de uma a mil questões identificadas.", 400);
  return {
    documentId,
    document,
    completeness,
    extractionMetadata: input.extraction,
    warnings: input.warnings,
    hasDerivedText,
    rawItems: input.items,
  };
}

export function parseReportItem(
  raw: unknown,
  seen: Set<string>,
  exam: { pageCount: number; modality: string },
  hasDerivedText: boolean,
): ParsedReportItem {
  const item = closedImportRecord(raw, [
    "key", "kind", "number", "block", "pages", "ligatureJoins", "status",
    "flags", "answer", "prompt", "options", "source", "optionLetters", "courseScope",
  ]);
  if (Buffer.byteLength(JSON.stringify(item), "utf8") > MAX_ITEM_BYTES)
    return fail("Questão acima do limite permitido.", 400);
  const key = text(item.key, "Identificador original", 5);
  const number = boundedInt(item.number, 1000, "Número da questão");
  if (!KEY.test(key) || Number(key.slice(1)) !== number || seen.has(key))
    return fail("Número ou identificador original inválido/repetido.", 400);
  seen.add(key);

  if (!["OBJECTIVE", "DISCURSIVE", "UNKNOWN"].includes(item.kind as string))
    return fail("Tipo de questão inválido.", 400);
  const kind = item.kind as ParsedReportItem["kind"];
  if (!Array.isArray(item.pages) || item.pages.length > 1000)
    return fail("Páginas inválidas.", 400);
  const pages = [...new Set((item.pages as unknown[]).map((n) => boundedInt(n, exam.pageCount, "Página da questão")))].sort(
    (a, b) => a - b,
  );
  const flags = stringList(item.flags ?? [], "Pendências da extração", 100, 160);
  if (hasDerivedText) flags.push("TEXTO_DERIVADO_CALIBRI");
  const status = text(item.status, "Estado da extração", 100);
  optionalImportText(item.block, "Bloco", 100);

  const courseScope = item.courseScope === undefined ? [] : stringList(item.courseScope, "Cursos", 10, 200);
  if (exam.modality === "COMUM") {
    if (!courseScope.length) flags.push("ESCOPO_DO_CURSO_PENDENTE");
    else if (!courseScope.some((c) => /ciencias? da computacao/.test(c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase())))
      flags.push("fora-escopo-ciencia-computacao");
  }
  if (item.ligatureJoins !== undefined) stringList(item.ligatureJoins, "Junções tipográficas", 1000, 1000);
  if (typeof item.optionLetters === "string") {
    if (item.optionLetters.length > 1000 || !/^[A-E]*$/.test(item.optionLetters))
      return fail("Diagnóstico das letras das alternativas inválido.", 400);
  } else if (item.optionLetters !== undefined) {
    stringList(item.optionLetters, "Letras das alternativas", 20, 10);
  }

  const provenance = closedImportRecord(item.source, [
    "examId", "examSha256", "answerKeyId", "answerKeySha256",
    "answerKeyDefinitive", "answerKeyPage", "answerKeyVariant",
  ]);
  const prompt = optionalImportText(item.prompt, "Enunciado extraído", 24000);
  const rawOptions = item.options ?? [];
  if (!Array.isArray(rawOptions) || rawOptions.length > 5)
    return fail("Alternativas extraídas inválidas.", 400);
  const choices = (rawOptions as unknown[]).map((v) => {
    const option = closedImportRecord(v, ["letter", "text"]);
    const id = text(option.letter, "Alternativa", 1);
    if (!/^[A-E]$/.test(id)) return fail("Letra extraída inválida.", 400);
    return { id, text: optionalImportText(option.text, "Alternativa extraída", 4000) };
  });
  if (new Set(choices.map((o) => o.id)).size !== choices.length)
    return fail("Alternativas extraídas repetidas.", 400);
  const answer = optionalImportText(item.answer, "Gabarito extraído", 100);
  const correctOptionId = /^[A-E]$/.test(answer) ? answer : "";

  return {
    raw: item,
    key,
    number,
    kind,
    pages,
    flags,
    status,
    prompt,
    choices,
    correctOptionId,
    provenance: {
      examId: provenance.examId,
      examSha256: provenance.examSha256,
      answerKeyId: provenance.answerKeyId,
      answerKeySha256: provenance.answerKeySha256,
      answerKeyDefinitive: provenance.answerKeyDefinitive,
      answerKeyPage: provenance.answerKeyPage,
      answerKeyVariant: provenance.answerKeyVariant,
    },
  };
}

export function buildIntakePayload(params: {
  parsed: ParsedReportItem;
  envelope: ParsedReportEnvelope;
  exam: { year: number; modality: string };
  answerKey: { pageCount: number } | null;
  keyDocument: CatalogDocument | null;
  analysis: AssistedReviewEntry | undefined;
}): {
  content: IntakeContent;
  review: Record<string, unknown>;
  uniqueFlags: string[];
  state: "HOLD" | "PENDING";
  extraction: Record<string, unknown>;
  machineDigest: string;
} {
  const { parsed, envelope, exam, answerKey, keyDocument, analysis } = params;
  const flags = [...parsed.flags];
  const auxiliary = envelope.document.auxiliary === true || keyDocument?.auxiliary === true;
  if (auxiliary) flags.push("FONTE_AUXILIAR_DERIVADA");
  if (keyDocument && envelope.document.family === "ENADE_LICENCIATURAS" && parsed.provenance.answerKeyVariant !== envelope.document.variant)
    flags.push("VARIANTE_DO_GABARITO_PENDENTE");
  if (!analysis) flags.push("REVISAO_ASSISTIDA_PENDENTE");
  if (analysis?.disposition === "MANUAL_REQUIRED" && !analysis.issues.length) flags.push("REVISAO_MANUAL_NECESSARIA");
  flags.push(...(analysis?.issues.map((issue) => issue.code) ?? []));
  if (!parsed.pages.length) flags.push("PAGINA_AUSENTE");
  if (!answerKey) flags.push("GABARITO_AUSENTE");
  if (parsed.kind !== "OBJECTIVE") flags.push(parsed.kind === "DISCURSIVE" ? "DISCURSIVA" : "TIPO_INDEFINIDO");
  if (parsed.status === "anulada") flags.push("ANULADA");
  if (!["rascunho", "discursiva", "anulada"].includes(parsed.status)) flags.push("CONFERENCIA_MANUAL_DA_EXTRACAO");
  if (!parsed.prompt) flags.push("ENUNCIADO_AUSENTE");
  if (parsed.kind === "OBJECTIVE" && (parsed.choices.length < 2 || parsed.choices.some((o) => !o.text)))
    flags.push("ALTERNATIVAS_INCOMPLETAS");
  if (parsed.kind === "OBJECTIVE" && (!parsed.correctOptionId || !parsed.choices.some((o) => o.id === parsed.correctOptionId)))
    flags.push("GABARITO_INCOMPATIVEL");

  const keyPage = parsed.provenance.answerKeyPage == null
    ? (answerKey?.pageCount === 1 ? 1 : null)
    : boundedInt(parsed.provenance.answerKeyPage, answerKey?.pageCount ?? 0, "Página do gabarito");
  if (!keyPage) flags.push("PAGINA_DO_GABARITO_PENDENTE");

  const modalityLabel = exam.modality === "BACHARELADO"
    ? "Bacharelado"
    : exam.modality === "LICENCIATURA"
      ? "Licenciatura"
      : "Caderno compartilhado";
  const content: IntakeContent = {
    title: `${auxiliary ? "Fonte auxiliar · " : ""}${exam.year} · ${modalityLabel} · ${parsed.kind === "DISCURSIVE" ? "Discursiva" : "Questão"} ${parsed.number}`,
    topic: analysis?.topic ?? "",
    prompt: parsed.prompt,
    options: parsed.choices,
    correctOptionId: parsed.correctOptionId,
    explanation: analysis?.explanation ?? "",
    explanationCredit: analysis?.author ?? "",
    keyPage,
  };
  const review = { ...(analysis ?? {}), origin: "ASSISTED", humanReviewed: false, status: analysis?.disposition ?? "NOT_REVIEWED" };
  const uniqueFlags = [...new Set(flags)];
  if (uniqueFlags.length > 100) fail("Há mais de cem pendências nesta questão.", 400);
  const state = uniqueFlags.length ? "HOLD" : "PENDING";
  const extraction = {
    metadata: envelope.extractionMetadata ?? {},
    completeness: envelope.completeness,
    warnings: envelope.warnings ?? [],
    latestRaw: parsed.raw,
    ...(auxiliary
      ? {
          sourceEvidence: {
            auxiliary: true,
            originalBytesAvailable: false,
            exam: { catalogId: envelope.document.id, derivation: envelope.document.derivation ?? null },
            answerKey: keyDocument ? { catalogId: keyDocument.id, derivation: keyDocument.derivation ?? null } : null,
          },
        }
      : {}),
  };
  const machineDigest = canonicalDigest({ item: parsed.raw, content, review, extraction, flags: uniqueFlags });
  return { content, review, uniqueFlags, state, extraction, machineDigest };
}
