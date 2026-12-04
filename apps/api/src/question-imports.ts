import { Body, Controller, Get, HttpCode, Param, Post, Put, Query, Req } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { db } from "./database.js";
import { fail } from "./api-error.js";
import { canCurate, curator, revision, text, transaction } from "./editorial.js";
import { createEditorialDraft } from "./curation.js";
import { readArchive, sourceById, sourceFields, type Source } from "./source-store.js";
import { sourceCatalog, type CatalogDocument } from "./source-catalog.js";
import type { ApiRequest } from "./http-request.js";
import {
  assertCatalogBinding,
  boundedInt,
  buildIntakePayload,
  closedImportRecord,
  parseAssistedReviews,
  parseEditableContent,
  parseReportEnvelope,
  parseReportItem,
  SHA,
  stringList,
  UUID,
  type IntakeContent,
} from "./question-imports-validation.js";

export type { CatalogDocument } from "./source-catalog.js";

type Intake = {
  id: string;
  examSourceId: string;
  keySourceId: string | null;
  sourceKey: string;
  number: number;
  kind: string;
  pages: number[];
  raw: Record<string, unknown>;
  extraction: Record<string, unknown>;
  machineDigest: string;
  content: IntakeContent;
  assistedReview: Record<string, unknown>;
  flags: string[];
  resolvedFlags: string[];
  state: "PENDING" | "HOLD" | "DRAFTED";
  revision: number;
  lastEditor: string | null;
  draftedVersionId: string | null;
};

const INTAKE_FIELDS = `i.id,i.exam_source_id AS "examSourceId",i.key_source_id AS "keySourceId",i.source_key AS "sourceKey",i.question_number AS number,i.kind,i.pages,i.original_raw AS raw,i.extraction,i.machine_digest AS "machineDigest",i.content,i.assisted_review AS "assistedReview",i.flags,i.resolved_flags AS "resolvedFlags",i.state,i.revision,i.last_editor_id AS "lastEditor",i.drafted_version_id AS "draftedVersionId"`;

async function detail(id: string, client?: PoolClient) {
  if (!UUID.test(id)) fail("Importação não encontrada.", 404);
  const connection = client ?? db;
  const row = (await connection.query<Intake>(`SELECT ${INTAKE_FIELDS} FROM question_intake i WHERE i.id=$1`, [id])).rows[0];
  if (!row) fail("Importação não encontrada.", 404);
  const source = await sourceById(row.examSourceId, client);
  const answerKey = row.keySourceId ? await sourceById(row.keySourceId, client) : null;
  const events = (
    await connection.query(
      `SELECT event_type AS type,revision,note,created_at AS "createdAt",actor_id IS NOT NULL AS "byCurator" FROM question_intake_event WHERE intake_id=$1 ORDER BY id`,
      [id],
    )
  ).rows;
  const metadata = (s: Source) => ({
    id: s.id, title: s.title, year: s.year, area: s.area, modality: s.modality,
    status: s.status, pageCount: s.pageCount, sha256: s.sha256, isFinal: s.isFinal,
  });
  const { machineDigest: _, lastEditor: __, ...view } = row;
  return {
    ...view,
    title: row.content.title,
    year: source.year,
    modality: source.modality,
    assistedReviewStatus: row.assistedReview.status,
    source: metadata(source),
    answerKey: answerKey ? metadata(answerKey) : null,
    events,
  };
}

async function lockedIntake(client: PoolClient, id: string, expected: number, retryDraft = false): Promise<Intake> {
  if (!UUID.test(id)) fail("Importação não encontrada.", 404);
  const row = (await client.query<Intake>(`SELECT ${INTAKE_FIELDS} FROM question_intake i WHERE i.id=$1 FOR UPDATE`, [id])).rows[0];
  if (!row) fail("Importação não encontrada.", 404);
  if (row.revision !== expected && !(retryDraft && row.state === "DRAFTED" && row.revision === expected + 1))
    fail("A importação mudou. Reabra antes de continuar; seu texto local foi preservado.", 409);
  return row;
}

