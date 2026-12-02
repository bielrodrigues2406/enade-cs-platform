import { after, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { db } from "../apps/api/src/database.js";
import { EXAM_FAMILIES, familyOfCatalog, officialQuestionTitle } from "../apps/api/src/exam-families.js";
import { blockOf, blueprintForSource } from "../apps/api/src/exam-blueprint.js";
import { verifyProvenance } from "../apps/api/src/source-store.js";

// Famílias, formatos e proveniência multiexame (migration 035, ADR-017).
// Fontes sintéticas TEST ONLY, removidas ao fim; nenhum documento real muda.
const sources: string[] = [];
after(async () => {
  await db.query("DELETE FROM source_document WHERE id=ANY($1::uuid[])", [sources]);
  await db.end();
});

type SourceInput = { family: string; url: string; year: number; modality: string; kind?: string; verified?: boolean };
async function insertSource(input: SourceInput) {
  const id = randomUUID();
  const verified = input.verified ?? false, kind = input.kind ?? "EXAM";
  await db.query(
    `INSERT INTO source_document(id,title,official_url,kind,year,area,modality,sha256,byte_size,page_count,exam_family_id,
       status,is_final,key_finality,verification_origin,assisted_verifier,reviewed_at)
     VALUES($1,'TEST ONLY family source',$2,$3,$4,'TEST ONLY Computação',$5,$6,64,4,$7,
       $8,$9,$10,'ASSISTED',$11,$12)`,
    [id, input.url.replace("{id}", id), kind, input.year, input.modality, createHash("sha256").update(id).digest("hex"),
      input.family, verified ? "VERIFIED" : "IMPORTED", verified && kind === "ANSWER_KEY",
      verified && kind === "ANSWER_KEY" ? "ONLY_PUBLISHED" : null, verified ? "test-only-reviewer" : null,
      verified ? new Date() : null],
  );
  sources.push(id);
  return id;
}
const poscomp = (extra: Partial<SourceInput> = {}) => insertSource({
  family: "POSCOMP", url: "https://www.sbc.org.br/test-only/{id}.pdf", year: 2024, modality: "POS_GRADUACAO", ...extra,
});

test("the exam_family rows match the API mirror", async () => {
  const rows = (await db.query(
    `SELECT id,slug,name,full_name AS "fullName",author_credit AS "authorCredit",official_url_prefixes AS "officialUrlPrefixes"
     FROM exam_family ORDER BY id`,
  )).rows;
  const mirror = Object.values(EXAM_FAMILIES)
    .map(({ catalogFamilies: _catalog, ...family }) => ({ ...family, officialUrlPrefixes: [...family.officialUrlPrefixes] }))
    .sort((a, b) => a.id.localeCompare(b.id));
  assert.deepEqual(rows, mirror);
  assert.equal(familyOfCatalog("ENADE_LICENCIATURAS").id, "ENADE");
  assert.equal(familyOfCatalog(undefined).id, "ENADE");
  assert.throws(() => familyOfCatalog("ENEM"));
});

test("a source keeps the URL, year floor and immutability of its family", async () => {
  // O POSCOMP começou em 2002, antes do ENADE.
  const first = await poscomp({ year: 2002 });
  await assert.rejects(poscomp({ url: "https://download.inep.gov.br/enade/test-only/{id}.pdf" }), { code: "23514" });
  await assert.rejects(insertSource({ family: "ENADE", url: "https://www.sbc.org.br/test-only/{id}.pdf", year: 2021, modality: "BACHARELADO" }), { code: "23514" });
  await assert.rejects(poscomp({ year: 2001 }), { code: "23514" });
  for (const column of ["exam_family_id='ENADE'", "course_slug='matematica'"])
    await assert.rejects(db.query(`UPDATE source_document SET ${column} WHERE id=$1`, [first]), { code: "23514" });
});

test("blueprints resolve by family, course, modality and year, with blocks in order", async () => {
  const enade = await insertSource({ family: "ENADE", url: "https://download.inep.gov.br/enade/test-only/{id}.pdf", year: 2021, modality: "LICENCIATURA" });
  assert.deepEqual(await blueprintForSource(enade), { id: "enade-computacao-2004-2025", minutes: 240, questionCount: null, optionCount: 5, blocks: [] });
  const recent = await poscomp();
  const blueprint = (await blueprintForSource(recent))!;
  assert.deepEqual([blueprint.questionCount, blueprint.optionCount, blueprint.blocks.map((b) => b.label)],
    [70, 5, ["Matemática", "Fundamentos da Computação", "Tecnologia da Computação"]]);
  assert.equal(blockOf(blueprint.blocks, 21)?.label, "Fundamentos da Computação");
  assert.equal(blockOf(blueprint.blocks, 71), null);
  // POSCOMP de 2019 ainda não tem formato: fica fora da prova completa e da publicação.
  assert.equal(await blueprintForSource(await poscomp({ year: 2019 })), null);

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    // Uma linha da modalidade tem precedência sobre a geral; faixas da mesma modalidade não se sobrepõem.
    await client.query(`INSERT INTO exam_blueprint VALUES('test-only-licenciatura','ENADE','computacao','LICENCIATURA',2021,2021,180,NULL,5)`);
    assert.equal((await blueprintForSource(enade, client))?.minutes, 180);
    await client.query("SAVEPOINT overlap");
    await assert.rejects(client.query(`INSERT INTO exam_blueprint VALUES('test-only-overlap','ENADE','computacao',NULL,2025,2027,240,NULL,5)`), { code: "23514" });
    await client.query("ROLLBACK TO SAVEPOINT overlap");
    await assert.rejects(client.query(`INSERT INTO exam_blueprint_block VALUES('poscomp-computacao-2022-2026',4,'Extra',60,72)`), { code: "23514" });
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
});

test("official provenance takes the family credit and refuses keys from another family", async () => {
  const exam = await poscomp({ verified: true }), key = await poscomp({ kind: "ANSWER_KEY", verified: true });
  const provenance = { examSourceId: exam, keySourceId: key, page: 1, keyPage: 1, questionNumber: 3 };
  assert.equal((await verifyProvenance(provenance)).authorCredit, "SBC");
  const enadeKey = await insertSource({ family: "ENADE", url: "https://download.inep.gov.br/enade/test-only/{id}.pdf",
    year: 2024, modality: "POS_GRADUACAO", kind: "ANSWER_KEY", verified: true });
  await assert.rejects(verifyProvenance({ ...provenance, keySourceId: enadeKey }), /família/);
});

test("question titles name the family and keep the ENADE wording", () => {
  assert.equal(officialQuestionTitle(EXAM_FAMILIES.ENADE, 2021, "BACHARELADO", 9), "ENADE 2021 · Questão 9");
  assert.equal(officialQuestionTitle(EXAM_FAMILIES.ENADE, 2021, "LICENCIATURA", 9), "ENADE 2021 · Licenciatura · Questão 9");
  assert.equal(officialQuestionTitle(EXAM_FAMILIES.POSCOMP, 2024, "POS_GRADUACAO", 51), "POSCOMP 2024 · Questão 51");
  assert.equal(officialQuestionTitle(EXAM_FAMILIES.PND, 2025, "LICENCIATURA", 3), "PND 2025 · Questão 3");
});
