import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { PoolClient } from "pg";
import { db } from "./database.js";
import { fail } from "./api-error.js";
import { sourceCatalog, type CatalogDocument } from "./source-catalog.js";
import { readArchive, sourceFields, type Source } from "./source-store.js";
import { storeAsset, versionImages, webpSize } from "./question-images.js";
import { areaNamesFor } from "./question-areas.js";
import { blueprintForSource } from "./exam-blueprint.js";
import { familyOfCatalog, type ExamFamily } from "./exam-families.js";
import { courseOf } from "./exam-courses.js";
import { parseRenderCopyReceipt } from "./render-copy-receipt.js";
import {
  assertOriginalDocument,
  buildPublishedContent,
  closedRecord,
  CROP_DPI,
  HARNESS_REQUIRED_FROM,
  isOutOfScopeFlag,
  parseAnalysis,
  parseCropFragments,
  parseItemIndex,
  parsePageGeometry,
  parseReview,
  resolveKeyFinality,
  SHA,
  validateItemProvenance,
  type ApprovedVerdict,
  type BlockedVerdict,
  type CropFragment,
  type JsonRecord,
  type PageGeometry,
  type ParsedReview,
  type PreviousExplanation,
  type PublishedContent,
  type Verdict,
} from "./assisted-publication-validation.js";

export { HARNESS_REQUIRED_FROM, parseReview };
export type { ApprovedVerdict, BlockedVerdict, ParsedReview, Verdict };

/**
 * Publicação assistida (PUB-A1, ADR-010, ADR-011). Entrada administrativa,
 * sem rota HTTP: publica as objetivas que o agente conferente aprovou na
 * imagem, com o agente extrator e o conferente registrados. Nenhuma conta de
 * pessoa é criada ou usada.
 */

export type PublicationSummary = {
  document: string;
  reviewer: string;
  extractor: string;
  published: string[];
  unchanged: string[];
  blocked: { key: string; reason: string }[];
  rejected: { key: string; reason: string }[];
};

export type PublishAssistedInput = {
  report: unknown;
  manifest: unknown;
  manifestSha256: string;
  readCrop: (file: string) => Promise<Buffer>;
  review: unknown;
  finality: unknown;
  analysis?: unknown;
  catalog?: CatalogDocument[];
};

type ValidatedBundle = {
  review: ParsedReview;
  exam: CatalogDocument & { sha256: string };
  catalog: Map<string, CatalogDocument>;
  manifestRenderer: unknown;
  reportItems: Map<string, JsonRecord>;
  crops: Map<string, JsonRecord>;
  analysisExplanations: Map<string, PreviousExplanation>;
  scopeFlags: Map<string, string[]>;
};

type PublicationContext = {
  exam: CatalogDocument & { sha256: string };
  examSource: Source & { verificationOrigin: string; keyFinality: string | null };
  family: ExamFamily;
  blueprintOptionCount: number;
  pages: PageGeometry[];
  bundle: ValidatedBundle;
  finality: unknown;
  readCrop: (file: string) => Promise<Buffer>;
  keyDoc: CatalogDocument | null;
};

export type StoredImage = CropFragment & { sha256: string };

async function publicationSource(client: PoolClient, doc: CatalogDocument) {
  assertOriginalDocument(doc);
  const source = (
    await client.query<Source & { verificationOrigin: string; keyFinality: string | null }>(
      `SELECT ${sourceFields},verification_origin AS "verificationOrigin",key_finality AS "keyFinality" FROM source_document WHERE sha256=$1 FOR UPDATE`,
      [doc.sha256],
    )
  ).rows[0];
  if (
    !source || source.status === "REJECTED" || source.kind !== doc.kind || source.officialUrl !== doc.officialUrl ||
    source.examFamily !== familyOfCatalog(doc.family).id || source.course !== courseOf(doc.course) ||
    source.year !== doc.year || source.modality !== doc.modality || source.area !== doc.area ||
    (doc.byteSize !== undefined && source.byteSize !== doc.byteSize) ||
    (doc.pageCount !== undefined && source.pageCount !== doc.pageCount)
  )
    fail(`${doc.id}: importe a fonte do catálogo antes de publicar (npm run import:sources).`, 409);
  return source;
}