async function recordIntakeEvent(
  client: PoolClient,
  id: string,
  actor: string | null,
  type: string,
  rev: number,
  note: string | null,
): Promise<void> {
  await client.query(
    "INSERT INTO question_intake_event(intake_id,actor_id,event_type,revision,note) VALUES($1,$2,$3,$4,$5)",
    [id, actor, type, rev, note],
  );
}

async function bindEditedAnswerKey(
  client: PoolClient,
  exam: Source,
  row: Intake,
  keySourceId: string | null,
): Promise<{ key: Source | null; flags: string[]; extraction: Record<string, unknown> }> {
  const key = keySourceId ? await sourceById(keySourceId, client) : null;
  const flags = [...row.flags];
  let extraction = row.extraction;
  if (key && (key.kind !== "ANSWER_KEY" || key.status === "REJECTED" || key.year !== exam.year || key.area !== exam.area || key.modality !== exam.modality))
    fail("O gabarito não corresponde à prova.", 400);
  if (keySourceId !== row.keySourceId && key) {
    const catalog = await sourceCatalog();
    const examDoc = catalog.find((d) => d.kind === "EXAM" && d.sha256 === exam.sha256 && d.officialUrl === exam.officialUrl)
      ?? fail("Prova ausente do catálogo de importação.", 400);
    const keyDoc = catalog.find((d) => d.kind === "ANSWER_KEY" && d.sha256 === key.sha256 && d.officialUrl === key.officialUrl)
      ?? fail("Gabarito ausente do catálogo de importação.", 400);
    assertCatalogBinding(examDoc, keyDoc);
    await readArchive(key);
    if (examDoc.auxiliary === true || keyDoc.auxiliary === true) {
      if (!flags.includes("FONTE_AUXILIAR_DERIVADA")) flags.push("FONTE_AUXILIAR_DERIVADA");
      extraction = {
        ...extraction,
        sourceEvidence: {
          auxiliary: true,
          originalBytesAvailable: false,
          exam: { catalogId: examDoc.id, derivation: examDoc.derivation ?? null },
          answerKey: { catalogId: keyDoc.id, derivation: keyDoc.derivation ?? null },
        },
      };
    }
  }
  return { key, flags, extraction };
}

@Controller("api/curation/imports")
export class QuestionImportsController {
  @Get() async list(@Req() req: ApiRequest, @Query() query: Record<string, unknown>) {
    await curator(req);
    const input = closedImportRecord(query, ["offset", "limit", "state"]);
    const parsePage = (v: unknown, fallback: number, max: number) =>
      v === undefined
        ? fallback
        : typeof v === "string" && /^\d{1,7}$/.test(v)
          ? boundedInt(Number(v), max, "Paginação", 0)
          : fail("Paginação inválida.", 400);
    const offset = parsePage(input.offset, 0, 1_000_000);
    const limit = parsePage(input.limit, 25, 50);
    if (!limit) fail("Limite inválido.", 400);
    const state = input.state ?? null;
    if (state !== null && !["PENDING", "HOLD", "DRAFTED"].includes(state as string)) fail("Estado inválido.", 400);
    const counts: Record<string, number> = { PENDING: 0, HOLD: 0, DRAFTED: 0 };
    for (const row of (await db.query("SELECT state,count(*)::int AS count FROM question_intake GROUP BY state")).rows)
      counts[row.state] = row.count;
    const total = state ? counts[state as string] : Object.values(counts).reduce((a, b) => a + b, 0);
    const items = (
      await db.query(
        `SELECT i.id,i.source_key AS "sourceKey",i.question_number AS number,i.kind,i.state,i.revision,i.content->>'title' AS title,s.year,s.modality,i.flags,i.resolved_flags AS "resolvedFlags",(SELECT count(*)::int FROM unnest(i.flags) f WHERE NOT f=ANY(i.resolved_flags)) AS "unresolvedCount",i.assisted_review->>'status' AS "assistedReviewStatus",i.drafted_version_id AS "draftedVersionId" FROM question_intake i JOIN source_document s ON s.id=i.exam_source_id WHERE ($1::text IS NULL OR i.state=$1) ORDER BY s.year DESC,s.modality,i.question_number,i.source_key,i.id LIMIT $2 OFFSET $3`,
        [state, limit, offset],
      )
    ).rows;
    return { items, total, offset, limit, counts };
  }

