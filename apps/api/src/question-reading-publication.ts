import type { PoolClient } from "pg";
import { db } from "./database.js";
import { fail } from "./api-error.js";
import { sourceCatalog, type CatalogDocument } from "./source-catalog.js";
import { closedRecord, parsePageGeometry } from "./assisted-publication-validation.js";
import { storeVerifiedCrops, type StoredImage } from "./assisted-publication.js";
import {
  assertIndependentReview,
  FIGURE_DPI,
  parseReading,
  parseReadingReview,
  readingDigest,
  type ParsedReading,
  type ParsedReadingReview,
  type ReadingItem,
  type ReadingVerdict,
} from "./question-reading.js";

/**
 * Publicação da leitura conferida (LEIT-1, ADR-021). Entrada administrativa,
 * sem rota HTTP, como a publicação assistida (ADR-011). Numa transação, grava
 * a leitura de cada questão aprovada e retira a de cada questão bloqueada.
 * Versão, alternativas, recortes de página e gabarito não mudam.
 *
 * Vale a conferência mais nova de cada questão, guardada mesmo depois da
 * retirada: uma anterior é recusada, outra do mesmo horário só passa se decidir
 * o mesmo, e reaplicar a mesma conferência não muda nada.
 */

export type ReadingPublicationInput = {
  review: unknown;
  reading: unknown;
  readingSha256: string;
  /** Manifesto de recortes da mesma prova: dá a geometria das páginas. */
  manifest: unknown;
  readFigure: (file: string) => Promise<Buffer>;
  catalog?: CatalogDocument[];
};

export type ReadingPublicationSummary = {
  document: string;
  extractor: string;
  reviewer: string;
  published: string[];
  unchanged: string[];
  withdrawn: string[];
  blocked: { key: string; reason: string }[];
  rejected: { key: string; reason: string }[];
};

type Context = {
  examSourceId: string;
  reading: ParsedReading;
  review: ParsedReadingReview;
  readFigure: (file: string) => Promise<Buffer>;
};

type OfficialQuestion = { id: string; versionId: string | null };
type Outcome = "published" | "unchanged" | "withdrawn" | "blocked" | { rejected: string };
type ReadingEvent = "READING_PUBLISHED" | "READING_WITHDRAWN";
/** O que a conferência decide para a questão: publicar a leitura com este resumo, ou bloquear. */
type Decision = { verdict: "APPROVED"; digest: string } | { verdict: "BLOCKED"; digest: null };
type LastDecision = {
  verdict: Decision["verdict"];
  digest: string | null;
  reviewer: string;
  reviewedAt: Date;
  incoming: "OLDER" | "SAME" | "NEWER";
};

async function catalogExam(review: ParsedReadingReview, catalog?: CatalogDocument[]) {
  const exam = (catalog ?? await sourceCatalog()).find((doc) => doc.id === review.document);
  if (!exam || exam.kind !== "EXAM" || exam.sha256 !== review.examSha256 || !exam.pageCount)
    fail("A conferência da leitura precisa ser de uma prova catalogada.", 400);
  return exam as CatalogDocument & { sha256: string; pageCount: number };
}

/** Prova importada e já conferida na publicação das questões. */
async function verifiedExamSource(client: PoolClient, sha256: string, pageCount: number): Promise<string> {
  const source = (await client.query<{ id: string; pageCount: number }>(
    `SELECT id,page_count AS "pageCount" FROM source_document WHERE sha256=$1 AND kind='EXAM' AND status='VERIFIED'`,
    [sha256],
  )).rows[0];
  if (!source) fail("Publique as questões da prova antes da leitura.", 409);
  if (source.pageCount !== pageCount) fail("O manifesto de recortes não tem as páginas da prova importada.", 409);
  return source.id;
}

async function officialQuestion(client: PoolClient, examSourceId: string, key: string): Promise<OfficialQuestion | null> {
  return (await client.query<OfficialQuestion>(
    `SELECT id,current_version_id AS "versionId" FROM editorial_question
     WHERE origin='OFFICIAL' AND official_exam_id=$1 AND official_question_number=$2 FOR UPDATE`,
    [examSourceId, Number(key.slice(1))],
  )).rows[0] ?? null;
}

async function recordEvent(client: PoolClient, question: OfficialQuestion, agent: string, type: ReadingEvent, note: string) {
  if (!question.versionId) return;
  await client.query(
    "INSERT INTO editorial_event(question_id,version_id,agent,event_type,note) VALUES($1,$2,$3,$4,$5)",
    [question.id, question.versionId, agent, type, note],
  );
}

