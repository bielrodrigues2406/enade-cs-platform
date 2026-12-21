import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { PoolClient } from "pg";
import type { CatalogDocument } from "../apps/api/src/source-catalog.js";

// Fixtures sintéticos (TEST ONLY): a questão sai pela publicação assistida e
// a leitura (ADR-021) pela publicação de leituras, no PostgreSQL real.
// Imagens próprias deste arquivo, para não disputar recortes com outros testes.
const archiveDir = await mkdtemp(path.join(tmpdir(), "enade-reading-src-"));
const assetDir = await mkdtemp(path.join(tmpdir(), "enade-reading-img-"));
process.env.SOURCE_ARCHIVE_DIR = archiveDir;
process.env.QUESTION_ASSET_DIR = assetDir;
const { createApp, db } = await import("../apps/api/src/main.js");
const { publishAssisted } = await import("../apps/api/src/assisted-publication.js");
const { publishReadings } = await import("../apps/api/src/question-reading-publication.js");
const { readingsForVersions } = await import("../apps/api/src/question-reading-view.js");
const { assetPath, webpSize } = await import("../apps/api/src/question-images.js");

const PAGE = Buffer.from("UklGRh4AAABXRUJQVlA4TBEAAAAvAkAAAAdQs840s/+BiOh/AAA=", "base64");
const FIGURE = Buffer.from("UklGRh4AAABXRUJQVlA4TBEAAAAvBMAAAAfQmWbWrP+BiOh/AAA=", "base64");
const FIGURE_2 = Buffer.from("UklGRh4AAABXRUJQVlA4TBEAAAAvAwABAAfQzJp1pv+BiOh/AAA=", "base64");
const sha = (bytes: Buffer | string) => createHash("sha256").update(bytes).digest("hex");
const sources: string[] = [];
const owners: string[] = [];
let app: Awaited<ReturnType<typeof createApp>>, base: string, student: string;