  @Get(":id") async get(@Req() req: ApiRequest, @Param("id") id: string) {
    await curator(req);
    return detail(id);
  }

  @Put(":id") async edit(@Req() req: ApiRequest, @Param("id") id: string, @Body() body: unknown) {
    const input = closedImportRecord(body, ["baseRevision", "content", "resolvedFlags", "note", "keySourceId", "pages"]);
    const expected = revision(input);
    const content = parseEditableContent(input.content);
    const resolved = stringList(input.resolvedFlags, "Pendências resolvidas", 100, 160);
    const note = text(input.note, "Nota da conferência", 2000, 8);
    if (new Set(resolved).size !== resolved.length) fail("Pendências repetidas.", 400);

    return transaction(req, async (client, actor) => {
      const row = await lockedIntake(client, id, expected);
      if (row.state === "DRAFTED") fail("A questão já foi encaminhada à curadoria.", 409);
      if (resolved.some((flag) => !row.flags.includes(flag))) fail("Pendência desconhecida.", 400);
      const exam = await sourceById(row.examSourceId, client);
      const pages = input.pages === undefined
        ? row.pages
        : Array.isArray(input.pages) && input.pages.length <= 1000
          ? [...new Set(input.pages.map((n) => boundedInt(n, exam.pageCount, "Página da questão")))].sort((a, b) => a - b)
          : fail("Páginas inválidas.", 400);
      const rawKeySourceId = input.keySourceId === undefined ? row.keySourceId : input.keySourceId;
      if (rawKeySourceId !== null && (typeof rawKeySourceId !== "string" || !UUID.test(rawKeySourceId)))
        return fail("Gabarito inválido.", 400);
      const keySourceId = rawKeySourceId;

      const { key, flags, extraction } = await bindEditedAnswerKey(client, exam, row, keySourceId);
      if (content.keyPage !== null && (!key || content.keyPage > key.pageCount))
        fail("Página do gabarito fora do documento.", 400);
      const state = flags.includes("FONTE_AUXILIAR_DERIVADA") || flags.some((flag) => !resolved.includes(flag))
        ? "HOLD"
        : "PENDING";
      await client.query(
        "UPDATE question_intake SET content=$2,resolved_flags=$3,state=$4,last_editor_id=$5,key_source_id=$6,pages=$7,flags=$8,extraction=$9,revision=revision+1,updated_at=now() WHERE id=$1",
        [id, content, resolved, state, actor, keySourceId, pages, flags, extraction],
      );
      await recordIntakeEvent(client, id, actor, "EDITED", expected + 1, note);
      return detail(id, client);
    });
  }

  @Post(":id/draft") @HttpCode(200) async draft(@Req() req: ApiRequest, @Param("id") id: string, @Body() body: unknown) {
    const input = closedImportRecord(body, ["baseRevision", "fidelityConfirmed"]);
    const expected = revision(input);
    if (input.fidelityConfirmed !== true) fail("Confirme a fidelidade da transcrição ao PDF antes de continuar.", 400);

    return transaction(req, async (client, actor) => {
      const row = await lockedIntake(client, id, expected, true);
      if (row.state === "DRAFTED") {
        const v = (await client.query('SELECT question_id AS "questionId" FROM question_version WHERE id=$1', [row.draftedVersionId])).rows[0];
        return { versionId: row.draftedVersionId, questionId: v.questionId };
      }
      if (row.kind !== "OBJECTIVE" || row.raw.status === "anulada" || row.flags.includes("ANULADA"))
        fail("Questões discursivas, anuladas ou sem classificação exigem um fluxo editorial próprio.", 400);
      if (row.flags.includes("fora-escopo-ciencia-computacao"))
        fail("Esta questão pertence a outro curso do caderno compartilhado e permanece arquivada fora da curadoria de Ciência da Computação.", 400);
      if (row.flags.includes("FONTE_AUXILIAR_DERIVADA"))
        fail("Esta questão usa um trecho derivado de uma compilação. Obtenha e confira os documentos originais antes de criar um rascunho oficial.", 400);
      if (row.flags.some((flag) => !row.resolvedFlags.includes(flag)))
        fail("Resolva e registre as pendências antes de criar o rascunho.", 400);
      if (!row.keySourceId || !row.pages.length || !row.content.keyPage)
        fail("Informe as páginas e o gabarito de origem antes de continuar.", 400);

      const version = await createEditorialDraft(client, actor, {
        ...row.content,
        origin: "OFFICIAL",
        provenance: {
          examSourceId: row.examSourceId,
          keySourceId: row.keySourceId,
          page: row.pages[0],
          questionNumber: row.number,
          keyPage: row.content.keyPage,
        },
      });
      await client.query(
        "UPDATE question_intake SET state='DRAFTED',drafted_version_id=$2,fidelity_confirmed_by=$3,fidelity_confirmed_at=now(),last_editor_id=$3,revision=revision+1,updated_at=now() WHERE id=$1",
        [id, version.id, actor],
      );
      await recordIntakeEvent(
        client, id, actor, "DRAFTED", expected + 1,
        "Fidelidade ao PDF confirmada pelo curador; rascunho ainda depende de revisão editorial independente.",
      );
      return { versionId: version.id, questionId: version.questionId };
    });
  }
}

