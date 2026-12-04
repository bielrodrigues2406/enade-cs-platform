import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  Req,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { db } from "./database.js";
import { fail } from "./api-error.js";
import { requireIdentity } from "./session.js";
import { object, text, revision, curator, canCurate, transaction } from "./editorial.js";
import { verifyProvenance, type Provenance } from "./source-store.js";
import { recordActivity } from "./activity.js";
import type { ApiRequest } from "./http-request.js";

type Option = { id: string; text: string };
const QUEUE_ORDER = `CASE "editorialStatus" WHEN 'IN_REVIEW' THEN 0 WHEN 'DRAFT' THEN 1 ELSE 2 END,
  regexp_replace(title,'[0-9]+$',''),(substring(title from '([0-9]+)$'))::numeric NULLS FIRST,"questionId"`;

function queueInteger(value: unknown, fallback: number, min: number, max: number) {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !/^(0|[1-9]\d{0,6})$/.test(value))
    fail("Página ou quantidade inválida.", 400);
  const parsed = Number(value);
  if (parsed < min || parsed > max) fail("Página ou quantidade inválida.", 400);
  return parsed;
}

type Content = {
  origin: "AUTHOR_CREATED" | "OFFICIAL";
  explanationCredit: string;
  provenance: Provenance | null;
  title: string;
  topic: string;
  prompt: string;
  authorCredit: string;
  explanation: string;
  correctOptionId: string;
  options: Option[];
};
type Version = Content & {
  demonstration: boolean;
  id: string;
  questionId: string;
  sequence: number;
  revision: number;
  editorialStatus: string;
  createdBy: string | null;
  lastEditor: string | null;
};
function content(body: Record<string, unknown>): Content {
  const origin = body.origin ?? "AUTHOR_CREATED";
  if (!["AUTHOR_CREATED", "OFFICIAL"].includes(origin as string))
    fail("Origem inválida.", 400);
  let provenance: Provenance | null = null;
  if (origin === "OFFICIAL") {
    const raw = object(body.provenance);
    if (
      ![raw.examSourceId, raw.keySourceId].every(
        (id) =>
          typeof id === "string" &&
          /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id),
      ) ||
      ![raw.page, raw.keyPage, raw.questionNumber].every(
        (n) =>
          Number.isInteger(n) && (n as number) > 0 && (n as number) <= 1000,
      )
    )
      fail("Informe fontes, páginas e número original válidos.", 400);
    provenance = {
      examSourceId: raw.examSourceId as string,
      keySourceId: raw.keySourceId as string,
      page: raw.page as number,
      questionNumber: raw.questionNumber as number,
      keyPage: raw.keyPage as number,
    };
  } else if (body.provenance != null)
    fail("Questões autorais não recebem procedência oficial.", 400);
  // Oficial: o crédito é o da família da prova, definido em officialCredit().
  const authorCredit =
    origin === "OFFICIAL"
      ? ""
      : text(body.authorCredit, "Crédito autoral", 160);
  const options = body.options;
  if (!Array.isArray(options) || options.length < 2 || options.length > 5)
    fail("Use de 2 a 5 alternativas.", 400);
  const parsed = (options as unknown[]).map((value) => {
    const option = object(value);
    const id = text(option.id, "Identificador de alternativa", 64);
    if (!/^[a-zA-Z0-9_-]+$/.test(id))
      fail("Identificador de alternativa inválido.", 400);
    return { id, text: text(option.text, "Alternativa", 1000) };
  });
  const correctOptionId = text(body.correctOptionId, "Gabarito", 64);
  if (
    new Set(parsed.map((o) => o.id)).size !== parsed.length ||
    !parsed.some((o) => o.id === correctOptionId)
  )
    fail("Alternativas repetidas ou gabarito incompatível.", 400);
  return {
    origin: origin as Content["origin"],
    provenance,
    explanationCredit:
      origin === "OFFICIAL"
        ? text(body.explanationCredit, "Crédito do comentário editorial", 160)
        : body.explanationCredit === undefined
          ? authorCredit
          : text(body.explanationCredit, "Crédito da explicação", 160),
    title: text(body.title, "Título", 160),
    topic: text(body.topic, "Assunto", 80),
    prompt: text(body.prompt, "Enunciado", 6000),
    authorCredit,
    explanation: text(body.explanation, "Explicação", 4000),
    correctOptionId,
    options: parsed,
  };
}
const fields = `v.id,v.question_id AS "questionId",v.version_number AS sequence,v.editorial_revision AS revision,v.title,v.topic,v.prompt,v.origin,v.editorial_status AS "editorialStatus",v.author_credit AS "authorCredit",v.explanation,v.correct_option_id AS "correctOptionId",v.demonstration,v.created_by AS "createdBy",v.last_editor_id AS "lastEditor",COALESCE(v.explanation_credit,v.author_credit) AS "explanationCredit",CASE WHEN v.origin='OFFICIAL' THEN json_build_object('examSourceId',v.exam_source_id,'keySourceId',v.key_source_id,'page',v.source_page,'questionNumber',v.source_question_number,'keyPage',v.key_page) ELSE NULL END AS provenance`;
async function detail(id: string, actorId: string, client?: PoolClient) {
  if (id.length > 100) fail("Versão não encontrada.", 404);
  const row = (
    await (client ?? db).query<Version & Record<string, unknown>>(
      `SELECT ${fields},q.current_version_id AS "currentVersionId",(SELECT json_agg(json_build_object('id',o.id,'text',o.text) ORDER BY o.position) FROM question_option o WHERE o.question_id=v.id) AS options,(SELECT e.note FROM editorial_event e WHERE e.version_id=v.id AND e.event_type='REJECTED' ORDER BY e.id DESC LIMIT 1) AS "reviewNote" FROM question_version v JOIN editorial_question q ON q.id=v.question_id WHERE v.id=$1`,
      [id],
    )
  ).rows[0];
  if (!row) fail("Versão não encontrada.", 404);
  const { createdBy, lastEditor, ...dto } = row;
  return {
    ...dto,
    isAuthor: createdBy === actorId,
    canReview:
      row.editorialStatus === "IN_REVIEW" &&
      createdBy !== actorId &&
      lastEditor !== actorId,
  };
}
async function lockedVersion(
  client: PoolClient,
  id: string,
  expected: number,
): Promise<Version> {
  if (id.length > 100) fail("Versão não encontrada.", 404);
  const parent = (
    await client.query("SELECT question_id FROM question_version WHERE id=$1", [
      id,
    ])
  ).rows[0];
  if (!parent) fail("Versão não encontrada.", 404);
  await client.query(
    "SELECT id FROM editorial_question WHERE id=$1 FOR UPDATE",
    [parent.question_id],
  );
  const row = (
    await client.query<Version>(
      `SELECT ${fields} FROM question_version v WHERE id=$1 FOR UPDATE`,
      [id],
    )
  ).rows[0];
  if (!row) fail("Versão não encontrada.", 404);
  if (row.revision !== expected)
    fail(
      "A versão mudou. Reabra antes de continuar; seu texto local foi preservado.",
      409,
    );
  return row;
}
async function options(client: PoolClient, id: string, choices: Option[]) {
  await client.query("DELETE FROM question_option WHERE question_id=$1", [id]);
  for (const [position, option] of choices.entries())
    await client.query(
      "INSERT INTO question_option(question_id,id,text,position) VALUES($1,$2,$3,$4)",
      [id, option.id, option.text, position],
    );
}
async function event(
  client: PoolClient,
  questionId: string,
  versionId: string,
  actorId: string,
  type: string,
  note: string | null = null,
) {
  await client.query(
    "INSERT INTO editorial_event(question_id,version_id,actor_id,event_type,note) VALUES($1,$2,$3,$4,$5)",
    [questionId, versionId, actorId, type, note],
  );
  // Edições de rascunho ficam só no histórico editorial; o registro geral guarda os marcos.
  if (type !== "EDITED") {
    const title = (await client.query("SELECT title FROM question_version WHERE id=$1", [versionId])).rows[0]?.title;
    await recordActivity(client, { category: "CONTENT", action: `QUESTION_${type}`, actorId, subject: title, detail: note });
  }
}
async function insertVersion(
  client: PoolClient,
  questionId: string,
  actorId: string,
  input: Content,
  sequence = 1,
  demonstration = false,
) {
  const id = randomUUID();
  const p = input.provenance;
  await client.query(
    `INSERT INTO question_version(id,question_id,version_number,title,topic,prompt,origin,editorial_status,author_credit,explanation,correct_option_id,created_by,last_editor_id,demonstration,explanation_credit,exam_source_id,key_source_id,source_page,source_question_number,key_page) VALUES($1,$2,$3,$4,$5,$6,$7,'DRAFT',$8,$9,$10,$11,$11,$12,$13,$14,$15,$16,$17,$18)`,
    [
      id,
      questionId,
      sequence,
      input.title,
      input.topic,
      input.prompt,
      input.origin,
      input.authorCredit,
      input.explanation,
      input.correctOptionId,
      actorId,
      demonstration,
      input.explanationCredit,
      p?.examSourceId ?? null,
      p?.keySourceId ?? null,
      p?.page ?? null,
      p?.questionNumber ?? null,
      p?.keyPage ?? null,
    ],
  );
  await options(client, id, input.options);
  return id;
}

