import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { PoolClient } from "pg";
import { db } from "./database.js";
import { fail } from "./api-error.js";
import { canCurate, text } from "./editorial.js";
import { sourceCatalog } from "./source-catalog.js";
import { belongsToFamily, examFamily, type ExamFamilyId } from "./exam-families.js";
import { courseOf, requireCourse } from "./exam-courses.js";

export const MODALITIES = ["BACHARELADO", "LICENCIATURA", "CST", "COMUM", "POS_GRADUACAO", "DOCENTE"] as const;
export type Modality = (typeof MODALITIES)[number];
/** Primeira edição aceita: o POSCOMP começou em 2002; o ENADE, em 2004. */
export const FIRST_EDITION_YEAR = 2002;
const MAX_SOURCE_PDF_BYTES = 10_485_760;
const UUID = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

export type Source = {
  id: string;
  title: string;
  officialUrl: string;
  kind: "EXAM" | "ANSWER_KEY" | "RESPONSE_STANDARD" | "EXAM_MAP";
  year: number;
  area: string;
  modality: Modality;
  /** Família da prova (ENADE, PND, POSCOMP), fixa depois da importação. */
  examFamily: ExamFamilyId;
  course: string;
  acquisitionMethod: "DIRECT" | "MIRROR" | "LOCAL";
  retrievalUrl: string | null;
  sha256: string;
  byteSize: number;
  pageCount: number;
  status: string;
  revision: number;
  importedBy: string | null;
  lastEditor: string | null;
  note: string | null;
  isFinal: boolean;
};

export type ImportDocumentInput = {
  title: string;
  officialUrl: string;
  kind: Source["kind"];
  year: number;
  area: string;
  modality: Source["modality"];
  pageCount: number;
  bytes: Buffer;
  actorId?: string;
  acquisitionMethod?: Source["acquisitionMethod"];
  retrievalUrl?: string;
  /** Padrão ENADE: o acervo anterior à migration 035 é todo do Inep. */
  family?: ExamFamilyId;
  /** Padrão computacao; o curso precisa estar cadastrado (ADR-018). */
  course?: string;
};

export const sourceFields = `id,title,official_url AS "officialUrl",kind,year,area,modality,sha256,byte_size AS "byteSize",page_count AS "pageCount",status,revision,imported_by AS "importedBy",last_editor_id AS "lastEditor",note,is_final AS "isFinal",acquisition_method AS "acquisitionMethod",retrieval_url AS "retrievalUrl",exam_family_id AS "examFamily",course_slug AS "course"`;

/**
 * URL HTTPS de PDF publicada pela organizadora da família (Inep, SBC). Para a
 * cópia catalogada (MIRROR) de documento que a organizadora não publicou em
 * PDF, vale também a página oficial do exame (migration 038).
 */
export function validateOfficialUrl(input: string, familyId: ExamFamilyId = "ENADE", method: Source["acquisitionMethod"] = "DIRECT") {
  const family = examFamily(familyId);
  if (method === "MIRROR" && family.officialPageUrl !== null && input === family.officialPageUrl) return input;
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return fail("URL oficial inválida.", 400);
  }
  if (
    url.protocol !== "https:" ||
    !belongsToFamily(url.toString(), family) ||
    url.username ||
    url.password ||
    url.port ||
    url.search ||
    url.hash ||
    !url.pathname.endsWith(".pdf") ||
    input.length > 2000
  )
    fail(
      `Use uma URL HTTPS de PDF publicada para o ${family.name} (${family.authorCredit}), sem credenciais ou redirecionamentos externos.`,
      400,
    );
  return url.toString();
}

export function validateMirrorUrl(input: string) {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return fail("URL da cópia inválida.", 400);
  }
  if (
    url.protocol !== "https:" ||
    url.hostname !== "raw.githubusercontent.com" ||
    url.username ||
    url.password ||
    url.port ||
    url.search ||
    url.hash ||
    input.length > 2000 ||
    !/^\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/[a-f0-9]{40}\/.+\.pdf$/.test(url.pathname)
  )
    fail(
      "Use uma cópia HTTPS do GitHub fixada no SHA completo do commit, sem credenciais ou parâmetros.",
      400,
    );
  return url.toString();
}