async function loadCatalogSource(
  client: PoolClient,
  catalog: ReadonlyMap<string, CatalogDocument>,
  cache: Map<string, Source>,
  id: string,
  sha: string,
  kind: string,
): Promise<Source> {
  const expected = catalog.get(id) ?? fail("O relatório não corresponde às fontes catalogadas.", 400);
  if (expected.kind !== kind || !SHA.test(sha) || expected.sha256 !== sha)
    fail("O relatório não corresponde às fontes catalogadas.", 400);
  if (cache.has(id)) return cache.get(id)!;
  const source = (
    await client.query<Source>(`SELECT ${sourceFields} FROM source_document WHERE sha256=$1 FOR SHARE`, [sha])
  ).rows[0];
  if (
    !source || source.kind !== kind || source.status === "REJECTED" ||
    source.officialUrl !== expected.officialUrl || source.year !== expected.year ||
    source.area !== expected.area || source.modality !== expected.modality ||
    (expected.byteSize !== undefined && source.byteSize !== expected.byteSize) ||
    (expected.pageCount !== undefined && source.pageCount !== expected.pageCount)
  )
    fail("Cadastre a fonte correta e confira seus metadados antes de importar questões.", 400);
  await readArchive(source);
  cache.set(id, source);
  return source;
}

async function upsertIntakeRow(
  client: PoolClient,
  params: {
    examId: string;
    answerKeyId: string | null;
    key: string;
    number: number;
    kind: string;
    pages: number[];
    raw: Record<string, unknown>;
    extraction: Record<string, unknown>;
    machineDigest: string;
    content: IntakeContent;
    review: Record<string, unknown>;
    uniqueFlags: string[];
    state: "HOLD" | "PENDING";
    actorId: string | null;
  },
): Promise<{ id: string; result: "inserted" | "updated" | "unchanged" | "protected" }> {
  const existing = (
    await client.query<Intake>(
      `SELECT ${INTAKE_FIELDS} FROM question_intake i WHERE i.exam_source_id=$1 AND i.source_key=$2 FOR UPDATE`,
      [params.examId, params.key],
    )
  ).rows[0];
  const id = existing?.id ?? randomUUID();
  if (existing?.machineDigest === params.machineDigest) return { id, result: "unchanged" };
  if (existing?.lastEditor || existing?.state === "DRAFTED") return { id, result: "protected" };
  if (existing) {
    await client.query(
      "UPDATE question_intake SET key_source_id=$2,kind=$3,pages=$4,extraction=$5,machine_digest=$6,content=$7,assisted_review=$8,flags=$9,resolved_flags='{}',state=$10,revision=revision+1,updated_at=now() WHERE id=$1",
      [id, params.answerKeyId, params.kind, params.pages, params.extraction, params.machineDigest, params.content, params.review, params.uniqueFlags, params.state],
    );
    await recordIntakeEvent(
      client, id, params.actorId, "REEXTRACTED", existing.revision + 1,
      "Nova extração/análise assistida; evidência inicial preservada. Nenhuma aprovação humana atribuída.",
    );
    return { id, result: "updated" };
  }
  await client.query(
    "INSERT INTO question_intake(id,exam_source_id,key_source_id,source_key,question_number,kind,pages,original_raw,extraction,machine_digest,content,assisted_review,flags,state,imported_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)",
    [id, params.examId, params.answerKeyId, params.key, params.number, params.kind, params.pages, params.raw, params.extraction, params.machineDigest, params.content, params.review, params.uniqueFlags, params.state, params.actorId],
  );
  await recordIntakeEvent(
    client, id, params.actorId, "IMPORTED", 1,
    "Extração em fila privada; fontes e conteúdo ainda dependem de conferência. Nenhuma aprovação humana atribuída.",
  );
  return { id, result: "inserted" };
}

