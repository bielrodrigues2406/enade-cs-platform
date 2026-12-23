import { createHash, randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";

// Provas e questões oficiais TEST ONLY: fontes conferidas por agente, gabarito
// final e a questão publicada com duas alternativas. Quem chama guarda os ids
// das fontes para removê-las ao fim.

export type Family = "ENADE" | "PND" | "POSCOMP";
export type Queryable = Pick<PoolClient, "query">;
export type OfficialExam = { id: string; key: string; credit: string };

const URLS: Record<Family, string> = {
  ENADE: "https://download.inep.gov.br/enade/test-only/",
  PND: "https://download.inep.gov.br/pnd/test-only/",
  POSCOMP: "https://www.sbc.org.br/test-only/",
};
/** Grava as fixtures de uma vez: se uma falhar, nenhuma fica no banco. */
export async function inTransaction(pool: Pool, work: (client: PoolClient) => Promise<unknown>) {
  const client = await pool.connect();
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

const sha = (value: string) => createHash("sha256").update(value).digest("hex");

/**
 * `sha256` é o do PDF; sem ele, um hash do id. A página inicial usa o de uma
 * capa do manifesto (data/exam-covers) para a prova TEST ONLY ganhar capa.
 */
export async function insertSource(client: Queryable, family: Family, kind: "EXAM" | "ANSWER_KEY" | "RESPONSE_STANDARD",
  year: number, course = "computacao", modality?: string, sha256?: string): Promise<string> {
  const id = randomUUID();
  const resolvedModality = modality ?? (family === "PND" ? "DOCENTE" : "BACHARELADO");
  await client.query(
    `INSERT INTO source_document(id,title,official_url,kind,year,area,modality,sha256,byte_size,page_count,exam_family_id,
       course_slug,status,is_final,key_finality,verification_origin,assisted_verifier,reviewed_at)
     VALUES($1,'TEST ONLY prova',$2,$3,$4,'TEST ONLY Computação',$5,$6,64,2,$7,$8,
       'VERIFIED',$9,$10,'ASSISTED','test-only-reviewer',clock_timestamp())`,
    [id, `${URLS[family]}${id}.pdf`, kind, year, resolvedModality, sha256 ?? sha(id), family, course,
      kind === "ANSWER_KEY", kind === "ANSWER_KEY" ? "ONLY_PUBLISHED" : null],
  );
  return id;
}

/**
 * Apaga as provas TEST ONLY de uma família e ano, com respostas, tentativas e
 * questões. Specs que reservam um ano chamam antes do seed, para uma rodada
 * interrompida não deixar duas edições no mesmo endereço, e ao final.
 */
export async function removeTestExams(client: Queryable, family: Family, year: number) {
  const sources = (await client.query<{ id: string }>(
    "SELECT id FROM source_document WHERE exam_family_id=$1 AND year=$2 AND title='TEST ONLY prova'", [family, year],
  )).rows.map((row) => row.id);
  if (!sources.length) return;
  await client.query(
    "DELETE FROM answer WHERE question_id IN (SELECT id FROM question_version WHERE exam_source_id=ANY($1::uuid[]))", [sources]);
  await client.query("DELETE FROM practice_attempt WHERE exam_source_id=ANY($1::uuid[])", [sources]);
  await client.query("DELETE FROM editorial_question WHERE official_exam_id=ANY($1::uuid[])", [sources]);
  await client.query("DELETE FROM source_document WHERE id=ANY($1::uuid[])", [sources]);
}

/** Prova e gabarito final da mesma família, ano e curso; `examSha256` é o do PDF da prova. */
export async function insertExam(client: Queryable, family: Family, year: number, course = "computacao", modality?: string,
  examSha256?: string): Promise<OfficialExam> {
  const id = await insertSource(client, family, "EXAM", year, course, modality, examSha256);
  const key = await insertSource(client, family, "ANSWER_KEY", year, course, modality);
  return { id, key, credit: family === "POSCOMP" ? "SBC" : "Inep" };
}

export type OfficialOptions = {
  /** Fica em rascunho, sem versão atual. */
  draft?: boolean;
  /** Vazio para questão publicada só com gabarito (D11). */
  explanation?: string;
  subject?: string;
  /** Apresentação em imagem com este recorte (já gravado em question_asset). */
  imageSha?: string;
  /** Texto das alternativas A e B; publicadas, elas não mudam mais. */
  optionTexts?: [string, string];
};

/**
 * Questão oficial publicada, salvo `draft`; devolve o id da versão. `prompt`
 * ajuda a achá-la na busca do catálogo. A alternativa A é a correta.
 */
export async function insertOfficial(client: Queryable, exam: OfficialExam, number: number, topic: string, prompt: string,
  options: OfficialOptions = {}) {
  const parent = `test-only-official-${exam.id}-${number}`, id = `${parent}-v1`;
  await client.query("INSERT INTO editorial_question(id,origin,official_exam_id,official_question_number) VALUES($1,'OFFICIAL',$2,$3)",
    [parent, exam.id, number]);
  await client.query(
    `INSERT INTO question_version(id,question_id,version_number,title,topic,prompt,origin,editorial_status,explanation,
       correct_option_id,author_credit,explanation_credit,exam_source_id,key_source_id,source_page,source_question_number,key_page,
       review_origin,assisted_extractor,assisted_reviewer,reviewed_at,presentation,subject)
     VALUES($1,$2,1,$3,$4,$5,'OFFICIAL','DRAFT',$12,$6,$7,'TEST ONLY comentário',$8,$9,1,$10,1,
       'ASSISTED','test-only-extractor','test-only-reviewer',clock_timestamp(),$11,$13)`,
    [id, parent, `TEST ONLY questão ${number}`, topic, prompt, `${id}-A`, exam.credit, exam.id, exam.key, number,
      options.imageSha ? "IMAGE" : "TEXT", options.explanation ?? "TEST ONLY explicação", options.subject ?? null]);
  for (const [position, letter] of ["A", "B"].entries())
    await client.query("INSERT INTO question_option(question_id,id,text,position) VALUES($1,$2,$3,$4)",
      [id, `${id}-${letter}`, options.optionTexts?.[position] ?? `TEST ONLY ${letter}`, position]);
  if (options.imageSha)
    await client.query(
      "INSERT INTO question_version_image(version_id,position,asset_sha256,source_page,box,dpi) VALUES($1,1,$2,1,ARRAY[0,0,100,100]::numeric[],200)",
      [id, options.imageSha]);
  if (options.draft) return id;
  await client.query("UPDATE question_version SET editorial_status='PUBLISHED' WHERE id=$1", [id]);
  await client.query("UPDATE editorial_question SET current_version_id=$2 WHERE id=$1", [parent, id]);
  return id;
}