export function sourceMetadata(input: Record<string, unknown>) {
  const kind = input.kind;
  const modality = input.modality;
  const year = input.year;
  if (
    !["EXAM", "ANSWER_KEY", "RESPONSE_STANDARD", "EXAM_MAP"].includes(kind as string) ||
    !(MODALITIES as readonly unknown[]).includes(modality) ||
    !Number.isInteger(year) ||
    (year as number) < FIRST_EDITION_YEAR ||
    (year as number) > new Date().getUTCFullYear()
  )
    fail("Tipo, modalidade ou edição da fonte inválidos.", 400);
  return {
    title: text(input.title, "Título", 200),
    kind: kind as Source["kind"],
    year: year as number,
    area: text(input.area, "Área", 120),
    modality: modality as Source["modality"],
  };
}

export function sourcePath(sha256: string) {
  if (!/^[a-f0-9]{64}$/.test(sha256)) fail("Arquivo de fonte inválido.", 409);
  return path.join(process.env.SOURCE_ARCHIVE_DIR || path.resolve(".local/sources"), sha256 + ".pdf");
}

export async function readArchive(source: Pick<Source, "sha256" | "byteSize">): Promise<Buffer> {
  try {
    const file = sourcePath(source.sha256);
    const info = await stat(file);
    if (!info.isFile() || info.size !== source.byteSize || info.size > MAX_SOURCE_PDF_BYTES)
      fail("O arquivo arquivado não corresponde à fonte. Reimporte o documento antes de continuar.", 409);
    const bytes = await readFile(file);
    if (
      bytes.length !== source.byteSize ||
      bytes.subarray(0, 5).toString() !== "%PDF-" ||
      createHash("sha256").update(bytes).digest("hex") !== source.sha256
    )
      fail("Não foi possível confirmar a integridade do arquivo arquivado.", 409);
    return bytes;
  } catch (error) {
    if ((error as { code?: string }).code === "ENOENT")
      fail("Arquivo da fonte indisponível. Reimporte o documento antes de continuar.", 409);
    throw error;
  }
}

export async function sourceById(id: string, client?: PoolClient): Promise<Source> {
  if (!UUID.test(id)) fail("Fonte não encontrada.", 404);
  const source = (
    await (client ?? db).query<Source>(`SELECT ${sourceFields} FROM source_document WHERE id=$1`, [id])
  ).rows[0];
  return source ?? fail("Fonte não encontrada.", 404);
}

export function sourceView(source: Source, actor: string) {
  const { importedBy, lastEditor, ...dto } = source;
  return {
    ...dto,
    canReview: source.status === "IMPORTED" && importedBy !== actor && lastEditor !== actor,
  };
}

function validateImportInput(input: ImportDocumentInput) {
  const family = examFamily(input.family ?? "ENADE").id;
  const course = courseOf(input.course);
  const meta = sourceMetadata(input);
  const method = input.acquisitionMethod ?? "DIRECT";
  if (!["DIRECT", "MIRROR", "LOCAL"].includes(method)) fail("Forma de obtenção inválida.", 400);
  const url = validateOfficialUrl(input.officialUrl, family, method);
  const retrievalUrl = method === "MIRROR" ? validateMirrorUrl(input.retrievalUrl ?? "") : null;
  if (method !== "MIRROR" && input.retrievalUrl !== undefined)
    fail("Somente cópias remotas registram URL de obtenção.", 400);
  if (
    !Buffer.isBuffer(input.bytes) ||
    input.bytes.length < 5 ||
    input.bytes.length > MAX_SOURCE_PDF_BYTES ||
    input.bytes.subarray(0, 5).toString() !== "%PDF-" ||
    !Number.isInteger(input.pageCount) ||
    input.pageCount < 1 ||
    input.pageCount > 1000
  )
    fail("PDF ou número de páginas inválido.", 400);
  return { family, course, meta, url, method, retrievalUrl };
}

/** Grava os bytes do PDF de forma atômica caso ausentes ou corrompidos no arquivo local. */
async function ensureArchivedPdf(bytes: Buffer): Promise<string> {
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const file = sourcePath(sha256);
  await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  try {
    await readArchive({ sha256, byteSize: bytes.length });
  } catch (error) {
    if ((error as { getStatus?: () => number }).getStatus?.() !== 409) throw error;
    const temporary = file + "." + randomUUID() + ".tmp";
    try {
      await writeFile(temporary, bytes, { flag: "wx", mode: 0o600 });
      await rename(temporary, file);
    } finally {
      await rm(temporary, { force: true });
    }
  }
  await readArchive({ sha256, byteSize: bytes.length });
  return sha256;
}

