import { createHash } from "node:crypto";
import { fail } from "./api-error.js";
import type { CatalogDocument } from "./source-catalog.js";
import { MAX_IMAGE_BYTES } from "./question-images.js";
import { officialQuestionTitle, type ExamFamily } from "./exam-families.js";

/**
 * Regras puras de validação e montagem da publicação assistida (PUB-A1,
 * ADR-010, ADR-011, ADR-017). Sem banco nem sistema de arquivos: toda entrada
 * de conferência, relatório, manifesto e análise é conferida aqui antes de
 * abrir transação em `assisted-publication.ts`.
 */

export const SHA = /^[a-f0-9]{64}$/;
const AGENT = /^[a-z][a-z0-9-]{1,39}$/;
const KEY = /^Q[0-9]{1,4}$/;
const LETTERS = "ABCDE";
export const CROP_DPI = 200;

/**
 * Conferências feitas a partir desta data registram o harness de cada papel
 * (claude-code, codex, antigravity…). Quem confere precisa rodar em harness
 * diferente do extrator e do explicador: subagentes do mesmo harness não
 * conferem um ao outro. Conferências anteriores continuam válidas sem o campo.
 */
export const HARNESS_REQUIRED_FROM = "2026-12-03T00:00:00Z";

export type JsonRecord = Record<string, unknown>;

export type BlockedVerdict = {
  key: string;
  verdict: "BLOCKED";
  reason: string;
};

export type ApprovedVerdict = {
  key: string;
  verdict: "APPROVED";
  fragments: string[];
  answer: string;
  optionCount: number;
  area: string;
  subject: string | null;
  notes: string;
  studentNote: string | null;
  explanation: string | null;
  explanationRejected: boolean;
};

export type Verdict = BlockedVerdict | ApprovedVerdict;

export type ParsedReview = {
  document: string;
  examSha256: string;
  manifestSha256: string;
  reviewer: string;
  extractor: string;
  explainer: string | null;
  reviewedAt: string;
  items: Verdict[];
};

export type PageGeometry = {
  page: number;
  width: number;
  height: number;
};

export type CropBox = {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
};

export type CropFragment = {
  file: string;
  page: number;
  box: CropBox;
  sha256: string;
  width: number;
  height: number;
  byteSize: number;
};

export type PreviousExplanation = {
  explanation: string;
  author: string;
};

export type AnalysisLookup = {
  explanations: Map<string, PreviousExplanation>;
  scope: Map<string, string[]>;
};

export type ProvenanceCheck =
  | {
      ok: true;
      keyDoc: CatalogDocument;
      keyDefinitive: boolean;
      rawKeyPage: unknown;
    }
  | {
      ok: false;
      reason: string;
    };

export type PublishedContent = {
  title: string;
  topic: string;
  subject: string | null;
  reviewNote: string | null;
  prompt: string;
  options: { id: string; text: string; position: number }[];
  correctOptionId: string;
  explanation: string;
  explanationCredit: string;
  images: [string, number, CropBox][];
  keySource: string;
  keyPage: number;
};

export function closedRecord(value: unknown, keys: readonly string[], label: string): JsonRecord {
  if (!value || typeof value !== "object" || Array.isArray(value))
    fail(`${label} inválido.`, 400);
  for (const key of Object.keys(value as object))
    if (!keys.includes(key)) fail(`${label}: campo inesperado "${key}".`, 400);
  return value as JsonRecord;
}

export function boundedString(value: unknown, label: string, max = 4000): string {
  return typeof value === "string" && value.length <= max
    ? value
    : fail(`${label} inválido.`, 400);
}

/** O registro fica no próprio arquivo de conferência, commitado em data/agent-reviews. */
export function validateHarness(value: unknown, reviewedAt: string, explainer: string | null): void {
  if (value === undefined) {
    if (Date.parse(reviewedAt) >= Date.parse(HARNESS_REQUIRED_FROM))
      fail("Informe o harness de cada papel na conferência (extractor, explainer, reviewer).", 400);
    return;
  }
  const input = closedRecord(value, ["extractor", "explainer", "reviewer"], "Harness da conferência");
  const parseHarnessName = (field: string, label: string) => {
    const text = boundedString(input[field], label, 40);
    return AGENT.test(text)
      ? text
      : fail(`${label}: use um nome simples (ex.: claude-code, codex).`, 400);
  };
  const harness = {
    extractor: parseHarnessName("extractor", "Harness do extrator"),
    explainer: input.explainer === undefined ? null : parseHarnessName("explainer", "Harness do explicador"),
    reviewer: parseHarnessName("reviewer", "Harness do conferente"),
  };
  if ((explainer === null) !== (harness.explainer === null))
    fail("Informe o harness do explicador somente quando houver agente explicador.", 400);
  if (harness.reviewer === harness.extractor || harness.reviewer === harness.explainer)
    fail("O conferente precisa rodar em harness diferente do extrator e do explicador.", 400);
}