/**
 * Questão oficial: confere a procedência e assume o crédito da família da
 * prova (Inep, SBC). Questão autoral volta como veio.
 */
async function officialCredit(client: PoolClient, input: Content): Promise<Content> {
  if (!input.provenance) return input;
  const { authorCredit } = await verifyProvenance(input.provenance, client, true);
  return { ...input, authorCredit };
}

// Shared by manual creation and the private import queue. The caller owns the
// authenticated transaction; provenance and editorial validation stay identical.
export async function createEditorialDraft(
  client: PoolClient,
  actor: string,
  body: Record<string, unknown>,
) {
  const input = await officialCredit(client, content(body));
  const questionId = randomUUID();
  await client.query(
    "INSERT INTO editorial_question(id,origin,official_exam_id,official_question_number) VALUES($1,$2,$3,$4)",
    [questionId, input.origin, input.provenance?.examSourceId ?? null,
      input.provenance?.questionNumber ?? null],
  );
  const id = await insertVersion(client, questionId, actor, input);
  await event(client, questionId, id, actor, "CREATED");
  return detail(id, actor, client);
}

@Controller("api/curation")
export class CurationController {
  @Get("access") async access(@Req() req: ApiRequest) {
    const user = await requireIdentity(req);
    return { canCurate: !!user.email && (await canCurate(db, user.id)) };
  }
  @Get("questions") async queue(
    @Req() req: ApiRequest,
    @Query() query: Record<string, unknown>,
  ) {
    const user = await curator(req);
    if (Object.keys(query).some((key) => !["limit", "offset"].includes(key)))
      fail("Filtro inválido.", 400);
    const limit = queueInteger(query.limit, 20, 1, 50);
    const offset = queueInteger(query.offset, 0, 0, 1000000);
    // Página e total usam o mesmo snapshot; só a última versão de cada questão entra na fila.
    const result = await db.query(
      `WITH latest AS (
        SELECT v.id,v.question_id AS "questionId",v.title,v.topic,v.origin,
          v.editorial_status AS "editorialStatus",v.version_number AS sequence,
          v.editorial_revision AS revision,v.author_credit AS "authorCredit",
          q.current_version_id AS "currentVersionId",COALESCE(v.created_by=$1,false) AS "isAuthor",
          (v.editorial_status='IN_REVIEW' AND v.created_by IS DISTINCT FROM $1::uuid
            AND v.last_editor_id IS DISTINCT FROM $1::uuid) AS "canReview"
        FROM editorial_question q
        JOIN LATERAL(SELECT * FROM question_version WHERE question_id=q.id
          ORDER BY version_number DESC LIMIT 1) v ON true
      ), counts AS (
        SELECT count(*)::integer AS total FROM latest
      ), bounds AS (
        SELECT LEAST($3::integer,GREATEST(0,((total-1)/$2::integer)*$2::integer)) AS "offset"
        FROM counts
      )
      SELECT json_build_object(
        'items',COALESCE((SELECT json_agg(page ORDER BY ${QUEUE_ORDER}) FROM (
          SELECT * FROM latest ORDER BY ${QUEUE_ORDER}
          LIMIT $2 OFFSET (SELECT "offset" FROM bounds)
        ) page),'[]'::json),
        'total',(SELECT total FROM counts),'limit',$2::integer,
        'offset',(SELECT "offset" FROM bounds)
      ) AS page`,
      [user.id, limit, offset],
    );
    return result.rows[0].page;
  }
  @Get("versions/:id") async get(@Req() req: ApiRequest, @Param("id") id: string) {
    const user = await curator(req);
    return detail(id, user.id);
  }
  @Post("questions") async create(@Req() req: ApiRequest, @Body() body: unknown) {
    const input = object(body);
    return transaction(req, (client, actor) => createEditorialDraft(client, actor, input));
  }
  @Put("versions/:id") async edit(
    @Req() req: ApiRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    const input = object(body),
      expected = revision(input),
      parsed = content(input);
    return transaction(req, async (client, actor) => {
      const current = await lockedVersion(client, id, expected);
      if (!["DRAFT", "REJECTED"].includes(current.editorialStatus))
        fail("Só é possível editar rascunhos ou versões devolvidas.", 409);
      if (
        parsed.origin !== current.origin ||
        (current.provenance &&
          (parsed.provenance?.examSourceId !==
            current.provenance.examSourceId ||
            parsed.provenance?.questionNumber !==
              current.provenance.questionNumber))
      )
        fail(
          "A origem e a identidade oficial da questão não podem ser alteradas.",
          400,
        );
      const values = await officialCredit(client, parsed);
      await client.query(
        `UPDATE question_version SET title=$2,topic=$3,prompt=$4,author_credit=$5,explanation=$6,correct_option_id=$7,last_editor_id=$8,explanation_credit=$9,exam_source_id=$10,key_source_id=$11,source_page=$12,source_question_number=$13,key_page=$14,reviewed_by=NULL,reviewed_at=NULL,editorial_status='DRAFT',editorial_revision=editorial_revision+1 WHERE id=$1`,
        [
          id,
          values.title,
          values.topic,
          values.prompt,
          values.authorCredit,
          values.explanation,
          values.correctOptionId,
          actor,
          values.explanationCredit,
          values.provenance?.examSourceId ?? null,
          values.provenance?.keySourceId ?? null,
          values.provenance?.page ?? null,
          values.provenance?.questionNumber ?? null,
          values.provenance?.keyPage ?? null,
        ],
      );
      await options(client, id, values.options);
      await event(client, current.questionId, id, actor, "EDITED");
      return detail(id, actor, client);
    });
  }
  @Post("versions/:id/submit") @HttpCode(200) async submit(
    @Req() req: ApiRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    const expected = revision(object(body));
    return transaction(req, async (client, actor) => {
      const current = await lockedVersion(client, id, expected);
      if (current.editorialStatus !== "DRAFT")
        fail("Apenas rascunhos podem ser enviados para revisão.", 409);
      await client.query(
        "UPDATE question_version SET editorial_status='IN_REVIEW',editorial_revision=editorial_revision+1 WHERE id=$1",
        [id],
      );
      await event(client, current.questionId, id, actor, "SUBMITTED");
      return detail(id, actor, client);
    });
  }
  @Post("versions/:id/review") @HttpCode(200) async review(
    @Req() req: ApiRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    const input = object(body),
      expected = revision(input),
      note = text(input.note, "Parecer", 2000, 10);
    if (!["PUBLISH", "REJECT"].includes(input.decision as string))
      fail("Decisão de revisão inválida.", 400);
    if (input.decision === "PUBLISH") {
      const checklist = object(input.checklist);
      if (
        checklist.content !== true ||
        checklist.answer !== true ||
        checklist.credit !== true
      )
        fail(
          "Confira conteúdo, gabarito/explicação e crédito autoral antes de publicar.",
          400,
        );
    }
    return transaction(req, async (client, actor) => {
      const current = await lockedVersion(client, id, expected);
      if (current.editorialStatus !== "IN_REVIEW")
        fail("A versão não está aguardando revisão.", 409);
      const priorEdit = await client.query(
        "SELECT 1 FROM editorial_event WHERE version_id=$1 AND actor_id=$2 AND event_type IN ('CREATED','VERSION_CREATED','EDITED','SUBMITTED') LIMIT 1",
        [id, actor],
      );
      if (current.createdBy === actor || current.lastEditor === actor || priorEdit.rowCount)
        fail("Outra pessoa da curadoria deve revisar esta versão.", 403);
      const publish = input.decision === "PUBLISH";
      if (publish && current.origin === "OFFICIAL") {
        if (object(input.checklist).source !== true)
          fail(
            "Confira a transcrição com a prova e o gabarito definitivo antes de publicar.",
            400,
          );
        await verifyProvenance(current.provenance!, client, true);
      }
      await client.query(
        "UPDATE question_version SET editorial_status=$2,reviewed_by=$3,reviewed_at=now(),editorial_revision=editorial_revision+1 WHERE id=$1",
        [id, publish ? "PUBLISHED" : "REJECTED", actor],
      );
      if (publish)
        await client.query(
          "UPDATE editorial_question SET current_version_id=$2 WHERE id=$1",
          [current.questionId, id],
        );
      await event(
        client,
        current.questionId,
        id,
        actor,
        publish ? "PUBLISHED" : "REJECTED",
        note,
      );
      return detail(id, actor, client);
    });
  }
  @Post("questions/:id/versions") async clone(
    @Req() req: ApiRequest,
    @Param("id") questionId: string,
    @Body() body: unknown,
  ) {
    const input = object(body),
      base = text(input.baseCurrentVersionId, "Versão publicada", 100);
    if (questionId.length > 100) fail("Questão não encontrada.", 404);
    return transaction(req, async (client, actor) => {
      const parent = (
        await client.query(
          "SELECT current_version_id,origin FROM editorial_question WHERE id=$1 FOR UPDATE",
          [questionId],
        )
      ).rows[0];
      if (!parent) fail("Questão não encontrada.", 404);
      if (!["AUTHOR_CREATED", "OFFICIAL"].includes(parent.origin))
        fail("Origem não suportada neste fluxo.", 400);
      if (parent.current_version_id !== base)
        fail("A publicação atual mudou. Atualize a fila.", 409);
      const open = await client.query(
        "SELECT 1 FROM question_version WHERE question_id=$1 AND editorial_status<>'PUBLISHED'",
        [questionId],
      );
      if (open.rowCount)
        fail("Já existe uma versão aberta para esta questão.", 409);
      const current = await detail(base, actor, client);
      const next = (
        await client.query(
          "SELECT max(version_number)+1 AS sequence FROM question_version WHERE question_id=$1",
          [questionId],
        )
      ).rows[0].sequence;
      const id = await insertVersion(
        client,
        questionId,
        actor,
        current as unknown as Content,
        next,
        current.demonstration === true,
      );
      await event(client, questionId, id, actor, "VERSION_CREATED");
      return detail(id, actor, client);
    });
  }
}
