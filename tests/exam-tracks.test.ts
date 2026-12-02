import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { COMPUTACAO_AREAS } from "./fixtures/computacao-areas.js";

// Trilhas, cursos e áreas (ADR-018, migration 036).
// - As regras do banco rodam em transações desfeitas ao fim: um curso ou uma
//   trilha TEST ONLY confirmados apareceriam nas áreas dos testes paralelos.
// - A API usa questões TEST ONLY nas trilhas existentes, removidas ao fim.
// - O POSCOMP fica desligado neste processo, como na produção (ADR-017).
process.env.EXAM_FAMILIES = "ENADE,PND";
const { createApp, db } = await import("../apps/api/src/main.js");
const { areaNamesFor, trackAreas } = await import("../apps/api/src/question-areas.js");

type Family = "ENADE" | "PND" | "POSCOMP";
type Queryable = Pick<PoolClient, "query">;

const batch = `TEST ONLY trilhas ${randomUUID()}`;
const prefix = `tracks-test-${randomUUID()}`;
const sources: string[] = [], owners: string[] = [];
let app: Awaited<ReturnType<typeof createApp>>, base: string, cookie: string;
let enadeExam: string, pndExam: string;
const sha = (value: string) => createHash("sha256").update(value).digest("hex");
const URLS: Record<Family, string> = {
  ENADE: "https://download.inep.gov.br/enade/test-only/",
  PND: "https://download.inep.gov.br/pnd/test-only/",
  POSCOMP: "https://www.sbc.org.br/test-only/",
};

async function insertSource(client: Queryable, family: Family, kind: "EXAM" | "ANSWER_KEY" | "RESPONSE_STANDARD",
  year: number, course = "computacao") {
  const id = randomUUID();
  await client.query(
    `INSERT INTO source_document(id,title,official_url,kind,year,area,modality,sha256,byte_size,page_count,exam_family_id,
       course_slug,status,is_final,key_finality,verification_origin,assisted_verifier,reviewed_at)
     VALUES($1,'TEST ONLY trilhas',$2,$3,$4,'TEST ONLY Computação',$5,$6,64,2,$7,$8,
       'VERIFIED',$9,$10,'ASSISTED','test-only-reviewer',clock_timestamp())`,
    [id, `${URLS[family]}${id}.pdf`, kind, year, family === "PND" ? "DOCENTE" : "BACHARELADO", sha(id), family, course,
      kind === "ANSWER_KEY", kind === "ANSWER_KEY" ? "ONLY_PUBLISHED" : null],
  );
  sources.push(id);
  return id;
}

/** Questão oficial publicada, com o lote no enunciado para a busca do catálogo. */
async function official(client: Queryable, exam: { id: string; key: string; credit: string }, number: number, topic: string) {
  const parent = `${prefix}-${exam.id.slice(0, 8)}-${number}`, id = `${parent}-v1`;
  await client.query("INSERT INTO editorial_question(id,origin,official_exam_id,official_question_number) VALUES($1,'OFFICIAL',$2,$3)",
    [parent, exam.id, number]);
  await client.query(
    `INSERT INTO question_version(id,question_id,version_number,title,topic,prompt,origin,editorial_status,explanation,
       correct_option_id,author_credit,explanation_credit,exam_source_id,key_source_id,source_page,source_question_number,key_page,
       review_origin,assisted_extractor,assisted_reviewer,reviewed_at)
     VALUES($1,$2,1,$3,$4,$5,'OFFICIAL','DRAFT','TEST ONLY explicação',$6,$7,'TEST ONLY comentário',$8,$9,1,$10,1,
       'ASSISTED','test-only-extractor','test-only-reviewer',clock_timestamp())`,
    [id, parent, `TEST ONLY questão ${number}`, topic, `${batch} enunciado`, `${id}-A`, exam.credit, exam.id, exam.key, number]);
  for (const [position, letter] of ["A", "B"].entries())
    await client.query("INSERT INTO question_option(question_id,id,text,position) VALUES($1,$2,$3,$4)",
      [id, `${id}-${letter}`, `TEST ONLY ${letter}`, position]);
  await client.query("UPDATE question_version SET editorial_status='PUBLISHED' WHERE id=$1", [id]);
  await client.query("UPDATE editorial_question SET current_version_id=$2 WHERE id=$1", [parent, id]);
  return id;
}