function parseReviewItem(raw: unknown, seen: Set<string>, explainer: string | null): Verdict {
  const item = closedRecord(
    raw,
    [
      "key", "verdict", "fragments", "answer", "optionCount", "area", "subject",
      "notes", "studentNote", "explanation", "explanationCheck", "explanationNote", "reason",
    ],
    "Item da conferência",
  );
  const key = boundedString(item.key, "Questão", 6);
  if (!KEY.test(key) || seen.has(key)) fail(`Questão ${key} inválida ou repetida na conferência.`, 400);
  seen.add(key);

  if (item.verdict === "BLOCKED")
    return { key, verdict: "BLOCKED", reason: boundedString(item.reason, `Motivo do bloqueio de ${key}`, 2000) };
  if (item.verdict !== "APPROVED")
    fail(`Veredito inválido para ${key}.`, 400);

  if (
    !Array.isArray(item.fragments) || !item.fragments.length || item.fragments.length > 20 ||
    item.fragments.some((sha) => typeof sha !== "string" || !SHA.test(sha))
  )
    fail(`Recortes conferidos de ${key} inválidos.`, 400);

  const answer = boundedString(item.answer, `Gabarito de ${key}`, 1);
  const optionCount = item.optionCount;
  if (!Number.isInteger(optionCount) || (optionCount as number) < 2 || (optionCount as number) > 5)
    fail(`Quantidade de alternativas de ${key} inválida.`, 400);
  if (!LETTERS.slice(0, optionCount as number).includes(answer) || answer.length !== 1)
    fail(`Gabarito de ${key} fora das alternativas.`, 400);

  // A lista de áreas depende do curso e da família da prova; publishAssisted confere.
  const area = boundedString(item.area, `Área de ${key}`, 80);
  const optional = (field: string, label: string, max: number) => {
    if (item[field] === undefined) return null;
    const text = boundedString(item[field], `${label} de ${key}`, max).trim();
    return text || null;
  };

  // D11: a explicação só entra se outro agente a conferiu (OK); recusada,
  // a questão sai sem explicação e volta para nova rodada.
  const check = item.explanationCheck;
  if (check !== undefined && check !== "OK" && check !== "REJECTED")
    fail(`Conferência da explicação de ${key} inválida.`, 400);
  const explanation = optional("explanation", "Explicação", 4000);
  if (explanation && (!explainer || check === undefined))
    fail(`A explicação de ${key} precisa de agente explicador e de conferência.`, 400);
  optional("explanationNote", "Nota sobre a explicação", 2000);

  return {
    key,
    verdict: "APPROVED",
    fragments: item.fragments as string[],
    answer,
    optionCount: optionCount as number,
    area,
    subject: optional("subject", "Assunto", 60),
    notes: item.notes === undefined ? "" : boundedString(item.notes, `Notas de ${key}`, 2000),
    studentNote: optional("studentNote", "Nota ao estudante", 400),
    explanation: check === "OK" ? explanation : null,
    explanationRejected: check === "REJECTED",
  };
}

/** Valida a estrutura e as regras de separação de papéis/harness de um arquivo de conferência. */
export function parseReview(value: unknown): ParsedReview {
  const input = closedRecord(
    value,
    ["document", "examSha256", "cropsManifestSha256", "reviewer", "extractor", "explainer", "harness", "reviewedAt", "items"],
    "Conferência",
  );
  const reviewer = boundedString(input.reviewer, "Agente conferente", 40);
  const extractor = boundedString(input.extractor, "Agente extrator", 40);
  const explainer = input.explainer === undefined ? null : boundedString(input.explainer, "Agente explicador", 40);
  if (!AGENT.test(reviewer) || !AGENT.test(extractor) || (explainer !== null && !AGENT.test(explainer)))
    fail("Identifique os agentes por nome simples (ex.: codex, claude).", 400);
  if (reviewer === extractor)
    fail("Quem extraiu não pode conferir a própria extração (ADR-010).", 400);
  if (explainer !== null && (explainer === reviewer || explainer === extractor))
    fail("Quem explica não pode conferir a própria explicação nem ser o extrator (D11).", 400);

  const reviewedAt = boundedString(input.reviewedAt, "Data da conferência", 40);
  if (Number.isNaN(Date.parse(reviewedAt))) fail("Data da conferência inválida.", 400);
  validateHarness(input.harness, reviewedAt, explainer);

  if (!Array.isArray(input.items) || !input.items.length || input.items.length > 1000)
    fail("A conferência precisa listar de uma a mil questões.", 400);
  const seen = new Set<string>();
  const items = (input.items as unknown[]).map((raw) => parseReviewItem(raw, seen, explainer));
  return {
    document: boundedString(input.document, "Prova da conferência", 150),
    examSha256: boundedString(input.examSha256, "SHA-256 da prova", 64),
    manifestSha256: boundedString(input.cropsManifestSha256, "SHA-256 do manifesto", 64),
    reviewer,
    extractor,
    explainer,
    reviewedAt,
    items,
  };
}