before(async () => {
  app = await createApp();
  await app.listen(0, "127.0.0.1");
  base = await app.getUrl();
  const guest = await fetch(`${base}/api/session`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  student = guest.headers.get("set-cookie")!.split(";")[0];
  const tokenHash = createHash("sha256").update(student.slice(14)).digest("hex");
  owners.push((await db.query("SELECT identity_id FROM browser_session WHERE token_hash=$1", [tokenHash])).rows[0].identity_id);
});
after(async () => {
  try {
    await db.query("DELETE FROM practice_attempt WHERE owner_id=ANY($1::uuid[])", [owners]);
    await db.query("DELETE FROM browser_session WHERE identity_id=ANY($1::uuid[])", [owners]);
    await db.query("DELETE FROM study_identity WHERE id=ANY($1::uuid[])", [owners]);
    await db.query("DELETE FROM question_intake WHERE exam_source_id=ANY($1::uuid[])", [sources]);
    await db.query("DELETE FROM editorial_question WHERE official_exam_id=ANY($1::uuid[])", [sources]);
    await db.query("DELETE FROM source_document WHERE id=ANY($1::uuid[])", [sources]);
    await db.query("DELETE FROM question_asset WHERE sha256=ANY($1)", [[PAGE, FIGURE, FIGURE_2].map(sha)]);
  } finally {
    await app?.close();
    await db.end();
    await rm(archiveDir, { recursive: true, force: true });
    await rm(assetDir, { recursive: true, force: true });
  }
});

async function source(kind: string): Promise<CatalogDocument & { sourceId: string; sha256: string }> {
  const sourceId = randomUUID();
  const bytes = Buffer.from(`%PDF-1.7\n% TEST ONLY question reading fixture ${sourceId}\n%%EOF\n`);
  const doc = {
    id: `test-only-${sourceId}`, sourceId, kind, sha256: sha(bytes), year: 2008, area: "TEST ONLY Computação",
    modality: "COMUM", byteSize: bytes.length, pageCount: 2, officialUrl: `https://download.inep.gov.br/enade/test-only/${sourceId}.pdf`,
  };
  await writeFile(path.join(archiveDir, `${doc.sha256}.pdf`), bytes, { flag: "wx" });
  await db.query(
    "INSERT INTO source_document(id,title,official_url,kind,year,area,modality,sha256,byte_size,page_count,exam_family_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'ENADE')",
    [sourceId, `TEST ONLY ${sourceId}`, doc.officialUrl, kind, doc.year, doc.area, doc.modality, doc.sha256, bytes.length, 2],
  );
  sources.push(sourceId);
  return doc;
}

const crop = (file: string, bytes: Buffer, dpi: number) => {
  const { width, height } = webpSize(bytes);
  return { file, page: 1, box: { x0: 30, y0: 60, x1: 30 + width * 72 / dpi, y1: 60 + height * 72 / dpi }, width, height, byteSize: bytes.length, sha256: sha(bytes) };
};
const options = (count = 5) => "ABCDE".slice(0, count).split("").map((letter) => ({
  letter, blocks: [{ kind: "paragraph", text: `TEST ONLY alternativa ${letter}` }],
}));

/** Prova com Q1 publicada (A–E) e Q2 bloqueada na conferência das questões. */
async function publishedExam() {
  const exam = await source("EXAM");
  const key = await source("ANSWER_KEY");
  const manifest = {
    document: exam.id, examSha256: exam.sha256, renderer: { dpi: 200, format: "image/webp", lossless: true,
      pages: [{ page: 1, width: 400, height: 600 }, { page: 2, width: 400, height: 600 }] },
    items: [1, 2].map((n) => ({ key: `Q${n}`, number: n, kind: "OBJECTIVE", fragments: [crop(`Q${n}-1.webp`, PAGE, 200)] })),
  };
  const item = (n: number) => ({
    key: `Q${n}`, kind: "OBJECTIVE", number: n, block: "COMPONENTE_ESPECIFICO", pages: [1], status: "sem-gabarito-definitivo", flags: [],
    answer: "C", prompt: `TEST ONLY: transcrição bruta da questão ${n}, com ruído de figura.\nC A 2 8`,
    options: [{ letter: "A", text: "TEST ONLY a" }],
    source: { examId: exam.id, examSha256: exam.sha256, answerKeyId: key.id, answerKeySha256: key.sha256, answerKeyDefinitive: false, answerKeyPage: 1 },
  });
  const manifestSha256 = sha(JSON.stringify(manifest));
  await publishAssisted({
    manifest, manifestSha256, catalog: [exam, key],
    report: { document: exam.id, completeness: { missing: [], unexpected: [] }, items: [item(1), item(2)] },
    review: {
      document: exam.id, examSha256: exam.sha256, cropsManifestSha256: manifestSha256, reviewer: "codex", extractor: "claude",
      reviewedAt: "2026-10-29T12:00:00Z",
      items: [
        { key: "Q1", verdict: "APPROVED", fragments: [sha(PAGE)], answer: "C", optionCount: 5, area: "Redes", notes: "TEST ONLY" },
        { key: "Q2", verdict: "BLOCKED", reason: "TEST ONLY" },
      ],
    },
    readCrop: async () => PAGE,
    finality: { documents: { [key.id]: { finality: "ONLY_PUBLISHED" } } },
  });
  const question = (await db.query<{ id: string; versionId: string }>(
    `SELECT id,current_version_id AS "versionId" FROM editorial_question WHERE official_exam_id=$1 AND official_question_number=1`,
    [exam.sourceId],
  )).rows[0];
  return { exam, key, manifest, question };
}

type Exam = Awaited<ReturnType<typeof publishedExam>>;
const TEXT = "TEST ONLY: enunciado com <b>sinais</b> que são texto.";
const reviewedOn = (day: number) => `2026-12-${day}T12:00:00Z`;
const BLOCK_Q1 = { key: "Q1", verdict: "BLOCKED", reason: "TEST ONLY: linha 2 do código trocada" };
type ReadingOptions = { text?: string; figure?: Buffer; reviewedAt?: string; verdicts?: unknown[] };

/** Leitura do extrator e conferência de outro agente, prontas para publicar. */
function readingInput(exam: Exam, { text = TEXT, figure = FIGURE, reviewedAt = reviewedOn(20), verdicts }: ReadingOptions = {}) {
  const files: Record<string, Buffer> = { "Q1-f1.webp": figure };
  const reading = {
    document: exam.exam.id, examSha256: exam.exam.sha256, extractor: "claude", harness: "claude-code",
    items: [{
      key: "Q1",
      blocks: [
        { kind: "paragraph", text },
        { kind: "code", text: "1 int main() {\n2     return 0;\n3 }" },
        { kind: "figure", image: 0, alt: "TEST ONLY: grafo com os vértices A e B." },
      ],
      options: options(),
      figures: [crop("Q1-f1.webp", figure, 300)],
    }],
  };
  const readingSha256 = sha(JSON.stringify(reading));
  const review = {
    document: exam.exam.id, examSha256: exam.exam.sha256, readingSha256, reviewer: "antigravity", harness: "antigravity",
    reviewedAt, items: verdicts ?? [{ key: "Q1", verdict: "APPROVED", notes: "TEST ONLY: blocos conferidos" }],
  };
  return {
    reading, review, readingSha256, files, manifest: exam.manifest, catalog: [exam.exam, exam.key],
    readFigure: async (file: string) => files[file],
  };
}

/** Depois de mudar a leitura, a conferência passa a apontar para o arquivo novo. */
function rehash(input: ReturnType<typeof readingInput>) {
  input.review.readingSha256 = input.readingSha256 = sha(JSON.stringify(input.reading));
  return input;
}

const get = (route: string, cookie = student) => fetch(`${base}${route}`, { headers: { Cookie: cookie } });
const events = async (questionId: string) => (await db.query<{ type: string; agent: string }>(
  "SELECT event_type AS type,agent FROM editorial_event WHERE question_id=$1 AND event_type LIKE 'READING_%' ORDER BY id", [questionId],
)).rows.map((event) => `${event.type}:${event.agent}`);
const hasReading = async (questionId: string) =>
  (await db.query("SELECT 1 FROM question_reading WHERE question_id=$1", [questionId])).rowCount === 1;
const figureUrl = (bytes: Buffer) => `/api/question-images/${sha(bytes)}.webp`;

async function inTransaction(work: (client: PoolClient) => Promise<void>) {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await work(client);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Conexão que, logo depois da primeira consulta, deixa outra conexão mudar a
 * leitura. Uma leitura montada em duas consultas misturaria as duas publicações.
 */
function changingAfterFirstQuery(change: () => Promise<unknown>): PoolClient {
  let pending: (() => Promise<unknown>) | null = change;
  const query = async (text: string, values?: unknown[]) => {
    const result = await db.query(text, values);
    const run = pending;
    pending = null;
    await run?.();
    return result;
  };
  return { query } as unknown as PoolClient;
}

test("a leitura conferida entra na questão lógica sem mudar versão, alternativas ou recortes", async () => {
  const exam = await publishedExam();
  const summary = await publishReadings(readingInput(exam));
  assert.deepEqual([summary.published, summary.rejected, summary.extractor, summary.reviewer], [["Q1"], [], "claude", "antigravity"]);

  const stored = (await db.query("SELECT extractor,reviewer,review_notes,blocks FROM question_reading WHERE question_id=$1", [exam.question.id])).rows[0];
  assert.deepEqual([stored.extractor, stored.reviewer, stored.review_notes], ["claude", "antigravity", "TEST ONLY: blocos conferidos"]);
  assert.equal(stored.blocks[1].text, "1 int main() {\n2     return 0;\n3 }");
  const figure = (await db.query("SELECT position,asset_sha256,dpi FROM question_reading_figure WHERE question_id=$1", [exam.question.id])).rows;
  assert.deepEqual(figure, [{ position: 1, asset_sha256: sha(FIGURE), dpi: 300 }]);
  const versions = (await db.query("SELECT id FROM question_version WHERE question_id=$1", [exam.question.id])).rows;
  assert.deepEqual(versions.map((v) => v.id), [exam.question.versionId]);
  assert.deepEqual(await events(exam.question.id), ["READING_PUBLISHED:antigravity"]);

  // O estudante recebe a leitura junto com o recorte de página, que continua igual.
  const detail = await (await get(`/api/questions/${exam.question.versionId}`)).json();
  assert.equal(detail.reading.status, "CONFERRED");
  assert.equal(detail.reading.blocks[0].text, TEXT);
  assert.deepEqual(detail.reading.options.map((option: { letter: string }) => option.letter), ["A", "B", "C", "D", "E"]);
  assert.deepEqual(detail.reading.figures, [{ url: figureUrl(FIGURE), width: 5, height: 4, page: 1 }]);
  assert.deepEqual(detail.images.map((image: { url: string }) => image.url), [figureUrl(PAGE)]);
  assert.match(detail.prompt, /C A 2 8/);

  // A figura da leitura sai com sessão; sem sessão, não.
  assert.equal((await get(detail.reading.figures[0].url)).status, 200);
  assert.notEqual((await fetch(`${base}${detail.reading.figures[0].url}`)).status, 200);

  // Na prova, o item traz a mesma leitura.
  const attempt = randomUUID();
  await inTransaction(async (client) => {
    await client.query("INSERT INTO practice_attempt(id,owner_id,request_id,size,kind) VALUES($1,$2,$3,1,'PARTIAL')", [attempt, owners[0], randomUUID()]);
    await client.query("INSERT INTO practice_item(attempt_id,position,question_id,version_id) VALUES($1,1,$2,$3)",
      [attempt, exam.question.id, exam.question.versionId]);
  });
  const view = await (await get(`/api/practice/${attempt}`)).json();
  assert.deepEqual(view.items[0].question.reading, detail.reading);
});

test("republicar a mesma leitura não muda nada; conteúdo novo substitui e fica no histórico", async () => {
  const exam = await publishedExam();
  await publishReadings(readingInput(exam));
  const again = await publishReadings(readingInput(exam));
  assert.deepEqual([again.published, again.unchanged], [[], ["Q1"]]);
  assert.deepEqual(await events(exam.question.id), ["READING_PUBLISHED:antigravity"]);

  const fixed = readingInput(exam, { text: "TEST ONLY: enunciado corrigido.", figure: FIGURE_2, reviewedAt: reviewedOn(21) });
  const replaced = await publishReadings(fixed);
  assert.deepEqual(replaced.published, ["Q1"]);
  const stored = (await db.query("SELECT blocks->0->>'text' AS text FROM question_reading WHERE question_id=$1", [exam.question.id])).rows[0];
  assert.equal(stored.text, "TEST ONLY: enunciado corrigido.");
  const figure = (await db.query("SELECT asset_sha256 FROM question_reading_figure WHERE question_id=$1", [exam.question.id])).rows;
  assert.deepEqual(figure, [{ asset_sha256: sha(FIGURE_2) }]);
  assert.deepEqual(await events(exam.question.id), ["READING_PUBLISHED:antigravity", "READING_PUBLISHED:antigravity"]);
});

test("republicar a mesma leitura repõe a figura que falta no disco, sem novo evento", async () => {
  const exam = await publishedExam();
  await publishReadings(readingInput(exam));
  await rm(assetPath(sha(FIGURE)));
  assert.equal((await get(figureUrl(FIGURE))).status, 404);

  const again = await publishReadings(readingInput(exam));
  assert.deepEqual([again.published, again.unchanged], [[], ["Q1"]]);
  assert.equal((await get(figureUrl(FIGURE))).status, 200);
  assert.deepEqual(await events(exam.question.id), ["READING_PUBLISHED:antigravity"]);
});

test("blocos e figuras saem do mesmo instante, mesmo com troca ou retirada concorrente", async () => {
  const exam = await publishedExam();
  const { versionId } = exam.question;
  const shown = async (client?: PoolClient) => {
    const reading = (await readingsForVersions([versionId], client)).get(versionId);
    const [first] = reading?.blocks ?? [];
    return reading && { text: "text" in first ? first.text : undefined, figures: reading.figures.map((figure) => figure.url) };
  };
  const original = { text: TEXT, figures: [figureUrl(FIGURE)] };
  const fixed = { text: "TEST ONLY: enunciado corrigido.", figures: [figureUrl(FIGURE_2)] };
  await publishReadings(readingInput(exam));

  // A troca termina entre a leitura dos blocos e a das figuras: a resposta é
  // toda da leitura anterior, e a seguinte, toda da nova.
  const replacement = readingInput(exam, { text: fixed.text, figure: FIGURE_2, reviewedAt: reviewedOn(21) });
  assert.deepEqual(await shown(changingAfterFirstQuery(() => publishReadings(replacement))), original);
  assert.deepEqual(await shown(), fixed);

  // A retirada também: a resposta ainda traz a figura que os blocos citam.
  const withdrawal = readingInput(exam, { reviewedAt: reviewedOn(22), verdicts: [BLOCK_Q1] });
  assert.deepEqual(await shown(changingAfterFirstQuery(() => publishReadings(withdrawal))), fixed);
  assert.equal(await shown(), undefined);
});

test("vale a conferência mais nova; a anterior e a conflitante são recusadas, e reaplicar não muda nada", async () => {
  const exam = await publishedExam();
  const approved = readingInput(exam);
  const blocked = readingInput(exam, { reviewedAt: reviewedOn(21), verdicts: [BLOCK_Q1] });
  await publishReadings(approved);
  await publishReadings(blocked);

  // A aprovação de 20/12 não desfaz o bloqueio de 21/12, nem outra do mesmo horário.
  const older = await publishReadings(approved);
  assert.deepEqual([older.published, older.unchanged, older.rejected],
    [[], [], [{ key: "Q1", reason: "a questão já tem uma conferência mais nova, de 2026-12-21T12:00:00.000Z" }]]);
  const conflicting = await publishReadings(readingInput(exam, { reviewedAt: reviewedOn(21) }));
  assert.deepEqual(conflicting.rejected, [{ key: "Q1", reason: "conflita com a conferência de 2026-12-21T12:00:00.000Z já aplicada" }]);
  const rerun = await publishReadings(blocked);
  assert.deepEqual([rerun.withdrawn, rerun.blocked.map((item) => item.key), rerun.rejected], [[], ["Q1"], []]);
  assert.equal(await hasReading(exam.question.id), false);
  assert.deepEqual(await events(exam.question.id), ["READING_PUBLISHED:antigravity", "READING_WITHDRAWN:antigravity"]);

  // Uma conferência mais nova publica de novo, e o bloqueio anterior a ela não a retira.
  assert.deepEqual((await publishReadings(readingInput(exam, { reviewedAt: reviewedOn(22) }))).published, ["Q1"]);
  const late = await publishReadings(blocked);
  assert.deepEqual([late.withdrawn, late.blocked, late.rejected.map((item) => item.key)], [[], [], ["Q1"]]);
  assert.equal(await hasReading(exam.question.id), true);

  // O banco só aceita a leitura da última aprovação.
  await assert.rejects(
    db.query("UPDATE question_reading SET reading_digest=$2 WHERE question_id=$1", [exam.question.id, "0".repeat(64)]),
    /question_reading_is_last_approval/,
  );
});

test("a leitura só vale para versão com as mesmas letras, na mesma ordem", async () => {
  const exam = await publishedExam();
  await publishReadings(readingInput(exam));
  const published = exam.question.versionId;
  const draft = `${published}-draft`;
  const insertOptions = async (client: PoolClient, ids: string[]) => {
    for (const [position, id] of ids.entries())
      await client.query("INSERT INTO question_option(question_id,id,text,position) VALUES($1,$2,'TEST ONLY',$3)", [draft, id, position]);
  };
  // O banco confere a alternativa correta no commit; por isso as transações.
  const replaceOptions = (ids: string[]) => inTransaction(async (client) => {
    await client.query("DELETE FROM question_option WHERE question_id=$1", [draft]);
    await insertOptions(client, ids);
  });
  const withReading = async () => [...(await readingsForVersions([published, draft])).keys()].sort();

  // Rascunho copiado da versão publicada, só com A–D.
  await inTransaction(async (client) => {
    await client.query(
      `INSERT INTO question_version SELECT (jsonb_populate_record(NULL::question_version, to_jsonb(v)
         || jsonb_build_object('id',$2::text,'version_number',2,'editorial_status','DRAFT'))).*
       FROM question_version v WHERE v.id=$1`,
      [published, draft],
    );
    await insertOptions(client, ["A", "B", "C", "D"]);
  });
  assert.deepEqual(await withReading(), [published]);
  // Juntas, "AB", "C", "D" e "E" formam o mesmo texto que A–E; posição a posição, não.
  await replaceOptions(["AB", "C", "D", "E"]);
  assert.deepEqual(await withReading(), [published]);
  await replaceOptions(["A", "B", "C", "D", "E"]);
  assert.deepEqual(await withReading(), [published, draft]);
});

test("questão bloqueada perde a leitura publicada e volta ao recorte", async () => {
  const exam = await publishedExam();
  await publishReadings(readingInput(exam));
  const blocked = await publishReadings(readingInput(exam, { reviewedAt: reviewedOn(21), verdicts: [BLOCK_Q1] }));
  assert.deepEqual([blocked.withdrawn, blocked.blocked.map((item) => item.key)], [["Q1"], ["Q1"]]);
  assert.equal(await hasReading(exam.question.id), false);
  assert.equal((await db.query("SELECT 1 FROM question_reading_figure WHERE question_id=$1", [exam.question.id])).rowCount, 0);
  assert.deepEqual(await events(exam.question.id), ["READING_PUBLISHED:antigravity", "READING_WITHDRAWN:antigravity"]);
  const detail = await (await get(`/api/questions/${exam.question.versionId}`)).json();
  assert.deepEqual(detail.reading, { status: "NONE", blocks: [], options: [], figures: [] });
});

test("recusa leitura ou bloqueio sem questão publicada, com outras letras ou sem conferência independente", async () => {
  const exam = await publishedExam();
  const missing = readingInput(exam, { verdicts: [
    { key: "Q2", verdict: "APPROVED" },
    { key: "Q3", verdict: "APPROVED" },
  ] });
  missing.reading.items.push({ ...missing.reading.items[0], key: "Q2", figures: [crop("Q2-f1.webp", FIGURE, 300)] });
  missing.files["Q2-f1.webp"] = FIGURE;
  const refused = await publishReadings(rehash(missing));
  assert.deepEqual(refused.rejected, [
    { key: "Q2", reason: "questão sem versão publicada" },
    { key: "Q3", reason: "questão ausente do arquivo de leitura" },
  ]);
  // Sem a questão, o bloqueio não teria onde ficar e não barraria uma aprovação anterior depois.
  const early = await publishReadings(readingInput(exam, { verdicts: [{ key: "Q2", verdict: "BLOCKED", reason: "TEST ONLY" }] }));
  assert.deepEqual([early.blocked, early.rejected], [[], [{ key: "Q2", reason: "questão ainda não publicada: o bloqueio não fica registrado" }]]);

  const letters = readingInput(exam);
  letters.reading.items[0].options = options(4);
  assert.match((await publishReadings(rehash(letters))).rejected[0].reason, /alternativas da leitura diferem.*\(A, B, C, D, E\)/);
  assert.equal(await hasReading(exam.question.id), false);

  const self = readingInput(exam);
  await assert.rejects(publishReadings({ ...self, review: { ...self.review, reviewer: "claude", harness: "codex" } }), /extraiu/);
  await assert.rejects(publishReadings({ ...self, readingSha256: "0".repeat(64) }), /outra versão da leitura/);

  // Prova sem questões publicadas: a fonte não foi conferida.
  const fresh = await source("EXAM");
  const unpublished = readingInput({ ...exam, exam: fresh, manifest: { ...exam.manifest, document: fresh.id, examSha256: fresh.sha256 } });
  await assert.rejects(publishReadings(unpublished), /Publique as questões da prova antes da leitura/);
});
