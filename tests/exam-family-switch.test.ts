import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

// Instância que serve só as famílias do Inep (ADR-017): o POSCOMP fica no banco,
// mas some das rotas públicas. Cada arquivo de teste roda em processo próprio,
// então a variável vale só aqui. Fixtures TEST ONLY, removidas ao fim.
process.env.EXAM_FAMILIES = "ENADE,PND";
const assetDir = await mkdtemp(path.join(tmpdir(), "family-switch-assets-"));
process.env.QUESTION_ASSET_DIR = assetDir;
const { createApp, db } = await import("../apps/api/src/main.js");
const { storeAsset } = await import("../apps/api/src/question-images.js");
const { enabledFamilies } = await import("../apps/api/src/exam-families.js");
const { WITHDRAWN_PROMPT } = await import("../apps/api/src/exam.js");

const prefix = `family-switch-${randomUUID()}`;
const sources: string[] = [], owners: string[] = [];
let app: Awaited<ReturnType<typeof createApp>>, base: string, cookie: string;
let exam: string, versions: string[] = [], imageSha: string;

async function source(kind: "EXAM" | "ANSWER_KEY") {
  const id = randomUUID();
  await db.query(
    `INSERT INTO source_document(id,title,official_url,kind,year,area,modality,sha256,byte_size,page_count,exam_family_id,
       status,is_final,key_finality,verification_origin,assisted_verifier,reviewed_at)
     VALUES($1,'TEST ONLY POSCOMP',$2,$3,2024,'TEST ONLY Computação','POS_GRADUACAO',$4,64,2,'POSCOMP',
       'VERIFIED',$5,$6,'ASSISTED','test-only-reviewer',clock_timestamp())`,
    [id, `https://www.sbc.org.br/test-only/${id}.pdf`, kind, createHash("sha256").update(id).digest("hex"),
      kind === "ANSWER_KEY", kind === "ANSWER_KEY" ? "ONLY_PUBLISHED" : null],
  );
  sources.push(id);
  return id;
}