export async function importDocument(input: ImportDocumentInput) {
  const { family, course, meta, url, method, retrievalUrl } = validateImportInput(input);
  // Antes de arquivar: um curso desconhecido não deixa PDF no acervo.
  await requireCourse(db, course);
  const sha256 = await ensureArchivedPdf(input.bytes);

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    if (input.actorId) {
      if (!UUID.test(input.actorId)) fail("UUID de curadoria inválido.", 400);
      if (!(await canCurate(client, input.actorId, true)))
        fail("A conta informada não possui papel de curadoria.", 403);
    }
    const id = randomUUID();
    const inserted = await client.query(
      "INSERT INTO source_document(id,title,official_url,kind,year,area,modality,sha256,byte_size,page_count,imported_by,last_editor_id,acquisition_method,retrieval_url,exam_family_id,course_slug) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11,$12,$13,$14,$15) ON CONFLICT(sha256) DO NOTHING RETURNING id",
      [
        id, meta.title, url, meta.kind, meta.year, meta.area, meta.modality, sha256,
        input.bytes.length, input.pageCount, input.actorId ?? null, method, retrievalUrl, family, course,
      ],
    );
    if (!inserted.rowCount) {
      const old = (
        await client.query<Source>(`SELECT ${sourceFields} FROM source_document WHERE sha256=$1`, [sha256])
      ).rows[0];
      if (
        old.officialUrl !== url || old.kind !== meta.kind || old.year !== meta.year ||
        old.area !== meta.area || old.modality !== meta.modality ||
        old.examFamily !== family || old.course !== course || old.pageCount !== input.pageCount
      )
        fail("O arquivo já existe com metadados diferentes. Confira o registro da fonte.", 409);
      await client.query("COMMIT");
      return { id: old.id, duplicate: true, status: old.status };
    }
    await client.query(
      "INSERT INTO source_event(source_id,actor_id,event_type) VALUES($1,$2,'IMPORTED')",
      [id, input.actorId ?? null],
    );
    await client.query("COMMIT");
    return { id, duplicate: false, status: "IMPORTED" };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export type Provenance = {
  examSourceId: string;
  keySourceId: string;
  page: number;
  questionNumber: number;
  keyPage: number;
};

export async function verifyProvenance(p: Provenance, client?: PoolClient, checkFiles = false) {
  const exam = await sourceById(p.examSourceId, client);
  const key = await sourceById(p.keySourceId, client);
  if (
    exam.kind !== "EXAM" || key.kind !== "ANSWER_KEY" ||
    exam.status !== "VERIFIED" || key.status !== "VERIFIED" || !key.isFinal ||
    exam.year !== key.year || exam.area !== key.area || exam.modality !== key.modality ||
    exam.examFamily !== key.examFamily || exam.course !== key.course ||
    !Number.isInteger(p.page) || p.page < 1 || p.page > exam.pageCount ||
    !Number.isInteger(p.keyPage) || p.keyPage < 1 || p.keyPage > key.pageCount ||
    !Number.isInteger(p.questionNumber) || p.questionNumber < 1 || p.questionNumber > 1000
  )
    fail("Confira prova, gabarito definitivo, família, edição, modalidade, área e páginas da questão.", 400);
  const catalog = await sourceCatalog(true);
  if (
    catalog.some(
      (document) => document.auxiliary === true && (document.sha256 === exam.sha256 || document.sha256 === key.sha256),
    )
  )
    fail("Trechos derivados de compilações ficam na fila auxiliar. Obtenha e confira os documentos originais antes de criar ou publicar uma questão oficial.", 400);
  if (checkFiles) await Promise.all([readArchive(exam), readArchive(key)]);
  // O crédito da questão oficial é o da organizadora da prova (Inep, SBC).
  return { exam, key, authorCredit: examFamily(exam.examFamily).authorCredit };
}

export const publicExam = (exam: Source) => ({
  id: exam.id,
  title: exam.title,
  officialUrl: exam.officialUrl,
  sha256: exam.sha256,
  year: exam.year,
  area: exam.area,
  modality: exam.modality,
  examFamily: exam.examFamily,
  pageCount: exam.pageCount,
});
