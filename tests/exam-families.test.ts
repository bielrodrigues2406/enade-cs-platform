import { after, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { db } from "../apps/api/src/database.js";
import { EXAM_FAMILIES, familyOfCatalog, officialQuestionTitle } from "../apps/api/src/exam-families.js";
import { blockOf, blueprintForSource } from "../apps/api/src/exam-blueprint.js";
import { validateOfficialUrl, verifyProvenance } from "../apps/api/src/source-store.js";

// Famílias, formatos e proveniência multiexame (migration 035, ADR-017).
// Fontes sintéticas TEST ONLY, removidas ao fim; nenhum documento real muda.
const sources: string[] = [];
after(async () => {
  await db.query("DELETE FROM source_document WHERE id=ANY($1::uuid[])", [sources]);
  await db.end();
});

type SourceInput = {
  family: string; url: string; year: number; modality: string; kind?: string; verified?: boolean; mirror?: boolean;
};
async function insertSource(input: SourceInput) {
  const id = randomUUID();
  const verified = input.verified ?? false, kind = input.kind ?? "EXAM";
  await db.query(
    `INSERT INTO source_document(id,title,official_url,kind,year,area,modality,sha256,byte_size,page_count,exam_family_id,
       status,is_final,key_finality,verification_origin,assisted_verifier,reviewed_at,acquisition_method,retrieval_url)
     VALUES($1,'TEST ONLY family source',$2,$3,$4,'TEST ONLY Computação',$5,$6,64,4,$7,
       $8,$9,$10,'ASSISTED',$11,$12,$13,$14)`,
    [id, input.url.replace("{id}", id), kind, input.year, input.modality, createHash("sha256").update(id).digest("hex"),
      input.family, verified ? "VERIFIED" : "IMPORTED", verified && kind === "ANSWER_KEY",
      verified && kind === "ANSWER_KEY" ? "ONLY_PUBLISHED" : null, verified ? "test-only-reviewer" : null,
      verified ? new Date() : null, input.mirror ? "MIRROR" : "DIRECT",
      input.mirror ? `https://raw.githubusercontent.com/test-only/mirror/${"0".repeat(40)}/${id}.pdf` : null],
  );
  sources.push(id);
  return id;
}
const poscomp = (extra: Partial<SourceInput> = {}) => insertSource({
  family: "POSCOMP", url: "https://www.sbc.org.br/test-only/{id}.pdf", year: 2024, modality: "POS_GRADUACAO", ...extra,
});

test("the exam_family rows match the API mirror", async () => {
  const rows = (await db.query(
    `SELECT id,slug,name,full_name AS "fullName",author_credit AS "authorCredit",official_url_prefixes AS "officialUrlPrefixes",
       official_page_url AS "officialPageUrl"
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

test("the official exam page stands in for a PDF the organizer never published, only for a mirror copy", async () => {
  // Migration 038: a página do POSCOMP vale como URL oficial só com obtenção MIRROR.
  const page = EXAM_FAMILIES.POSCOMP.officialPageUrl!;
  await poscomp({ url: page, year: 2025, mirror: true });
  await assert.rejects(poscomp({ url: page, year: 2025 }), { code: "23514" });
  // Outra página da SBC, página de outra família e família sem página continuam exigindo PDF.
  await assert.rejects(poscomp({ url: "https://www.sbc.org.br/documentosinstitucionais/", mirror: true }), { code: "23514" });
  await assert.rejects(insertSource({ family: "ENADE", url: page, year: 2021, modality: "BACHARELADO", mirror: true }), { code: "23514" });
  await assert.rejects(insertSource({ family: "ENADE", url: "https://www.gov.br/inep/pt-br/", year: 2021, modality: "BACHARELADO", mirror: true }), { code: "23514" });
  // O PDF oficial continua aceito com cópia, e a CHECK segue barrando consulta.
  await poscomp({ year: 2023, mirror: true });
  await assert.rejects(poscomp({ url: `${page}?id={id}`, mirror: true }), { code: "23514" });
});

test("the API accepts the official page only for a mirror copy of its family", () => {
  const page = EXAM_FAMILIES.POSCOMP.officialPageUrl!;
  assert.equal(validateOfficialUrl(page, "POSCOMP", "MIRROR"), page);
  assert.throws(() => validateOfficialUrl(page, "POSCOMP"), /PDF/);
  assert.throws(() => validateOfficialUrl(page, "POSCOMP", "LOCAL"), /PDF/);
  assert.throws(() => validateOfficialUrl(page, "ENADE", "MIRROR"), /PDF/);
  assert.throws(() => validateOfficialUrl("https://www.sbc.org.br/poscomp", "POSCOMP", "MIRROR"), /PDF/);
});

test("blueprints resolve by family, course, modality and year, with blocks in order", async () => {
  const enade = await insertSource({ family: "ENADE", url: "https://download.inep.gov.br/enade/test-only/{id}.pdf", year: 2021, modality: "LICENCIATURA" });
  assert.deepEqual(await blueprintForSource(enade), { id: "enade-computacao-2004-2025", minutes: 240, questionCount: null, optionCount: 5, blocks: [] });
  // POSCOMP (migration 037): 5 alternativas até 2025 e 4 a partir de 2026, nos mesmos três blocos.
  const blocks = ["Matemática", "Fundamentos da Computação", "Tecnologia de Computação"];
  const recent = (await blueprintForSource(await poscomp()))!;
  assert.deepEqual([recent.id, recent.questionCount, recent.optionCount, recent.blocks.map((b) => b.label)],
    ["poscomp-computacao-2022-2025", 70, 5, blocks]);
  const current = (await blueprintForSource(await poscomp({ year: 2026 })))!;
  assert.deepEqual([current.id, current.questionCount, current.optionCount, current.blocks.map((b) => b.label)],
    ["poscomp-computacao-2026", 70, 4, blocks]);
  assert.equal(blockOf(recent.blocks, 21)?.label, "Fundamentos da Computação");
  assert.equal(blockOf(recent.blocks, 71), null);
  // POSCOMP 2015–2019 (migration 039): mesmos números, bloco 3 impresso como "da Computação".
  const historical = (await blueprintForSource(await poscomp({ year: 2019 })))!;
  assert.deepEqual([historical.id, historical.questionCount, historical.optionCount, historical.blocks.map((b) => b.label)],
    ["poscomp-computacao-2015-2019", 70, 5, ["Matemática", "Fundamentos da Computação", "Tecnologia da Computação"]]);
  assert.equal((await blueprintForSource(await poscomp({ year: 2015 })))?.id, "poscomp-computacao-2015-2019");
  // POSCOMP 2010–2014 (migration 040): diagramação da SBC, bloco 2 impresso como "de Computação".
  const sbc = (await blueprintForSource(await poscomp({ year: 2013 })))!;
  assert.deepEqual([sbc.id, sbc.questionCount, sbc.optionCount, sbc.blocks.map((b) => b.label)],
    ["poscomp-computacao-2010-2014", 70, 5, ["Matemática", "Fundamentos de Computação", "Tecnologia da Computação"]]);
  assert.equal((await blueprintForSource(await poscomp({ year: 2010 })))?.id, "poscomp-computacao-2010-2014");
  assert.equal((await blueprintForSource(await poscomp({ year: 2014 })))?.id, "poscomp-computacao-2010-2014");
  // POSCOMP 2009 (migration 041): faixa de um ano, bloco 2 impresso como "da Computação".
  assert.deepEqual((await blueprintForSource(await poscomp({ year: 2009 })))?.blocks.map((b) => [b.label, b.first, b.last]),
    [["Matemática", 1, 20], ["Fundamentos da Computação", 21, 50], ["Tecnologia da Computação", 51, 70]]);
  // Antes de 2009 ainda não há formato: fica fora da prova completa e da publicação.
  assert.equal(await blueprintForSource(await poscomp({ year: 2008 })), null);

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    // Uma linha da modalidade tem precedência sobre a geral; faixas da mesma modalidade não se sobrepõem.
    await client.query(`INSERT INTO exam_blueprint VALUES('test-only-licenciatura','ENADE','computacao','LICENCIATURA',2021,2021,180,NULL,5)`);
    assert.equal((await blueprintForSource(enade, client))?.minutes, 180);
    await client.query("SAVEPOINT overlap");
    await assert.rejects(client.query(`INSERT INTO exam_blueprint VALUES('test-only-overlap','ENADE','computacao',NULL,2025,2027,240,NULL,5)`), { code: "23514" });
    await client.query("ROLLBACK TO SAVEPOINT overlap");
    await assert.rejects(client.query(`INSERT INTO exam_blueprint_block VALUES('poscomp-computacao-2022-2025',4,'Extra',60,72)`), { code: "23514" });
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
});

test("the POSCOMP blueprints match the formats confirmed in the POS-INV1 inventory", async () => {
  // O inventário conferiu editais e cadernos; o banco não pode divergir dele.
  // A faixa 2015–2019 (migration 039) está no inventário como formato histórico, com uma nota.
  const catalog = JSON.parse(readFileSync("data/poscomp-sources.json", "utf8"));
  const inventory = catalog.blueprintCorrectionsForMigration037;
  const historical = catalog.historicalExtractionBlueprints.map(({ note: _note, ...blueprint }: { note: string }) => blueprint);
  const rows = (await db.query(
    `SELECT b.id,b.year_from AS "yearFrom",b.year_to AS "yearTo",b.minutes,b.question_count AS "questionCount",
       b.option_count AS "optionCount",
       json_agg(json_build_object('position',k.position,'label',k.label,'first',k.first_number,'last',k.last_number)
         ORDER BY k.position) AS blocks
     FROM exam_blueprint b JOIN exam_blueprint_block k ON k.blueprint_id=b.id
     WHERE b.exam_family_id='POSCOMP' GROUP BY b.id ORDER BY b.year_from`,
  )).rows;
  assert.deepEqual(rows, [...historical, ...inventory.confirmedBlueprints]);
  assert.equal(rows.some((row) => row.id === inventory.replaceBlueprintId), false);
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
  const cc = (modality: string) => ({ year: 2021, modality, area: "Ciência da Computação" });
  assert.equal(officialQuestionTitle(EXAM_FAMILIES.ENADE, cc("BACHARELADO"), 9), "ENADE 2021 · Questão 9");
  assert.equal(officialQuestionTitle(EXAM_FAMILIES.ENADE, cc("LICENCIATURA"), 9), "ENADE 2021 · Licenciatura · Questão 9");
  assert.equal(officialQuestionTitle(EXAM_FAMILIES.ENADE, { year: 2021, modality: "CST", area: "Redes de Computadores" }, 9),
    "ENADE 2021 · Redes de Computadores · Questão 9");
  assert.equal(officialQuestionTitle(EXAM_FAMILIES.POSCOMP, { year: 2024, modality: "POS_GRADUACAO", area: "Computação" }, 51),
    "POSCOMP 2024 · Questão 51");
  assert.equal(officialQuestionTitle(EXAM_FAMILIES.PND, { year: 2025, modality: "LICENCIATURA", area: "Computação" }, 3),
    "PND 2025 · Questão 3");
});