async function exam(client: Queryable, family: Family, year: number, course = "computacao") {
  const id = await insertSource(client, family, "EXAM", year, course);
  const key = await insertSource(client, family, "ANSWER_KEY", year, course);
  return { id, key, credit: family === "POSCOMP" ? "SBC" : "Inep" };
}

/** Regras do banco num rascunho desfeito ao fim. */
async function rolledBack(work: (client: PoolClient) => Promise<void>) {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await work(client);
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
}

/** A escrita é recusada pela regra `rule` (nome da constraint ou trecho da mensagem do gatilho). */
async function refused(client: PoolClient, sql: string, params: unknown[], code: string, rule: RegExp) {
  await client.query("SAVEPOINT refused");
  await assert.rejects(client.query(sql, params), (error: { code?: string; constraint?: string; message: string }) =>
    error.code === code && rule.test(`${error.constraint ?? ""} ${error.message}`), sql);
  await client.query("ROLLBACK TO SAVEPOINT refused");
}

before(async () => {
  app = await createApp(); await app.listen(0, "127.0.0.1"); base = await app.getUrl();
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    // ENADE de Computação: uma de Formação Geral e uma de Sociedade e ética.
    const enade = await exam(client, "ENADE", 2097);
    await official(client, enade, 1, "Formação Geral");
    await official(client, enade, 2, "Sociedade e ética");
    // PND de Computação: dez de Sistemas de informação, o mínimo de uma prova completa.
    const pnd = await exam(client, "PND", 2097);
    for (let n = 1; n <= 10; n++) await official(client, pnd, n, "Sistemas de informação");
    // POSCOMP, desligado neste processo.
    const poscomp = await exam(client, "POSCOMP", 2024);
    await official(client, poscomp, 1, "Sistemas de informação");
    await client.query("COMMIT");
    [enadeExam, pndExam] = [enade.id, pnd.id];
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
  const session = await fetch(`${base}/api/session`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  cookie = session.headers.get("set-cookie")!.split(";")[0];
  const tokenHash = sha(cookie.slice(14));
  owners.push((await db.query("SELECT identity_id FROM browser_session WHERE token_hash=$1", [tokenHash])).rows[0].identity_id);
});

after(async () => {
  try {
    await db.query("DELETE FROM practice_attempt WHERE owner_id=ANY($1::uuid[])", [owners]);
    await db.query("DELETE FROM browser_session WHERE identity_id=ANY($1::uuid[])", [owners]);
    await db.query("DELETE FROM study_identity WHERE id=ANY($1::uuid[])", [owners]);
    await db.query("DELETE FROM editorial_question WHERE official_exam_id=ANY($1::uuid[])", [sources]);
    await db.query("DELETE FROM source_document WHERE id=ANY($1::uuid[])", [sources]);
  } finally {
    await app?.close(); await db.end();
  }
});

const get = (route: string) => fetch(`${base}/api/${route}`, { headers: { Cookie: cookie } });
async function json(route: string) {
  const response = await get(route);
  assert.equal(response.status, 200, route);
  return response.json();
}
const post = (route: string, body: unknown) => fetch(`${base}/api/${route}`, {
  method: "POST", headers: { Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify(body),
});
const search = encodeURIComponent(batch);

test("seeds keep the former area list and give each exam its own taxonomy", async () => {
  assert.deepEqual((await trackAreas(null)).map((area) => area.name), [...COMPUTACAO_AREAS]);
  const enade = await trackAreas("enade-computacao");
  assert.deepEqual(enade.map((area) => area.name), [...COMPUTACAO_AREAS]);
  assert.deepEqual([enade[0].slug, enade[0].scope, enade[1].slug, enade[1].scope],
    ["formacao-geral", "FAMILY", "algoritmos", "COURSE"]);
  // Formação Geral é do ENADE: a PND e o POSCOMP de Computação têm só as do curso.
  assert.deepEqual((await trackAreas("pnd-computacao")).map((area) => area.name), COMPUTACAO_AREAS.slice(1));
  assert.deepEqual(await areaNamesFor({ course: "computacao", family: "POSCOMP" }), COMPUTACAO_AREAS.slice(1));
  assert.deepEqual(await areaNamesFor({ course: "computacao", family: "ENADE" }), [...COMPUTACAO_AREAS]);
  // Autoral e gerada: as do curso e as das famílias que o oferecem.
  assert.deepEqual(await areaNamesFor({ course: "computacao", family: null }), [...COMPUTACAO_AREAS]);
  const tracks = (await db.query("SELECT id,path FROM exam_track ORDER BY position")).rows;
  assert.deepEqual(tracks.slice(0, 3), [
    { id: "enade-computacao", path: "/enade/computacao" },
    { id: "poscomp", path: "/poscomp" },
    { id: "pnd-computacao", path: "/pnd/computacao" },
  ]);
});

test("the database refuses track paths, area scopes and course changes outside the rules", async () => {
  await rolledBack(async (client) => {
    await client.query("INSERT INTO exam_course(slug,name) VALUES('test-only-curso','TEST ONLY Curso')");
    const track = `INSERT INTO exam_track(id,exam_family_id,course_slug,path,name,description,position)
      VALUES('test-only-track','ENADE','test-only-curso',$1,'TEST ONLY trilha',$2,998)`;
    const description = "TEST ONLY descrição da trilha com o tamanho mínimo exigido pelo banco.";
    // O endereço começa pela família: nunca ocupa uma tela do aplicativo.
    for (const path of ["/provas", "/enade/computacao", "/pnd/test-only-curso", "/enade/test-only-curso/x", "/ENADE/test-only-curso"])
      await refused(client, track, [path, description], "23514", /Track path must be/);
    await client.query(track, ["/enade/test-only-curso", description]);
    // Uma trilha por família e curso.
    await refused(client, `INSERT INTO exam_track(id,exam_family_id,course_slug,path,name,description,position)
      VALUES('test-only-again','ENADE','test-only-curso','/enade','TEST ONLY de novo',$1,997)`, [description],
      "23505", /exam_track_exam_family_id_course_slug_key/);

    const area = "INSERT INTO question_area(exam_family_id,course_slug,slug,name,position) VALUES($1,$2,$3,$4,$5)";
    await refused(client, area, [null, null, "test-only", "TEST ONLY sem escopo", 50], "23514", /question_area_one_scope/);
    await refused(client, area, ["ENADE", "test-only-curso", "test-only", "TEST ONLY dois escopos", 50], "23514",
      /question_area_one_scope/);
    // Cada topic tem um único dono: área de família não repete nome nem slug de outro escopo.
    const shared = /cannot share a name or slug/;
    await refused(client, area, ["PND", null, "algoritmos-pnd", "Algoritmos", 50], "23514", shared);
    await refused(client, area, [null, "test-only-curso", "formacao-geral", "TEST ONLY Formação", 1], "23514", shared);
    await refused(client, area, [null, "test-only-curso", "formacao", "Formação Geral", 1], "23514", shared);
    await refused(client, area, [null, "computacao", "algoritmos-2", "Algoritmos", 50], "23505", /question_area_name_unique/);
    // Cursos diferentes podem ter áreas de mesmo nome (Matemática na Computação e na Matemática).
    await client.query(area, [null, "test-only-curso", "algoritmos", "Algoritmos", 1]);
    const immutable = /name, slug and scope are immutable/;
    await refused(client, "UPDATE question_area SET name='TEST ONLY renomeada' WHERE course_slug='computacao' AND slug='redes'",
      [], "23514", immutable);
    await refused(client, "UPDATE question_area SET course_slug='test-only-curso' WHERE course_slug='computacao' AND slug='redes'",
      [], "23514", immutable);
    await client.query("UPDATE question_area SET position=99 WHERE course_slug='computacao' AND slug='redes'");

    // Questão oficial herda o curso da prova; nenhuma questão troca de curso.
    const other = await exam(client, "ENADE", 2096, "test-only-curso");
    const version = await official(client, other, 1, "Algoritmos");
    const parent = version.replace(/-v1$/, "");
    assert.equal((await client.query("SELECT course_slug FROM editorial_question WHERE id=$1", [parent])).rows[0].course_slug,
      "test-only-curso");
    await refused(client, "UPDATE editorial_question SET course_slug='computacao' WHERE id=$1", [parent], "23514",
      /Question course is immutable/);
    await refused(client, "INSERT INTO editorial_question(id,origin,course_slug) VALUES('test-only-x','AUTHOR_CREATED','sem-curso')",
      [], "23503", /editorial_question_course_slug_fkey/);
    // Fonte só de curso cadastrado.
    await client.query("SAVEPOINT unknown_course");
    await assert.rejects(insertSource(client, "ENADE", "EXAM", 2097, "sem-curso"), (error: { code?: string }) => error.code === "23503");
    await client.query("ROLLBACK TO SAVEPOINT unknown_course");
  });
});

test("membership: official content stays in its exam, family areas cross courses, authored content serves the course", async () => {
  await rolledBack(async (client) => {
    await client.query("INSERT INTO exam_course(slug,name) VALUES('test-only-curso','TEST ONLY Curso')");
    await client.query(`INSERT INTO exam_track(id,exam_family_id,course_slug,path,name,description,position)
      VALUES('test-only-track','ENADE','test-only-curso','/enade/test-only-curso','TEST ONLY trilha',$1,998)`,
      ["TEST ONLY descrição da trilha com o tamanho mínimo exigido pelo banco."]);
    await client.query("INSERT INTO question_area(course_slug,slug,name,position) VALUES('test-only-curso','anatomia','TEST ONLY Anatomia',1)");
    const contains = async (track: string, family: string | null, course: string, topic: string) =>
      (await client.query("SELECT track_contains($1,$2,$3,$4) AS ok", [track, family, course, topic])).rows[0].ok;
    const cases: [string, string | null, string, string, boolean][] = [
      ["enade-computacao", "ENADE", "computacao", "Algoritmos", true],
      ["enade-computacao", "POSCOMP", "computacao", "Algoritmos", false],
      ["poscomp", "ENADE", "computacao", "Algoritmos", false],
      ["poscomp", null, "computacao", "Algoritmos", true],
      ["pnd-computacao", null, "computacao", "Algoritmos", true],
      ["poscomp", null, "computacao", "Formação Geral", false],
      ["pnd-computacao", "PND", "computacao", "Formação Geral", false],
      // A Formação Geral de um caderno de outro curso vale para todo o ENADE.
      ["enade-computacao", "ENADE", "test-only-curso", "Formação Geral", true],
      ["test-only-track", "ENADE", "computacao", "Formação Geral", true],
      ["test-only-track", null, "computacao", "Formação Geral", true],
      // O específico não atravessa cursos.
      ["test-only-track", "ENADE", "computacao", "Algoritmos", false],
      ["test-only-track", null, "computacao", "Algoritmos", false],
      ["test-only-track", null, "test-only-curso", "TEST ONLY Anatomia", true],
      ["enade-computacao", null, "test-only-curso", "TEST ONLY Anatomia", false],
      ["sem-trilha", null, "computacao", "Algoritmos", false],
    ];
    for (const [track, family, course, topic, expected] of cases)
      assert.equal(await contains(track, family, course, topic), expected, `${track} ${family} ${course} ${topic}`);

    // As mesmas regras sobre linhas reais: versão de questão e discursiva.
    const other = await exam(client, "ENADE", 2096, "test-only-curso");
    const general = await official(client, other, 1, "Formação Geral");
    const specific = await official(client, other, 2, "TEST ONLY Anatomia");
    const inTrack = async (track: string, version: string) => (await client.query(
      "SELECT question_in_track($1,q) AS ok FROM question_version q WHERE q.id=$2", [track, version])).rows[0].ok;
    assert.deepEqual([await inTrack("enade-computacao", general), await inTrack("enade-computacao", specific),
      await inTrack("test-only-track", specific), await inTrack("pnd-computacao", general)], [true, false, true, false]);
    const standard = await insertSource(client, "ENADE", "RESPONSE_STANDARD", 2096, "test-only-curso");
    await client.query(
      `INSERT INTO discursive_question(id,exam_source_id,standard_source_id,year,modality,number,area,criteria,
         review_origin,assisted_extractor,assisted_reviewer)
       VALUES('discursive-000000000000-d1',$1,$2,2096,'BACHARELADO',1,'TEST ONLY Anatomia','[{"label":null,"points":10}]',
         'ASSISTED','test-only-extractor','test-only-reviewer')`, [other.id, standard]);
    const discursive = async (track: string) => (await client.query(
      "SELECT discursive_in_track($1,d) AS ok FROM discursive_question d WHERE d.id='discursive-000000000000-d1'", [track])).rows[0].ok;
    assert.deepEqual([await discursive("test-only-track"), await discursive("enade-computacao")], [true, false]);
  });
});

test("only partial practice keeps a track", async () => {
  await rolledBack(async (client) => {
    const owner = randomUUID();
    await client.query("INSERT INTO study_identity(id) VALUES($1)", [owner]);
    await client.query("SET CONSTRAINTS ALL DEFERRED");
    await refused(client, `INSERT INTO practice_attempt(id,owner_id,request_id,size,kind,exam_source_id,deadline_at,track_id)
      VALUES(gen_random_uuid(),$1,gen_random_uuid(),10,'EDITION',$2,clock_timestamp(),'enade-computacao')`, [owner, enadeExam],
      "23514", /practice_attempt_track_kind/);
    await refused(client, `INSERT INTO practice_attempt(id,owner_id,request_id,size,track_id)
      VALUES(gen_random_uuid(),$1,gen_random_uuid(),10,'sem-trilha')`, [owner], "23503", /practice_attempt_track_id_fkey/);
  });
});

test("public tracks list only enabled families, with counts and the page dossier", async () => {
  const anonymous = await fetch(`${base}/api/tracks`);
  assert.equal(anonymous.status, 200);
  const { tracks } = await anonymous.json();
  assert.deepEqual(tracks.map((track: { id: string }) => track.id), ["enade-computacao", "pnd-computacao"]);
  const pnd = tracks[1];
  assert.deepEqual(Object.keys(pnd).sort(), ["available", "counts", "course", "description", "family", "id", "name", "path"]);
  assert.deepEqual(pnd.family, { id: "PND", slug: "pnd", name: "PND", fullName: "Prova Nacional Docente", authorCredit: "Inep" });
  assert.deepEqual(pnd.course, { slug: "computacao", name: "Computação" });
  assert.equal(pnd.available, true);
  assert.ok(pnd.counts.official >= 10 && pnd.counts.editions >= 1 && pnd.counts.fullExams >= 1, JSON.stringify(pnd.counts));

  const dossier = await (await fetch(`${base}/api/tracks/pnd-computacao`)).json();
  assert.equal(dossier.track.id, "pnd-computacao");
  assert.equal(dossier.areas.some((area: { name: string }) => area.name === "Formação Geral"), false);
  const information = dossier.areas.find((area: { slug: string }) => area.slug === "sistemas-de-informacao");
  assert.equal(information.scope, "COURSE");
  assert.ok(information.official >= 10);
  const edition = dossier.editions.find((item: { id: string }) => item.id === pndExam);
  assert.deepEqual(
    [edition.year, edition.modality, edition.objectives, edition.general, edition.discursive, edition.fullExam, edition.minutes],
    [2097, "DOCENTE", 10, 0, 0, true, 240]);
  assert.deepEqual(dossier.formats.map((format: { id: string }) => format.id), ["pnd-computacao-2025"]);
  assert.ok(dossier.years.first <= 2097 && dossier.years.last >= 2097);

  // Edição do ENADE com duas objetivas: aparece no dossiê, sem prova completa.
  const enade = await (await fetch(`${base}/api/tracks/enade-computacao`)).json();
  const small = enade.editions.find((item: { id: string }) => item.id === enadeExam);
  assert.deepEqual([small.objectives, small.general, small.fullExam, small.questionCount], [2, 1, false, 45]);
  assert.equal(enade.areas[0].slug, "formacao-geral");
  assert.deepEqual(enade.formats[0].blocks, [
    { label: "Formação Geral", first: 1, last: 15 }, { label: "Componente específico", first: 16, last: 45 }]);

  for (const route of ["tracks/poscomp", "tracks/sem-trilha", "tracks/ENADE", "tracks/a"])
    assert.equal((await fetch(`${base}/api/${route}`)).status, 404, route);
});

test("student routes filter by track and reject unknown, disabled or repeated tracks", async () => {
  const byTrack = async (track: string) => (await json(`catalog?q=${search}${track ? `&track=${track}` : ""}`)).items
    .map((item: { title: string; topic: string }) => item.topic).sort();
  assert.deepEqual(await byTrack(""), [...Array(10).fill("Sistemas de informação"), "Formação Geral", "Sociedade e ética"].sort());
  assert.deepEqual(await byTrack("pnd-computacao"), Array(10).fill("Sistemas de informação"));
  assert.deepEqual(await byTrack("enade-computacao"), ["Formação Geral", "Sociedade e ética"]);
  const facets = (await json(`catalog?q=${search}&track=pnd-computacao`)).facets.areas;
  assert.deepEqual(facets[0], { name: "Algoritmos", slug: "algoritmos", count: facets[0].count });

  for (const route of [
    "catalog?track=poscomp", "catalog?track=sem-trilha", "catalog?track=enade-computacao&track=pnd-computacao",
    "catalog?track[x]=1", "catalog?track=pnd-computacao&area=Forma%C3%A7%C3%A3o%20Geral",
    "practice?track=poscomp", "practice?other=1", "editions?track=poscomp", "me/progress?track=poscomp",
    "review?track=poscomp", "discursive?track=poscomp",
  ]) assert.equal((await get(route)).status, 400, route);

  const practice = await json("practice?track=pnd-computacao");
  assert.equal(practice.areas.some((area: { name: string }) => area.name === "Formação Geral"), false);
  assert.ok(practice.areas.every((area: { slug: string }) => /^[a-z][a-z0-9-]+$/.test(area.slug)));
  assert.ok(practice.generated.areas.every((area: { slug: string }) => area.slug));
  const progress = await json("me/progress?track=enade-computacao");
  assert.ok(progress.areas.every((area: { slug: string }) => area.slug));
  assert.deepEqual((await json("review?track=pnd-computacao")).total, 0);
  assert.ok(Array.isArray(await json("discursive?track=pnd-computacao")));

  const editions = (await json("editions?track=pnd-computacao")).editions;
  assert.ok(editions.some((edition: { id: string }) => edition.id === pndExam));
  assert.ok(editions.every((edition: { track: string }) => edition.track === "pnd-computacao"));
  const enadeEditions = (await json("editions?track=enade-computacao")).editions;
  assert.equal(enadeEditions.some((edition: { id: string }) => edition.id === pndExam), false);
});

test("a practice started in a track selects only its content and keeps the track", async () => {
  const area = "Sistemas de informação";
  const available = (await json("practice?track=pnd-computacao")).areas.find((item: { name: string }) => item.name === area);
  assert.ok(available.count >= 10);
  const requestId = randomUUID();
  const body = { requestId, size: available.count, area, track: "pnd-computacao" };
  assert.equal((await post("practice", { ...body, area: "Formação Geral" })).status, 400);
  assert.equal((await post("practice", { ...body, track: "poscomp" })).status, 400);
  const started = await post("practice", body);
  assert.equal(started.status, 201);
  const attempt = await started.json();
  assert.equal(attempt.track, "pnd-computacao");
  // Nenhuma oficial de outra família: na trilha da PND só entram a PND e o conteúdo autoral do curso.
  for (const item of attempt.items)
    assert.ok(item.question.origin !== "OFFICIAL" || item.question.provenance.exam.examFamily === "PND",
      JSON.stringify(item.question.provenance));
  assert.ok(attempt.items.filter((item: { question: { prompt: string } }) => item.question.prompt.startsWith(batch)).length === 10);
  // A mesma solicitação devolve a mesma tentativa; com outra trilha, conflito.
  assert.equal((await (await post("practice", body)).json()).id, attempt.id);
  assert.equal((await post("practice", { ...body, track: "enade-computacao" })).status, 409);
  assert.equal((await post("practice", { ...body, track: undefined })).status, 409);
  const listed = await json("practice?track=enade-computacao");
  assert.equal(listed.active.track, "pnd-computacao");
  assert.equal((await post(`practice/${attempt.id}/cancel`, {})).status, 200);
});