// D15: ressalvas de conteúdo e erros da transcrição auxiliar não bloqueiam; o
// conferente as transforma em nota ao estudante (`studentNote`). Bloqueiam só
// fidelidade (veredito BLOCKED) e o que não é questão pontuável do curso.
export const isOutOfScopeFlag = (code: string): boolean =>
  /^(?:FORA_ESCOPO|fora-escopo-ciencia-computacao$|ANULADA_OFICIAL$|ANULACAO_PRESERVADA$)/.test(code);

export function assertOriginalDocument(doc: CatalogDocument): void {
  if (doc.auxiliary === true || doc.originalBytesAvailable === false)
    fail("Fontes auxiliares ou sem os bytes originais não podem ser publicadas como oficiais.", 400);
}

export function parseItemIndex(value: unknown, label: string): Map<string, JsonRecord> {
  if (!Array.isArray(value) || !value.length || value.length > 1000) fail(`${label} inválido.`, 400);
  const result = new Map<string, JsonRecord>();
  for (const raw of value as unknown[]) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) fail(`${label} inválido.`, 400);
    const item = raw as JsonRecord;
    const key = item.key;
    if (
      typeof key !== "string" || !/^[QD][1-9][0-9]{0,3}$/.test(key) || result.has(key) ||
      !Number.isInteger(item.number) || item.number !== Number(key.slice(1))
    )
      return fail(`${label}: número ou chave inválida/repetida.`, 400);
    result.set(key, item);
  }
  return result;
}

export function parsePageGeometry(renderer: unknown, count: number): PageGeometry[] {
  const data = closedRecord(renderer, ["dpi", "format", "lossless", "pdftoppm", "imagemagick", "pages"], "Renderizador");
  if (
    data.dpi !== CROP_DPI || data.format !== "image/webp" || data.lossless !== true ||
    !Array.isArray(data.pages) || data.pages.length !== count
  )
    fail("Gere novamente o manifesto com geometria original completa e WebP sem perda a 200 DPI.", 400);
  return (data.pages as unknown[]).map((value, index) => {
    const page = closedRecord(value, ["page", "width", "height"], "Geometria da página");
    if (
      page.page !== index + 1 ||
      [page.width, page.height].some((n) => typeof n !== "number" || !Number.isFinite(n) || n <= 0 || n > 14400)
    )
      fail("Geometria original inválida ou fora de ordem.", 400);
    return page as PageGeometry;
  });
}

/** Lista de recortes: os fragmentos da questão e as figuras da leitura (ADR-021). */
export type CropListRule = {
  dpi: number;
  min: number;
  fileName: (index: number) => string;
};

export function parseCropFragments(
  crop: JsonRecord,
  key: string,
  pages: readonly { width: number; height: number }[],
): CropFragment[] {
  return parseCropList(crop.fragments, key, pages, {
    dpi: CROP_DPI,
    min: 1,
    fileName: (index) => `${key}-${index + 1}.webp`,
  });
}