/**
 * Motivo para recusar a conferência diante da última decisão sobre a questão,
 * ou null quando ela pode ser aplicada. A comparação de horários fica no banco,
 * na mesma precisão em que foram gravados.
 */
async function decisionConflict(
  client: PoolClient,
  questionId: string,
  review: ParsedReadingReview,
  decision: Decision,
): Promise<string | null> {
  const last = (await client.query<LastDecision>(
    `SELECT verdict,reading_digest AS digest,reviewer,reviewed_at AS "reviewedAt",
       CASE WHEN $2::timestamptz < reviewed_at THEN 'OLDER' WHEN $2::timestamptz = reviewed_at THEN 'SAME' ELSE 'NEWER' END AS incoming
     FROM question_reading_decision WHERE question_id=$1`,
    [questionId, review.reviewedAt],
  )).rows[0];
  if (!last || last.incoming === "NEWER") return null;
  const appliedAt = last.reviewedAt.toISOString();
  if (last.incoming === "OLDER") return `a questão já tem uma conferência mais nova, de ${appliedAt}`;
  const same = last.verdict === decision.verdict && last.digest === decision.digest && last.reviewer === review.reviewer;
  return same ? null : `conflita com a conferência de ${appliedAt} já aplicada`;
}

/** Guarda a decisão como a última da questão; a mesma conferência reaplicada não muda nada. */
async function recordDecision(client: PoolClient, questionId: string, review: ParsedReadingReview, decision: Decision) {
  await client.query(
    `INSERT INTO question_reading_decision(question_id,verdict,reading_digest,reviewer,reviewed_at) VALUES($1,$2,$3,$4,$5)
     ON CONFLICT(question_id) DO UPDATE SET verdict=EXCLUDED.verdict,reading_digest=EXCLUDED.reading_digest,
       reviewer=EXCLUDED.reviewer,reviewed_at=EXCLUDED.reviewed_at,decided_at=clock_timestamp()
     WHERE question_reading_decision.reviewed_at < EXCLUDED.reviewed_at`,
    [questionId, decision.verdict, decision.digest, review.reviewer, review.reviewedAt],
  );
}

async function optionLetters(client: PoolClient, versionId: string): Promise<string[]> {
  return (await client.query<{ id: string }>(
    "SELECT id FROM question_option WHERE question_id=$1 ORDER BY position",
    [versionId],
  )).rows.map((option) => option.id);
}

const sameSequence = (left: readonly string[], right: readonly string[]) =>
  left.length === right.length && left.every((value, index) => value === right[index]);

async function currentDigest(client: PoolClient, questionId: string): Promise<string | undefined> {
  return (await client.query<{ digest: string }>(
    "SELECT reading_digest AS digest FROM question_reading WHERE question_id=$1",
    [questionId],
  )).rows[0]?.digest;
}

/** Grava blocos e alternativas e troca as figuras da questão pelas desta leitura. */
async function writeReading(
  client: PoolClient,
  ctx: Context,
  questionId: string,
  item: ReadingItem,
  digest: string,
  figures: readonly StoredImage[],
  notes: string,
) {
  const { extractor } = ctx.reading;
  const { reviewer, reviewedAt } = ctx.review;
  await client.query(
    `INSERT INTO question_reading(question_id,blocks,options,reading_digest,extractor,reviewer,reviewed_at,review_notes)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT(question_id) DO UPDATE SET blocks=EXCLUDED.blocks,options=EXCLUDED.options,
       reading_digest=EXCLUDED.reading_digest,extractor=EXCLUDED.extractor,reviewer=EXCLUDED.reviewer,
       reviewed_at=EXCLUDED.reviewed_at,review_notes=EXCLUDED.review_notes,published_at=clock_timestamp()`,
    [questionId, JSON.stringify(item.blocks), JSON.stringify(item.options), digest, extractor, reviewer, reviewedAt, notes],
  );
  await client.query("DELETE FROM question_reading_figure WHERE question_id=$1", [questionId]);
  for (const [index, figure] of figures.entries()) {
    await client.query(
      "INSERT INTO question_reading_figure(question_id,position,asset_sha256,source_page,box,dpi) VALUES($1,$2,$3,$4,$5,$6)",
      [questionId, index + 1, figure.sha256, figure.page, [figure.box.x0, figure.box.y0, figure.box.x1, figure.box.y1], FIGURE_DPI],
    );
  }
}

