import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import { Pool } from "pg";
import { test, expect } from "@playwright/test";
import { insertExam, insertOfficial } from "../fixtures/official-questions";

// E2E real das trilhas /enade/computacao e /poscomp (revisão #77, achado 3):
// sem simulação de API. Insere apenas provas e questões TEST ONLY no PostgreSQL
// e remove tudo (incluindo sessões criadas no teste) ao final.
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const batch = `TEST ONLY tracks-real ${randomUUID()}`;
const sourceIds: string[] = [];
const examIds: string[] = [];
const sessionOwners = new Set<string>();

test.beforeAll(async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // ENADE 2098 (BACHARELADO): 10 objetivas válidas (com blueprint de 240 min -> fullExam=true).
    const enade = await insertExam(client, "ENADE", 2098, "computacao", "BACHARELADO");
    sourceIds.push(enade.id, enade.key);
    examIds.push(enade.id);
    for (let n = 1; n <= 10; n++) {
      await insertOfficial(client, enade, n, n <= 3 ? "Formação Geral" : "Redes", `${batch} ENADE Q${n}`);
    }

    // POSCOMP 2098 (POS_GRADUACAO): 10 objetivas válidas (blueprint 2026-2100 -> fullExam=true, 240 min).
    const poscompFull = await insertExam(client, "POSCOMP", 2098, "computacao", "POS_GRADUACAO");
    sourceIds.push(poscompFull.id, poscompFull.key);
    examIds.push(poscompFull.id);
    for (let n = 1; n <= 10; n++) {
      const topic = n <= 4 ? "Matemática" : n <= 7 ? "Algoritmos" : "Redes";
      await insertOfficial(client, poscompFull, n, topic, `${batch} POSCOMP 2098 Q${n}`);
    }

    // POSCOMP 2019 (POS_GRADUACAO): 1 objetiva, sem blueprint cadastrado -> minutes=null, fullExam=false.
    const poscompNoFormat = await insertExam(client, "POSCOMP", 2019, "computacao", "POS_GRADUACAO");
    sourceIds.push(poscompNoFormat.id, poscompNoFormat.key);
    examIds.push(poscompNoFormat.id);
    await insertOfficial(client, poscompNoFormat, 1, "Redes", `${batch} POSCOMP 2019 Q1`);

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

test("real API serves /enade/computacao dossier and opens the exact clicked edition modal", async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/enade/computacao");

  await expect(page.getByRole("heading", { name: "ENADE Computação", level: 1 })).toBeVisible();
  const row2098 = page.locator(".td-ledger-row").filter({ hasText: "2098" });
  await expect(row2098).toContainText("10 objetivas · 4 h");
  await expect(page.getByRole("heading", { name: /Base comum da família \(ENADE\)/ })).toBeVisible();

  await row2098.getByRole("button", { name: "Fazer prova" }).click();
  await expect(page).toHaveURL(/\/provas$/);
  const dialog = page.getByRole("dialog", { name: "Começar a prova de 2098?" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Prova completa · ENADE · Bacharelado");
  await expect(dialog).toContainText("4 h");
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialog).toBeHidden();
});

test("real API serves /poscomp dossier, hides missing duration, opens clicked edition, and filters catalog", async ({ page }) => {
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

  await expect(page.getByRole("heading", { name: "POSCOMP", level: 1 })).toBeVisible();
  await expect(page.getByText("Tecnologia de Computação").first()).toBeVisible();

  // Edição 2019 sem blueprint não deve inventar duração "4 h".
  const row2019 = page.locator(".td-ledger-row").filter({ hasText: "2019" });
  await expect(row2019).toContainText("1 objetiva");
  await expect(row2019).not.toContainText("4 h");
  await expect(row2019.getByRole("button", { name: "Fazer prova" })).toHaveCount(0);

  // Edição 2098 com 10 objetivas abre o modal exato dela.
  const row2098 = page.locator(".td-ledger-row").filter({ hasText: "2098" });
  await expect(row2098).toContainText("10 objetivas · 4 h");
  await row2098.getByRole("button", { name: "Fazer prova" }).click();
  await expect(page).toHaveURL(/\/provas$/);
  const dialog = page.getByRole("dialog", { name: "Começar a prova de 2098?" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Prova completa · POSCOMP · Pós-graduação");
  await dialog.getByRole("button", { name: "Cancelar" }).click();

  // Voltar ao dossiê e clicar em uma área abre o banco filtrado pela trilha real.
  await page.goto("/poscomp");
  await page.locator(".td-area-row").filter({ hasText: "Matemática" }).click();
  await expect(page).toHaveURL(/\/questoes\?area=Matem/);
  await expect(page.getByRole("heading", { name: "Banco de questões", exact: true })).toBeVisible();
  await expect(page.locator("app-root")).toHaveAttribute("data-exam", "poscomp");
});
