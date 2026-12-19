import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { COMPUTACAO_AREAS } from "./fixtures/computacao-areas.js";
import {
  insertExam, insertOfficial, insertSource, type Family, type OfficialExam, type Queryable,
} from "./fixtures/official-questions.js";

// Trilhas, cursos e áreas (ADR-018, migration 036).
// - As regras do banco rodam em transações desfeitas ao fim: um curso ou uma
//   trilha TEST ONLY confirmados apareceriam nas áreas dos testes paralelos.
// - A API usa questões TEST ONLY nas trilhas existentes, removidas ao fim.
// - O POSCOMP fica desligado neste processo, como na produção (ADR-017).
process.env.EXAM_FAMILIES = "ENADE,PND";
const { createApp, db } = await import("../apps/api/src/main.js");
const { areaNamesFor, trackAreas } = await import("../apps/api/src/question-areas.js");

const batch = `TEST ONLY trilhas ${randomUUID()}`;
const sources: string[] = [], owners: string[] = [];
let app: Awaited<ReturnType<typeof createApp>>, base: string, cookie: string;
let enadeExam: string, pndExam: string;
const sha = (value: string) => createHash("sha256").update(value).digest("hex");

/** Prova TEST ONLY; as fontes entram na limpeza do fim. */
async function exam(client: Queryable, family: Family, year: number, course = "computacao") {
  const created = await insertExam(client, family, year, course);
  sources.push(created.id, created.key);
  return created;
}