/** Fonte conferida pelo agente: arquivo íntegro e igual ao fixado no catálogo. */
async function verifySource(client: PoolClient, doc: CatalogDocument, agent: string, keyFinality: string | null) {
  const source = await publicationSource(client, doc);
  await readArchive(source);
  if (source.status === "VERIFIED") {
    if (doc.kind === "ANSWER_KEY" && !source.isFinal) fail(`${doc.id}: gabarito conferido sem ser final.`, 409);
    if (doc.kind === "ANSWER_KEY" && (source.keyFinality ?? "DECLARED") !== keyFinality)
      fail(`${doc.id}: a finalidade conferida diverge da decisão registrada; não foi alterada.`, 409);
    return source;
  }
  await client.query(
    `UPDATE source_document SET status='VERIFIED',verification_origin='ASSISTED',assisted_verifier=$2,reviewed_at=clock_timestamp(),
       is_final=$3,key_finality=$4,revision=revision+1 WHERE id=$1`,
    [source.id, agent, doc.kind === "ANSWER_KEY", keyFinality],
  );
  await client.query(
    "INSERT INTO source_event(source_id,agent,event_type,note) VALUES($1,$2,'VERIFIED',$3)",
    [source.id, agent, "Conferência assistida: SHA-256 igual ao fixado no catálogo e arquivo íntegro."],
  );
  return { ...source, status: "VERIFIED", isFinal: doc.kind === "ANSWER_KEY" };
}

async function loadAndValidateBundle(input: PublishAssistedInput): Promise<ValidatedBundle> {
  const review = parseReview(input.review);
  const report = closedRecord(input.report, ["document", "completeness", "items", "extraction", "warnings"], "Relatório");
  const manifest = closedRecord(
    input.manifest, ["document", "examSha256", "renderer", "renderCopy", "items"], "Manifesto de recortes");
  const catalog = new Map((input.catalog ?? await sourceCatalog()).map((d) => [d.id, d]));
  const found = catalog.get(review.document);
  if (!found || found.kind !== "EXAM" || !found.sha256 || !SHA.test(found.sha256))
    fail("Conferência, relatório e recortes precisam ser da mesma prova catalogada.", 400);
  const exam = found as CatalogDocument & { sha256: string };
  assertOriginalDocument(exam);
  if (
    exam.sha256 !== review.examSha256 ||
    report.document !== exam.id || manifest.document !== exam.id || manifest.examSha256 !== exam.sha256
  )
    fail("Conferência, relatório e recortes precisam ser da mesma prova catalogada.", 400);
  // Recortes de prova com a resposta assinalada só valem com o recibo da cópia sem marcação.
  parseRenderCopyReceipt(manifest.renderCopy, exam);
  if (review.manifestSha256 !== input.manifestSha256)
    fail("A conferência foi feita sobre outro manifesto de recortes. Gere os recortes de novo ou refaça a conferência.", 409);

  const completeness = closedRecord(report.completeness, ["missing", "unexpected"], "Completude");
  if (!Array.isArray(completeness.missing) || !Array.isArray(completeness.unexpected))
    fail("Completude inválida.", 400);
  if ((completeness.missing as unknown[]).length || (completeness.unexpected as unknown[]).length)
    fail("A numeração da prova está incompleta; nada é publicado.", 409);

  const reportItems = parseItemIndex(report.items, "Itens do relatório");
  const crops = parseItemIndex(manifest.items, "Itens do manifesto");
  const { explanations: analysisExplanations, scope: scopeFlags } = parseAnalysis(input.analysis, exam);
  // Omitir --analysis não esconde achados de escopo já registrados no repositório.
  const storedReviewJson = await readFile(path.resolve("data", "question-reviews", `${exam.year}-review.json`), "utf8")
    .catch((error: NodeJS.ErrnoException) => { if (error.code === "ENOENT") return ""; throw error; });
  if (storedReviewJson) {
    for (const [key, codes] of parseAnalysis(JSON.parse(storedReviewJson), exam).scope)
      scopeFlags.set(key, [...(scopeFlags.get(key) ?? []), ...codes]);
  }
  return {
    review,
    exam,
    catalog,
    manifestRenderer: manifest.renderer,
    reportItems,
    crops,
    analysisExplanations,
    scopeFlags,
  };
}

