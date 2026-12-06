import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import { Pool } from "pg";
import { test, expect } from "@playwright/test";
import { insertExam, insertOfficial } from "../fixtures/official-questions";

// E2E real das trilhas /enade/computacao e /poscomp (revisão #77, achado 3):
// sem simulação de API. Insere apenas provas e questões TEST ONLY no PostgreSQL
// e remove tudo (incluindo sessões criadas no teste) ao final.
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const TEST_YEAR = 2098;
const batch = `TEST ONLY tracks-real ${randomUUID()}`;
const sourceIds: string[] = [];
const examIds: string[] = [];
const sessionOwners = new Set<string>();

async function removeTestYear(client: { query: Pool["query"] }) {
  const existingExams = (
    await client.query<{ id: string }>(
      "SELECT id FROM source_document WHERE year=$1 AND title='TEST ONLY prova' AND area='TEST ONLY Computação'",
      [TEST_YEAR],
    )
  ).rows.map((r) => r.id);
  if (!existingExams.length) return;
  await client.query("DELETE FROM practice_attempt WHERE exam_source_id=ANY($1::uuid[])", [existingExams]);
  await client.query("DELETE FROM editorial_question WHERE official_exam_id=ANY($1::uuid[])", [existingExams]);
  await client.query("DELETE FROM source_document WHERE id=ANY($1::uuid[])", [existingExams]);
}

test.beforeAll(async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await removeTestYear(client);
    // ENADE 2098 (BACHARELADO): 10 objetivas válidas (com blueprint de 240 min -> fullExam=true).
    const enade = await insertExam(client, "ENADE", TEST_YEAR, "computacao", "BACHARELADO");
    sourceIds.push(enade.id, enade.key);
    examIds.push(enade.id);
    for (let n = 1; n <= 10; n++) {
      await insertOfficial(client, enade, n, n <= 3 ? "Formação Geral" : "Redes", `${batch} ENADE Q${n}`);
    }

    // POSCOMP 2098 (POS_GRADUACAO): 10 objetivas válidas (blueprint 2026-2100 -> fullExam=true, 240 min).
    const poscompFull = await insertExam(client, "POSCOMP", TEST_YEAR, "computacao", "POS_GRADUACAO");
    sourceIds.push(poscompFull.id, poscompFull.key);
    examIds.push(poscompFull.id);
    for (let n = 1; n <= 10; n++) {
      const topic = n <= 4 ? "Matemática" : n <= 7 ? "Algoritmos" : "Redes";
      await insertOfficial(client, poscompFull, n, topic, `${batch} POSCOMP 2098 Q${n}`);
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

test.afterEach(async ({ context }) => {
  const cookie = (await context.cookies()).find((row) => row.name === "enade_session");
  if (!cookie) return;
  const hash = createHash("sha256").update(cookie.value).digest("hex");
  const row = (await pool.query("SELECT identity_id FROM browser_session WHERE token_hash=$1", [hash])).rows[0];
  if (row) sessionOwners.add(row.identity_id);
});

test.afterAll(async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const ownersFromAttempts = (
      await client.query("SELECT DISTINCT owner_id FROM practice_attempt WHERE exam_source_id=ANY($1::uuid[])", [examIds])
    ).rows.map((r) => r.owner_id);
    const allOwners = [...new Set([...sessionOwners, ...ownersFromAttempts])];
    await client.query("DELETE FROM practice_attempt WHERE exam_source_id=ANY($1::uuid[])", [examIds]);
    await client.query("DELETE FROM editorial_question WHERE official_exam_id=ANY($1::uuid[])", [examIds]);
    await client.query("DELETE FROM source_document WHERE id=ANY($1::uuid[])", [sourceIds]);
    if (allOwners.length) {
      await client.query("DELETE FROM browser_session WHERE identity_id=ANY($1::uuid[])", [allOwners]);
      await client.query(
        "DELETE FROM study_identity WHERE id=ANY($1::uuid[]) AND NOT EXISTS(SELECT 1 FROM account a WHERE a.identity_id=study_identity.id)",
        [allOwners],
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
});

// O modal da prova completa sai da página da edição, que lê o catálogo público
// com cache de 60 s: as edições semeadas aqui podem não estar nele. Esse fluxo
// fica em tests/production/tracks-ssr.spec.ts, com uma API que sobe após o seed.

test("real API serves the /enade/computacao course page with the family base first", async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/enade/computacao");

  await expect(page.getByRole("heading", { name: "Estude pelas provas que já caíram.", level: 1 })).toBeVisible();
  await expect(page.locator(".in-kicker")).toHaveText(/^ENADE Computação/);
  const exam = page.getByRole("region", { name: "Como é a prova." });
  // Formação Geral é da família (ENADE) e abre a lista; Redes é do curso.
  await expect(exam.locator(".cx-areas button").first()).toHaveText(/^Formação Geral/);
  await exam.getByRole("button", { name: /^Redes / }).click();
  await expect(page).toHaveURL(/\/questoes\?area=Redes/);
  await expect(page.getByRole("heading", { name: "Banco de questões", exact: true })).toBeVisible();
});

test("real API serves the /poscomp course page and an area opens the filtered bank", async ({ page }) => {
  test.setTimeout(60_000);
  const tracksResponse = await page.request.get("/api/tracks");
  expect(tracksResponse.ok()).toBe(true);
  const tracksPayload = (await tracksResponse.json()) as { tracks: { id: string }[] };
  test.skip(
    !tracksPayload.tracks.some((t) => t.id === "poscomp"),
    "POSCOMP desabilitado em EXAM_FAMILIES nesta instância local; coberto com servidor dedicado em tests/production/tracks-ssr.spec.ts.",
  );

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/poscomp");

  await expect(page.getByRole("heading", { name: "Estude pelas provas que já caíram.", level: 1 })).toBeVisible();
  await expect(page.locator(".in-kicker")).toHaveText(/^POSCOMP/);
  const exam = page.getByRole("region", { name: "Como é a prova." });
  await expect(exam.getByText("Tecnologia de Computação").first()).toBeVisible();

  // Uma área abre o banco filtrado pela trilha real.
  await exam.getByRole("button", { name: /^Matemática / }).click();
  await expect(page).toHaveURL(/\/questoes\?area=Matem/);
  await expect(page.getByRole("heading", { name: "Banco de questões", exact: true })).toBeVisible();
  await expect(page.locator("app-root")).toHaveAttribute("data-exam", "poscomp");
});