/** Confere nome, hash, página e tamanho de cada recorte; a caixa precisa dar os pixels no DPI da regra. */
export function parseCropList(
  list: unknown,
  key: string,
  pages: readonly { width: number; height: number }[],
  rule: CropListRule,
): CropFragment[] {
  if (!Array.isArray(list) || list.length < rule.min || list.length > 20)
    fail(`${key}: lista de recortes inválida.`, 400);
  const seen = new Set<string>();
  return (list as unknown[]).map((value, index) => {
    const f = closedRecord(value, ["file", "page", "box", "sha256", "width", "height", "byteSize"], "Recorte");
    const file = f.file;
    const sha256 = f.sha256;
    if (
      file !== rule.fileName(index) || typeof sha256 !== "string" || !SHA.test(sha256) ||
      !Number.isInteger(f.page) || (f.page as number) < 1 || (f.page as number) > pages.length ||
      !Number.isInteger(f.byteSize) || (f.byteSize as number) < 1 || (f.byteSize as number) > MAX_IMAGE_BYTES ||
      !Number.isInteger(f.width) || (f.width as number) < 1 || (f.width as number) > 8000 ||
      !Number.isInteger(f.height) || (f.height as number) < 1 || (f.height as number) > 16000
    )
      return fail(`${key}: arquivo, página ou dimensões de recorte inválidos.`, 400);
    const box = closedRecord(f.box, ["x0", "y0", "x1", "y1"], "Caixa do recorte");
    if (Object.values(box).length !== 4 || Object.values(box).some((n) => typeof n !== "number" || !Number.isFinite(n)))
      fail(`${key}: caixa do recorte inválida.`, 400);
    const b = box as CropBox;
    const page = pages[(f.page as number) - 1];
    const scale = rule.dpi / 72;
    if (
      b.x0 < 0 || b.y0 < 0 || b.x1 <= b.x0 || b.y1 <= b.y0 ||
      b.x1 > page.width + 0.01 || b.y1 > page.height + 0.01 ||
      Math.abs(Math.round(b.x1 * scale) - Math.round(b.x0 * scale) - (f.width as number)) > 2 ||
      Math.abs(Math.round(b.y1 * scale) - Math.round(b.y0 * scale) - (f.height as number)) > 2
    )
      fail(`${key}: caixa fora da página ou incompatível com os pixels.`, 400);
    const region = JSON.stringify([f.page, b]);
    if (seen.has(region)) fail(`${key}: recorte repetido.`, 400);
    seen.add(region);
    return {
      file,
      page: f.page as number,
      box: b,
      sha256,
      width: f.width as number,
      height: f.height as number,
      byteSize: f.byteSize as number,
    };
  });
}

// Análises anteriores (ex.: data/question-reviews/<ano>-review.json): delas vêm
// explicações já escritas e os achados de escopo (anulada, fora do curso), os
// únicos que ainda impedem publicar depois da D15.
export function parseAnalysis(value: unknown, exam: CatalogDocument): AnalysisLookup {
  const explanations = new Map<string, PreviousExplanation>();
  const scope = new Map<string, string[]>();
  if (!value || typeof value !== "object" || Array.isArray(value)) return { explanations, scope };
  const data = value as { author?: string; items?: JsonRecord[] };
  if (!Array.isArray(data.items)) return { explanations, scope };
  for (const item of data.items) {
    if (item.examId !== exam.id) continue;
    if (item.examSha256 !== exam.sha256) fail("A análise pertence a outra versão da prova.", 400);
    const key = String(item.key);
    const codes = Array.isArray(item.issues)
      ? item.issues.map((issue) => String((issue as JsonRecord)?.code ?? "")).filter(isOutOfScopeFlag)
      : [];
    if (codes.length) scope.set(key, codes);
    if (typeof item.explanation === "string" && item.explanation.trim())
      explanations.set(key, { explanation: item.explanation, author: String(data.author ?? "IA") });
  }
  return { explanations, scope };
}

// D11: a explicação conferida na própria conferência vem primeiro. Se o
// conferente a recusou, a questão sai sem explicação; uma análise anterior não
// substitui a recusa. Sem nenhuma das duas, também sai sem explicação.
export function chooseExplanation(
  verdict: ApprovedVerdict,
  review: { explainer: string | null; reviewer: string },
  previous: PreviousExplanation | undefined,
): { explanation: string; credit: string } | null {
  if (verdict.explanation)
    return {
      explanation: verdict.explanation,
      credit: `Explicação gerada por IA (${review.explainer}) e conferida por agente (${review.reviewer}); sem revisão humana`,
    };
  if (verdict.explanationRejected || !previous) return null;
  return {
    explanation: previous.explanation,
    credit: `Explicação gerada por IA (${previous.author}), sem revisão humana`,
  };
}

export function resolveKeyFinality(
  keyDoc: CatalogDocument,
  declared: boolean,
  finality: unknown,
): "DECLARED" | "ONLY_PUBLISHED" {
  const documents = (finality as { documents?: Record<string, { finality?: string }> })?.documents ?? {};
  const decision = documents[keyDoc.id]?.finality;
  if (decision === "DECLARED" || decision === "ONLY_PUBLISHED") return decision;
  if (declared) return "DECLARED";
  return fail(`${keyDoc.id}: o gabarito não se declara definitivo e não há decisão registrada (D10).`, 400);
}