async function findOutOfScopeFlags(
  client: PoolClient,
  examSourceId: string,
  key: string,
  analysisScope: readonly string[],
  itemFlags: unknown,
): Promise<string[]> {
  const staged = (await client.query<{ flags: string[]; resolved: string[] }>(
    `SELECT flags,resolved_flags AS resolved FROM question_intake
     WHERE exam_source_id=$1 AND source_key=$2 FOR SHARE`,
    [examSourceId, key],
  )).rows[0];
  const combined = [
    ...analysisScope,
    ...(Array.isArray(itemFlags) ? itemFlags : []),
    ...(staged ? staged.flags.filter((flag) => !staged.resolved.includes(flag)) : []),
  ];
  return combined.filter((flag): flag is string => typeof flag === "string" && isOutOfScopeFlag(flag));
}

/** Grava os recortes conferidos depois de confirmar bytes, hash e dimensões; também serve às figuras da leitura (ADR-021). */
export async function storeVerifiedCrops(
  client: PoolClient,
  key: string,
  fragments: readonly CropFragment[],
  readCrop: (file: string) => Promise<Buffer>,
): Promise<StoredImage[]> {
  const images: StoredImage[] = [];
  for (const fragment of fragments) {
    const bytes = await readCrop(fragment.file);
    if (bytes.length !== fragment.byteSize || createHash("sha256").update(bytes).digest("hex") !== fragment.sha256)
      fail(`${key}: recorte ${fragment.file} difere do manifesto.`, 409);
    const size = webpSize(bytes);
    if (size.width !== fragment.width || size.height !== fragment.height)
      fail(`${key}: dimensões da imagem divergem do manifesto.`, 409);
    const asset = await storeAsset(client, bytes);
    images.push({ ...fragment, ...asset });
  }
  return images;
}