/**
 * Administrative/offline entry point only. No HTTP endpoint accepts extraction
 * reports. A catalog can be injected by isolated integration tests.
 */
export async function importQuestionReport(
  report: unknown,
  options: { actorId?: string; review?: unknown; catalog?: CatalogDocument[] } = {},
) {
  const documents = options.catalog ?? await sourceCatalog();
  const catalog = new Map<string, CatalogDocument>(documents.map((d) => [d.id, d]));
  const envelope = parseReportEnvelope(report, options.review, catalog);
  if (options.actorId !== undefined && !UUID.test(options.actorId))
    fail("Identidade administrativa inválida.", 400);
  const assisted = parseAssistedReviews(options.review, catalog);

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    // Serialize each document's imports, including new rows not yet lockable.
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [`question-intake/${envelope.document.sha256}`]);
    if (options.actorId) {
      const account = await client.query("SELECT 1 FROM account WHERE identity_id=$1 FOR SHARE", [options.actorId]);
      if (!account.rowCount || !(await canCurate(client, options.actorId, true)))
        fail("A identidade informada não possui permissão de curadoria.", 403);
    }

    const loaded = new Map<string, Source>();
    const exam = await loadCatalogSource(client, catalog, loaded, envelope.documentId, envelope.document.sha256, "EXAM");
    const seen = new Set<string>();
    const results = {
      document: envelope.documentId,
      inserted: 0,
      updated: 0,
      unchanged: 0,
      protected: 0,
      items: [] as { id: string; sourceKey: string; result: string }[],
      completeness: envelope.completeness,
    };

    for (const raw of envelope.rawItems) {
      const parsed = parseReportItem(raw, seen, exam, envelope.hasDerivedText);
      if (parsed.provenance.examId !== envelope.documentId || parsed.provenance.examSha256 !== exam.sha256)
        fail("A questão pertence a outro PDF.", 400);
      const answerKey = parsed.provenance.answerKeyId == null
        ? null
        : await loadCatalogSource(
            client, catalog, loaded,
            text(parsed.provenance.answerKeyId, "Gabarito", 150),
            text(parsed.provenance.answerKeySha256, "Hash do gabarito", 64),
            "ANSWER_KEY",
          );
      const keyDocument = answerKey ? catalog.get(parsed.provenance.answerKeyId as string)! : null;
      if (answerKey && (answerKey.year !== exam.year || answerKey.area !== exam.area || answerKey.modality !== exam.modality))
        fail("O gabarito não corresponde à prova.", 400);
      if (keyDocument) assertCatalogBinding(envelope.document, keyDocument);
      if (parsed.provenance.answerKeyDefinitive !== undefined && typeof parsed.provenance.answerKeyDefinitive !== "boolean")
        fail("Indicador de gabarito inválido.", 400);

      const payload = buildIntakePayload({
        parsed,
        envelope,
        exam,
        answerKey,
        keyDocument,
        analysis: assisted.get(`${envelope.documentId}/${parsed.key}`),
      });
      const saved = await upsertIntakeRow(client, {
        examId: exam.id,
        answerKeyId: answerKey?.id ?? null,
        key: parsed.key,
        number: parsed.number,
        kind: parsed.kind,
        pages: parsed.pages,
        raw: parsed.raw,
        ...payload,
        actorId: options.actorId ?? null,
      });
      results[saved.result]++;
      results.items.push({ id: saved.id, sourceKey: parsed.key, result: saved.result });
    }
    await client.query("COMMIT");
    return results;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