before(async () => {
  app = await createApp(); await app.listen(0, "127.0.0.1"); base = await app.getUrl();
  exam = await source("EXAM");
  const key = await source("ANSWER_KEY");
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    imageSha = (await storeAsset(client, await readFile("tests/fixtures/test-only-question.webp"))).sha256;
    for (let n = 1; n <= 12; n++) {
      const parent = `${prefix}-${n}`, id = `${parent}-v1`;
      await client.query("INSERT INTO editorial_question(id,origin,official_exam_id,official_question_number) VALUES($1,'OFFICIAL',$2,$3)", [parent, exam, n]);
      await client.query(
        `INSERT INTO question_version(id,question_id,version_number,title,topic,prompt,origin,editorial_status,explanation,
           correct_option_id,author_credit,explanation_credit,exam_source_id,key_source_id,source_page,source_question_number,key_page,
           review_origin,assisted_extractor,assisted_reviewer,reviewed_at)
         VALUES($1,$2,1,$3,'Redes','TEST ONLY enunciado POSCOMP','OFFICIAL','DRAFT','TEST ONLY explicação',$4,'SBC',
           'TEST ONLY comentário',$5,$6,1,$7,1,'ASSISTED','test-only-extractor','test-only-reviewer',clock_timestamp())`,
        [id, parent, `TEST ONLY POSCOMP ${n}`, `${id}-A`, exam, key, n]);
      for (const [position, letter] of ["A", "B"].entries())
        await client.query("INSERT INTO question_option(question_id,id,text,position) VALUES($1,$2,$3,$4)",
          [id, `${id}-${letter}`, `TEST ONLY ${letter}`, position]);
      if (n === 1)
        await client.query("INSERT INTO question_version_image(version_id,position,asset_sha256,source_page,box,dpi) VALUES($1,1,$2,1,ARRAY[0,0,100,100]::numeric[],200)", [id, imageSha]);
      await client.query("UPDATE question_version SET editorial_status='PUBLISHED' WHERE id=$1", [id]);
      await client.query("UPDATE editorial_question SET current_version_id=$2 WHERE id=$1", [parent, id]);
      versions.push(id);
    }
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
  const session = await fetch(`${base}/api/session`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  cookie = session.headers.get("set-cookie")!.split(";")[0];
  const tokenHash = createHash("sha256").update(cookie.slice(14)).digest("hex");
  owners.push((await db.query("SELECT identity_id FROM browser_session WHERE token_hash=$1", [tokenHash])).rows[0].identity_id);
});

after(async () => {
  try {
    await db.query("DELETE FROM practice_attempt WHERE owner_id=ANY($1::uuid[])", [owners]);
    await db.query("DELETE FROM answer WHERE owner_id=ANY($1::uuid[])", [owners]);
    await db.query("DELETE FROM browser_session WHERE identity_id=ANY($1::uuid[])", [owners]);
    await db.query("DELETE FROM study_identity WHERE id=ANY($1::uuid[])", [owners]);
    await db.query("DELETE FROM editorial_question WHERE official_exam_id=ANY($1::uuid[])", [sources]);
    await db.query("DELETE FROM source_document WHERE id=ANY($1::uuid[])", [sources]);
  } finally {
    await app?.close(); await db.end(); await rm(assetDir, { recursive: true, force: true });
  }
});

const get = (route: string) => fetch(`${base}/api/${route}`, { headers: { Cookie: cookie } });

test("EXAM_FAMILIES accepts known families and refuses unknown names", () => {
  assert.deepEqual(enabledFamilies(), ["ENADE", "PND"]);
  assert.deepEqual(enabledFamilies(" poscomp "), ["POSCOMP"]);
  assert.deepEqual(enabledFamilies(""), ["ENADE", "PND", "POSCOMP"]);
  assert.throws(() => enabledFamilies("ENADE,ENEM"), /ENEM/);
});

test("a disabled family leaves the public routes but stays in the database", async () => {
  const families = await (await fetch(`${base}/api/exam-families`)).json();
  assert.deepEqual(families.families.map((f: { id: string }) => f.id), ["ENADE", "PND"]);
  assert.equal((await get(`questions/${versions[0]}`)).status, 404);
  assert.equal((await get(`question-images/${imageSha}.webp`)).status, 404);
  const catalog = await (await get("catalog?q=TEST%20ONLY%20POSCOMP")).json();
  assert.equal(catalog.total, 0);
  const editions = await (await get("editions")).json();
  assert.equal(editions.editions.some((e: { id: string }) => e.id === exam), false);
  const start = await fetch(`${base}/api/editions/${exam}/attempts`, {
    method: "POST", headers: { Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify({ requestId: randomUUID() }),
  });
  assert.equal(start.status, 409);
  assert.equal((await db.query("SELECT count(*)::int AS n FROM question_version WHERE exam_source_id=$1", [exam])).rows[0].n, 12);
});

test("an attempt started before the switch keeps working without the exam content", async () => {
  // A prova foi iniciada quando a família ainda estava ligada (inserida aqui
  // numa transação, porque o banco confere o número de itens no commit).
  const attempt = randomUUID();
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO practice_attempt(id,owner_id,request_id,size,kind,exam_source_id,deadline_at)
       VALUES($1,$2,$3,12,'EDITION',$4,clock_timestamp() + interval '4 hours')`, [attempt, owners[0], randomUUID(), exam]);
    for (const [index, version] of versions.entries())
      await client.query("INSERT INTO practice_item(attempt_id,position,question_id,version_id) SELECT $1,$2,question_id,id FROM question_version WHERE id=$3",
        [attempt, index + 1, version]);
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
  const view = await (await get(`practice/${attempt}`)).json();
  const first = view.items[0].question;
  assert.deepEqual([first.withdrawn, first.prompt, first.presentation, first.images, first.options.map((o: { text: string }) => o.text)],
    [true, WITHDRAWN_PROMPT, "TEXT", [], ["", ""]]);
  const saved = await fetch(`${base}/api/practice/${attempt}/items/1`, {
    method: "PUT", headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify({ optionId: first.options[0].id, marked: false, baseRevision: 0 }),
  });
  assert.equal(saved.status, 200);
  const finished = await (await fetch(`${base}/api/practice/${attempt}/finish`, {
    method: "POST", headers: { Cookie: cookie, "Content-Type": "application/json" }, body: "{}",
  })).json();
  assert.equal(finished.summary.correct, 1);
  assert.equal(finished.items[0].result.explanation, "");
});

test("o resultado da seleção deixa de mostrar eventos da família desligada", async () => {
  const event = await db.query(
    `INSERT INTO answer_event(owner_id,version_id,option_id,correct,origin)
     VALUES($1,$2,$3,true,'STUDY') RETURNING id`, [owners[0], versions[0], versions[0] + "-A"],
  );
  const result = await fetch(base + "/api/study-results", {
    method: "POST", headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify({ eventIds: [event.rows[0].id] }),
  });
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { items: [] });
});