async function persistPublishedVersion(
  client: PoolClient,
  params: {
    ctx: PublicationContext;
    verdict: ApprovedVerdict;
    number: number;
    keySourceId: string;
    keyPage: number;
    images: readonly StoredImage[];
    content: PublishedContent;
    contentDigest: string;
  },
): Promise<"published" | "unchanged" | { rejected: string }> {
  const { ctx, verdict, number, keySourceId, keyPage, images, content, contentDigest } = params;
  const { exam, examSource, family, bundle: { review } } = ctx;
  const questionId = `official-${exam.sha256.slice(0, 12)}-${verdict.key.toLowerCase()}`;
  await client.query(
    `INSERT INTO editorial_question(id,origin,official_exam_id,official_question_number) VALUES($1,'OFFICIAL',$2,$3)
     ON CONFLICT(id) DO NOTHING`,
    [questionId, examSource.id, number],
  );
  const parent = (
    await client.query<{ officialExamId: string; number: number; currentVersionId: string | null }>(
      `SELECT official_exam_id AS "officialExamId",official_question_number AS number,current_version_id AS "currentVersionId"
       FROM editorial_question WHERE id=$1 FOR UPDATE`,
      [questionId],
    )
  ).rows[0];
  if (parent.officialExamId !== examSource.id || parent.number !== number)
    fail(`${verdict.key}: identidade da questão diverge.`, 409);

  const current = parent.currentVersionId
    ? (await client.query<{ digest: string | null }>(
        "SELECT assisted_digest AS digest FROM question_version_assisted WHERE version_id=$1",
        [parent.currentVersionId],
      )).rows[0]
    : null;
  if (current?.digest === contentDigest) return "unchanged";

  const open = await client.query(
    "SELECT 1 FROM question_version WHERE question_id=$1 AND editorial_status<>'PUBLISHED'",
    [questionId],
  );
  if (open.rowCount) return { rejected: "há uma versão em edição na curadoria" };

  const sequence = (
    await client.query<{ next: number }>(
      "SELECT COALESCE(max(version_number),0)+1 AS next FROM question_version WHERE question_id=$1",
      [questionId],
    )
  ).rows[0].next;
  const versionId = `${questionId}-v${sequence}`;
  await client.query(
    `INSERT INTO question_version(id,question_id,version_number,title,topic,prompt,origin,editorial_status,explanation,correct_option_id,
       author_credit,explanation_credit,exam_source_id,key_source_id,source_page,source_question_number,key_page,
       presentation,review_origin,assisted_extractor,assisted_reviewer,subject,review_note)
     VALUES($1,$2,$3,$4,$5,$6,'OFFICIAL','DRAFT',$7,$8,$19,$9,$10,$11,$12,$13,$14,'IMAGE','ASSISTED',$15,$16,$17,$18)`,
    [
      versionId, questionId, sequence, content.title, content.topic, content.prompt, content.explanation,
      content.correctOptionId, content.explanationCredit, examSource.id, keySourceId, images[0].page,
      number, keyPage, review.extractor, review.reviewer, content.subject, content.reviewNote, family.authorCredit,
    ],
  );
  for (const option of content.options) {
    await client.query(
      "INSERT INTO question_option(question_id,id,text,position) VALUES($1,$2,$3,$4)",
      [versionId, option.id, option.text, option.position],
    );
  }
  for (const [index, image] of images.entries()) {
    await client.query(
      "INSERT INTO question_version_image(version_id,position,asset_sha256,source_page,box,dpi) VALUES($1,$2,$3,$4,$5,$6)",
      [versionId, index + 1, image.sha256, image.page, [image.box.x0, image.box.y0, image.box.x1, image.box.y1], CROP_DPI],
    );
  }
  await client.query(
    "INSERT INTO question_version_assisted(version_id,assisted_digest,reviewed_at,review_notes) VALUES($1,$2,$3,$4)",
    [versionId, contentDigest, review.reviewedAt, verdict.notes],
  );
  await client.query(
    "UPDATE question_version SET editorial_status='PUBLISHED',reviewed_at=clock_timestamp() WHERE id=$1",
    [versionId],
  );
  await client.query("UPDATE editorial_question SET current_version_id=$2 WHERE id=$1", [questionId, versionId]);
  await client.query(
    `INSERT INTO editorial_event(question_id,version_id,agent,event_type,note) VALUES
       ($1,$2,$3,$4,'Transcrição automatizada e recortes do PDF oficial.'),
       ($1,$2,$5,'PUBLISHED',$6)`,
    [
      questionId, versionId, review.extractor, sequence === 1 ? "CREATED" : "VERSION_CREATED",
      review.reviewer, `Conferida por agente na imagem em ${review.reviewedAt}; sem revisão humana.`,
    ],
  );
  if ((await versionImages(versionId, client)).length !== images.length)
    fail(`${verdict.key}: imagens não registradas.`, 500);
  return "published";
}