async function publishItem(client: PoolClient, ctx: Context, key: string, notes: string): Promise<Outcome> {
  const item = ctx.reading.items.get(key);
  if (!item) return { rejected: "questão ausente do arquivo de leitura" };
  const question = await officialQuestion(client, ctx.examSourceId, key);
  if (!question?.versionId) return { rejected: "questão sem versão publicada" };
  const decision: Decision = { verdict: "APPROVED", digest: readingDigest(item) };
  const conflict = await decisionConflict(client, question.id, ctx.review, decision);
  if (conflict) return { rejected: conflict };
  const letters = await optionLetters(client, question.versionId);
  if (!sameSequence(letters, item.options.map((option) => option.letter)))
    return { rejected: `as alternativas da leitura diferem das da versão publicada (${letters.join(", ")})` };

  // Os arquivos vêm antes da comparação: republicar a mesma leitura repõe a
  // figura que falte no disco, sem gravar outra publicação.
  const figures = await storeVerifiedCrops(client, key, item.figures, ctx.readFigure);
  await recordDecision(client, question.id, ctx.review, decision);
  if (await currentDigest(client, question.id) === decision.digest) return "unchanged";
  await writeReading(client, ctx, question.id, item, decision.digest, figures, notes);
  await recordEvent(client, question, ctx.review.reviewer, "READING_PUBLISHED",
    `Leitura extraída por ${ctx.reading.extractor} e conferida por agente em ${ctx.review.reviewedAt}; sem revisão humana.`);
  return "published";
}

/** Bloqueada na conferência: a leitura publicada sai, e a questão volta ao recorte. */
async function withdrawItem(client: PoolClient, ctx: Context, key: string, reason: string): Promise<Outcome> {
  const question = await officialQuestion(client, ctx.examSourceId, key);
  // Sem a questão não há onde guardar a decisão, e uma aprovação anterior
  // passaria depois da publicação dela. Por isso a recusa explícita.
  if (!question) return { rejected: "questão ainda não publicada: o bloqueio não fica registrado" };
  const decision: Decision = { verdict: "BLOCKED", digest: null };
  const conflict = await decisionConflict(client, question.id, ctx.review, decision);
  if (conflict) return { rejected: conflict };
  await recordDecision(client, question.id, ctx.review, decision);
  const removed = await client.query("DELETE FROM question_reading WHERE question_id=$1", [question.id]);
  if (!removed.rowCount) return "blocked";
  await recordEvent(client, question, ctx.review.reviewer, "READING_WITHDRAWN",
    `Leitura retirada na conferência de ${ctx.review.reviewedAt}: ${reason}`);
  return "withdrawn";
}

function record(summary: ReadingPublicationSummary, verdict: ReadingVerdict, outcome: Outcome) {
  if (typeof outcome === "object") {
    summary.rejected.push({ key: verdict.key, reason: outcome.rejected });
    return;
  }
  if (outcome !== "blocked") summary[outcome].push(verdict.key);
  if (verdict.verdict === "BLOCKED") summary.blocked.push({ key: verdict.key, reason: verdict.reason });
}

export async function publishReadings(input: ReadingPublicationInput): Promise<ReadingPublicationSummary> {
  const review = parseReadingReview(input.review);
  const exam = await catalogExam(review, input.catalog);
  const manifest = closedRecord(input.manifest, ["document", "examSha256", "renderer", "items"], "Manifesto de recortes");
  if (manifest.document !== exam.id || manifest.examSha256 !== exam.sha256)
    fail("O manifesto de recortes precisa ser da mesma prova da leitura.", 400);
  const pages = parsePageGeometry(manifest.renderer, exam.pageCount);
  const reading = parseReading(input.reading, pages);
  assertIndependentReview(reading, review, input.readingSha256);

  const summary: ReadingPublicationSummary = {
    document: exam.id,
    extractor: reading.extractor,
    reviewer: review.reviewer,
    published: [],
    unchanged: [],
    withdrawn: [],
    blocked: [],
    rejected: [],
  };
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [`question-reading/${exam.sha256}`]);
    const ctx: Context = {
      examSourceId: await verifiedExamSource(client, exam.sha256, pages.length),
      reading,
      review,
      readFigure: input.readFigure,
    };
    for (const verdict of review.items) {
      await client.query("SAVEPOINT reading_item");
      const outcome = verdict.verdict === "APPROVED"
        ? await publishItem(client, ctx, verdict.key, verdict.notes)
        : await withdrawItem(client, ctx, verdict.key, verdict.reason);
      if (typeof outcome === "object") await client.query("ROLLBACK TO SAVEPOINT reading_item");
      await client.query("RELEASE SAVEPOINT reading_item");
      record(summary, verdict, outcome);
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