/**
 * Confere procedência do item contra o catálogo, o formato da edição e o
 * gabarito da prova. Erros estruturais de forma ou fonte auxiliar abortam o
 * lote via `fail()`; divergências de vínculo devolvem `{ ok: false, reason }`.
 */
export function validateItemProvenance(
  item: JsonRecord,
  verdict: ApprovedVerdict,
  exam: CatalogDocument & { sha256: string },
  catalog: ReadonlyMap<string, CatalogDocument>,
  blueprintOptionCount: number,
  currentKeyDoc: CatalogDocument | null,
): ProvenanceCheck {
  const source = closedRecord(
    item.source,
    ["examId", "examSha256", "answerKeyId", "answerKeySha256", "answerKeyDefinitive", "answerKeyPage", "answerKeyVariant"],
    "Procedência",
  );
  if (source.examId !== exam.id || source.examSha256 !== exam.sha256)
    return { ok: false, reason: "a procedência do item aponta para outra prova" };

  const itemKeyDoc = catalog.get(source.answerKeyId as string);
  if (
    !itemKeyDoc || itemKeyDoc.kind !== "ANSWER_KEY" || itemKeyDoc.sha256 !== source.answerKeySha256 ||
    itemKeyDoc.year !== exam.year || itemKeyDoc.modality !== exam.modality ||
    itemKeyDoc.area !== exam.area || itemKeyDoc.family !== exam.family
  )
    return { ok: false, reason: "gabarito do item não corresponde ao catálogo" };

  assertOriginalDocument(itemKeyDoc);
  if (
    exam.family === "PND" &&
    (!/-pv-(\d+)$/.test(exam.id) || /-pv-(\d+)$/.exec(exam.id)![1] !== /-gb-(\d+)$/.exec(itemKeyDoc.id)?.[1])
  )
    return { ok: false, reason: "o tipo do gabarito PND não corresponde ao caderno" };
  if (exam.family === "ENADE_LICENCIATURAS" && (!exam.variant || source.answerKeyVariant !== exam.variant))
    return { ok: false, reason: "a variante do gabarito não corresponde ao caderno" };
  if (verdict.optionCount !== blueprintOptionCount)
    return { ok: false, reason: "a quantidade de alternativas difere do formato do caderno" };
  if (currentKeyDoc && itemKeyDoc.id !== currentKeyDoc.id)
    return { ok: false, reason: "itens da mesma prova com gabaritos diferentes" };

  return {
    ok: true,
    keyDoc: itemKeyDoc,
    keyDefinitive: source.answerKeyDefinitive === true,
    rawKeyPage: source.answerKeyPage,
  };
}

/**
 * Monta o conteúdo canônico publicado e preserva a ordem exata dos campos
 * usada em `assisted_digest` para manter idempotência com versões já gravadas.
 */
export function buildPublishedContent(params: {
  family: ExamFamily;
  exam: CatalogDocument;
  item: JsonRecord;
  verdict: ApprovedVerdict;
  review: { explainer: string | null; reviewer: string };
  previousExplanation: PreviousExplanation | undefined;
  images: readonly { sha256: string; page: number; box: CropBox }[];
  keySourceId: string;
  keyPage: number;
}): { content: PublishedContent; contentDigest: string } {
  const { family, exam, item, verdict, review, previousExplanation, images, keySourceId, keyPage } = params;
  const transcription = new Map(
    ((item.options as { letter: string; text: string }[]) ?? []).map((o) => [o.letter, o.text]),
  );
  const options = LETTERS.slice(0, verdict.optionCount).split("").map((letter, position) => ({
    id: letter,
    text: transcription.get(letter) ?? "",
    position,
  }));
  // Explicação conferida na própria conferência (D11) tem precedência.
  const explained = chooseExplanation(verdict, review, previousExplanation);
  const number = item.number as number;
  const content: PublishedContent = {
    title: officialQuestionTitle(family, exam.year, exam.modality, number),
    topic: verdict.area,
    subject: verdict.subject,
    reviewNote: verdict.studentNote,
    prompt: typeof item.prompt === "string" ? item.prompt : "",
    options,
    correctOptionId: verdict.answer,
    explanation: explained?.explanation ?? "",
    explanationCredit: explained?.credit ?? "Sem explicação ainda",
    images: images.map((i) => [i.sha256, i.page, i.box]),
    keySource: keySourceId,
    keyPage,
  };
  const contentDigest = createHash("sha256").update(JSON.stringify(content)).digest("hex");
  return { content, contentDigest };
}