async function publishApprovedVerdict(
  client: PoolClient,
  ctx: PublicationContext,
  verdict: ApprovedVerdict,
  summary: PublicationSummary,
): Promise<void> {
  const { bundle, exam, examSource, pages, blueprintOptionCount } = ctx;
  const reject = async (reason: string) => {
    await client.query("ROLLBACK TO SAVEPOINT assisted_item");
    await client.query("RELEASE SAVEPOINT assisted_item");
    summary.rejected.push({ key: verdict.key, reason });
  };

  await client.query("SAVEPOINT assisted_item");
  const item = bundle.reportItems.get(verdict.key);
  const crop = bundle.crops.get(verdict.key);
  if (!item || !crop) return reject("questão ausente do relatório ou do manifesto");
  if (crop.number !== item.number || crop.kind !== item.kind || (crop.answer !== undefined && crop.answer !== item.answer))
    return reject("identidade do recorte difere da questão");

  const outOfScope = await findOutOfScopeFlags(
    client, examSource.id, verdict.key, bundle.scopeFlags.get(verdict.key) ?? [], item.flags,
  );
  if (outOfScope.length) return reject(`fora das questões pontuáveis do curso: ${[...new Set(outOfScope)].join(", ")}`);
  if (item.kind !== "OBJECTIVE" || ["anulada", "discursiva"].includes(item.status as string))
    return reject("só objetivas válidas são publicadas");
  if (item.answer !== verdict.answer)
    return reject(`gabarito conferido (${verdict.answer}) difere do lido no PDF (${item.answer})`);

  const fragments = parseCropFragments(crop, verdict.key, pages);
  if (fragments.length !== verdict.fragments.length || fragments.some((f, i) => f.sha256 !== verdict.fragments[i]))
    return reject("os recortes mudaram depois da conferência");

  const provenance = validateItemProvenance(item, verdict, exam, bundle.catalog, blueprintOptionCount, ctx.keyDoc);
  if (!provenance.ok) return reject(provenance.reason);

  await verifySource(client, exam, bundle.review.reviewer, null);
  const keySource = await verifySource(
    client, provenance.keyDoc, bundle.review.reviewer,
    resolveKeyFinality(provenance.keyDoc, provenance.keyDefinitive, ctx.finality),
  );
  const keyPage = Number.isInteger(provenance.rawKeyPage) ? (provenance.rawKeyPage as number) : 1;
  if (keyPage < 1 || keyPage > keySource.pageCount) return reject("página do gabarito fora do arquivo");

  // Imagens primeiro: arquivo íntegro, igual ao conferido.
  const images = await storeVerifiedCrops(client, verdict.key, fragments, ctx.readCrop);
  const { content, contentDigest } = buildPublishedContent({
    family: ctx.family,
    exam,
    item,
    verdict,
    review: bundle.review,
    previousExplanation: bundle.analysisExplanations.get(verdict.key),
    images,
    keySourceId: keySource.id,
    keyPage,
  });
  const outcome = await persistPublishedVersion(client, {
    ctx, verdict, number: item.number as number, keySourceId: keySource.id, keyPage, images, content, contentDigest,
  });
  if (typeof outcome === "object") return reject(outcome.rejected);

  await client.query("RELEASE SAVEPOINT assisted_item");
  ctx.keyDoc = provenance.keyDoc;
  if (outcome === "unchanged") summary.unchanged.push(verdict.key);
  else summary.published.push(verdict.key);
}

export async function publishAssisted(input: PublishAssistedInput): Promise<PublicationSummary> {
  const bundle = await loadAndValidateBundle(input);
  const summary: PublicationSummary = {
    document: bundle.exam.id,
    reviewer: bundle.review.reviewer,
    extractor: bundle.review.extractor,
    published: [],
    unchanged: [],
    blocked: [],
    rejected: [],
  };
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [`assisted-publication/${bundle.exam.sha256}`]);
    const examSource = await publicationSource(client, bundle.exam);
    const areas = await areaNamesFor({ course: examSource.course, family: examSource.examFamily }, client);
    const invalidArea = bundle.review.items.find((v) => v.verdict === "APPROVED" && !areas.includes(v.area));
    if (invalidArea) fail(`Área de ${invalidArea.key} fora da lista.`, 400);
    const blueprint = (await blueprintForSource(examSource.id, client))
      ?? fail(`${bundle.exam.id}: a edição não tem formato cadastrado (exam_blueprint).`, 409);

    const ctx: PublicationContext = {
      exam: bundle.exam,
      examSource,
      family: familyOfCatalog(bundle.exam.family),
      blueprintOptionCount: blueprint.optionCount,
      pages: parsePageGeometry(bundle.manifestRenderer, examSource.pageCount),
      bundle,
      finality: input.finality,
      readCrop: input.readCrop,
      keyDoc: null,
    };
    for (const verdict of bundle.review.items) {
      if (verdict.verdict === "BLOCKED") {
        summary.blocked.push({ key: verdict.key, reason: verdict.reason });
        continue;
      }
      await publishApprovedVerdict(client, ctx, verdict, summary);
    }
    await client.query("COMMIT");
    return summary;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