/** Questão oficial publicada, com o lote no enunciado para a busca do catálogo. */
const official = (client: Queryable, exam: OfficialExam, number: number, topic: string) =>
  insertOfficial(client, exam, number, topic, `${batch} enunciado`);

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
  assert.deepEqual(Object.keys(pnd).sort(), ["available", "counts", "course", "description", "family", "id", "name", "path", "years"]);
  assert.deepEqual(pnd.family, { id: "PND", slug: "pnd", name: "PND", fullName: "Prova Nacional Docente", category: "Docência", authorCredit: "Inep" });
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
  assert.deepEqual(pnd.years, dossier.years);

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
  const combined = await json(`catalog?q=${search}&tracks=enade-computacao,pnd-computacao`);
  assert.equal(combined.total, 12);
  assert.deepEqual(combined.sources, [{ name: "PND", count: 10 }, { name: "ENADE", count: 2 }]);
  assert.deepEqual(combined.items.map((row: { topic: string }) => row.topic).sort(), await byTrack(""));
  assert.equal(combined.facets.areas.filter((area: { name: string }) => area.name === "Algoritmos").length, 1);
  const selected = await json(`catalog?q=${search}&area=Sociedade+e+ética&tracks=enade-computacao,pnd-computacao`);
  assert.equal(selected.total, 1);
  const noMatch = await json("catalog?area=Forma%C3%A7%C3%A3o+Geral&tracks=pnd-computacao");
  assert.equal(noMatch.total, 0);
  const facets = (await json(`catalog?q=${search}&track=pnd-computacao`)).facets.areas;
  assert.deepEqual(facets[0], { name: "Algoritmos", slug: "algoritmos", count: facets[0].count });

  for (const route of [
    "catalog?track=poscomp", "catalog?track=pnd-computacao&tracks=enade-computacao",
    "catalog?tracks=pnd-computacao,poscomp", "catalog?tracks=pnd-computacao,pnd-computacao",
    "catalog?tracks=pnd-computacao&tracks=enade-computacao", "catalog?tracks=", "catalog?tracks=sem-trilha",
    "catalog?tracks=" + Array.from({ length: 26 }, (_, n) => "exame-" + n).join(","), "catalog?track=sem-trilha", "catalog?track=enade-computacao&track=pnd-computacao",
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

test("o treino usa a busca inteira, intercala provas e fixa só versões oficiais elegíveis", async () => {
  const route = `catalog/practice?q=${search}&tracks=pnd-computacao,enade-computacao`;
  const { items, active } = await json(route);
  assert.equal(active, null);
  assert.equal(items.length, 12);
  assert.deepEqual(items.slice(0, 5).map((row: { family: string }) => row.family), ["ENADE","PND","ENADE","PND","PND"]);
  assert.deepEqual(Object.keys(items[0]).sort(), ["cover","family","id","number","year"]);
  assert.equal((await json(route + "&area=Sociedade+e+ética")).items.length, 1);
  assert.equal((await json(route + "&year=2001")).items.length, 0);
  for (const filter of ["offset=20","origin=generated","limit=1"]) assert.equal((await get(route + "&" + filter)).status, 400);

  const catalogIds = items.slice(0, 4).map((row: { id: string }) => row.id);
  const body = { requestId: randomUUID(), size: 4, area: null, source: "OFFICIAL_ONLY", catalogIds };
  for (const invalid of [{ size: 3 }, { catalogIds: Array(4).fill(catalogIds[0]) }, { source: "MIXED" }, { catalogIds: [] }])
    assert.equal((await post("practice", { ...body, ...invalid })).status, 400);
  for (const invalid of [{ track: "pnd-computacao" }, { area: "Redes" }, { catalogIds: [...catalogIds.slice(0, 3), "missing"] }])
    assert.equal((await post("practice", { ...body, ...invalid })).status, 409);
  const response = await post("practice", body);
  assert.equal(response.status, 201);
  const attempt = await response.json();
  assert.equal(attempt.fromCatalog, true);
  assert.equal(attempt.track, null);
  assert.deepEqual(attempt.items.map((item: {question: {id: string}}) => item.question.id), catalogIds);
  assert.deepEqual((await json(route)).active, { id: attempt.id, size: 4 });
  assert.equal((await (await post("practice", body)).json()).id, attempt.id);
  assert.equal((await post("practice", { ...body, catalogIds: [...catalogIds].reverse() })).status, 409);
  assert.equal((await post(`practice/${attempt.id}/cancel`, {})).status, 200);
});

test("disciplina usa áreas explícitas e apenas oficiais das famílias ligadas, inclusive no treino", async () => {
  const index = await json("catalog/disciplines");
  const computing = index.find((d: {id: string}) => d.id === "computacao");
  assert.deepEqual((await json("catalog?q=computacao&track=enade-computacao")).disciplineMatch,
    { id: "computacao", name: "Computação", count: computing.count });
  assert.equal((await json("catalog?q=computacao&origin=generated")).disciplineMatch, undefined);
  assert.ok(computing.families.includes("PND"));
  assert.ok(!computing.families.includes("POSCOMP"));
  assert.equal(computing.areas.reduce((n: number, a: {count: number}) => n + a.count, 0), computing.count);
  const route = `?discipline=computacao&q=${search}`;
  const result = await json("catalog" + route);
  assert.equal(result.total, 10);
  assert.equal(result.discipline, "Computação");
  assert.equal(result.overview, undefined);
  const page = await json("catalog" + route + "&offset=2&limit=2&year=2097&tracks=pnd-computacao");
  assert.deepEqual(page.items, result.items.slice(2, 4));
  assert.equal(page.total, result.total);
  assert.deepEqual(page.facets, (await json("catalog" + route + "&tracks=pnd-computacao")).facets);
  assert.deepEqual(result.sources, [{ name: "PND", count: 10 }]);
  assert.equal((await json("catalog/practice" + route)).items.length, 10);
  assert.equal((await json("catalog" + route + "&tracks=enade-computacao")).total, 0);
  assert.equal((await json("catalog" + route + "&area=Redes")).total, 0);
  for (const id of ["formacao-geral", "sociedade-e-etica"])
    assert.equal((await json(`catalog?discipline=${id}&q=${search}`)).total, 1);
  for (const id of ["", "inexistente", "computacao&discipline=computacao", "computacao&origin=generated"])
    assert.equal((await get("catalog?discipline=" + id)).status, 400);
});

test("disciplina prioriza erros após 24 h, separa tentativas e não mistura donos ou famílias", async () => {
  const route = "catalog?discipline=computacao";
  const page = async () => (await json(route)).overview;
  const initial = await page();
  assert.equal(initial.answered, 0);
  assert.equal(initial.distribution.some((row: { family: string }) => row.family === "POSCOMP"), false);
  assert.equal((await json(route + "&tracks=pnd-computacao")).overview, undefined);
  const id = (await json(route + "&q=" + search)).items[0].id;
  const answer = (letter: string, correct: boolean, hours: number) => db.query(
    `INSERT INTO answer_event(owner_id,version_id,option_id,correct,origin,answered_at)
     VALUES($1,$2,$3,$4,'STUDY',now()-$5*interval '1 hour')`,
    [owners[0], id, id + "-" + letter, correct, hours]);
  await answer("B", false, 25);
  const due = await page();
  assert.equal(due.ready, 1);
  assert.equal(due.next.retry, true);
  assert.equal(due.next.id, id);
  assert.equal((await json("catalog?discipline=formacao-geral")).overview.answered, 0);
  await answer("A", true, 1);
  const fixed = await page();
  assert.deepEqual([fixed.firstCorrect, fixed.correct, fixed.answered, fixed.ready], [0, 1, 1, 0]);
  assert.equal(fixed.recent[0].correct, true);
  assert.deepEqual([fixed.recent[0].firstLetter, fixed.recent[0].lastLetter], ["B", "A"]);
  await answer("B", false, 0);
  const waiting = await page();
  assert.equal(waiting.ready, 0);
  assert.ok(waiting.nextReview);
  assert.notEqual(waiting.next.id, id);
  const other = await fetch(base + "/api/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  const isolated = other.headers.get("set-cookie")!.split(";")[0];
  owners.push((await db.query("SELECT identity_id FROM browser_session WHERE token_hash=$1", [sha(isolated.slice(14))])).rows[0].identity_id);
  const unseen = await fetch(base + "/api/" + route, { headers: { Cookie: isolated } });
  assert.equal((await unseen.json()).overview.answered, 0);
});

test("a visão da disciplina só inclui respostas não vazias de treinos finalizados", async () => {
  const route = "catalog?discipline=computacao";
  const before = (await json(route)).overview;
  const ids = (await json(route + "&q=" + search)).items.slice(2, 5).map((q: {id: string}) => q.id);
  const result = await post("practice", { requestId: randomUUID(), size: 3, area: null, source: "OFFICIAL_ONLY", catalogIds: ids });
  const { id } = await result.json();
  assert.equal(result.status, 201);
  const save = await fetch(base + "/api/practice/" + id + "/items/1", {
    method: "PUT", headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify({ optionId: ids[0] + "-A", baseRevision: 0, marked: false }),
  });
  assert.equal(save.status, 200);
  assert.equal((await json(route)).overview.answered, before.answered);
  assert.ok((await post("practice/" + id + "/finish", {})).ok);
  const after = (await json(route)).overview;
  assert.equal(after.answered, before.answered + 1);
  assert.equal(after.correct, before.correct + 1);
});
