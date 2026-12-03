import "dotenv/config";
import { spawn, type ChildProcess } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import path from "node:path";
import { Pool } from "pg";
import { test, expect } from "@playwright/test";
import { insertExam, insertOfficial } from "../fixtures/official-questions";

// Verifica o dossiê de /enade/computacao e /poscomp sobre o build otimizado
// servido pelo webShell + seo.ts reais (CSP real, cabeçalho HTML do servidor,
// POSCOMP ligado exclusivamente neste processo de teste, dados TEST ONLY).
const PORT = 4311;
const TEST_YEAR = 2099;
const ORIGIN = `http://localhost:${PORT}`;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const batch = `TEST ONLY tracks-ssr ${randomUUID()}`;
const sourceIds: string[] = [];
const examIds: string[] = [];
const sessionOwners = new Set<string>();
let server: ChildProcess | null = null;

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

async function waitForHealth(url: string, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Servidor de teste não respondeu em ${url} dentro de ${timeoutMs} ms.`);
}

test.beforeAll(async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await removeTestYear(client);
    const enade = await insertExam(client, "ENADE", TEST_YEAR, "computacao", "BACHARELADO");
    sourceIds.push(enade.id, enade.key);
    examIds.push(enade.id);
    for (let n = 1; n <= 10; n++) {
      await insertOfficial(client, enade, n, n <= 3 ? "Formação Geral" : "Redes", `${batch} ENADE Q${n}`);
    }
    const poscomp = await insertExam(client, "POSCOMP", TEST_YEAR, "computacao", "POS_GRADUACAO");
    sourceIds.push(poscomp.id, poscomp.key);
    examIds.push(poscomp.id);
    for (let n = 1; n <= 10; n++) {
      await insertOfficial(client, poscomp, n, n <= 5 ? "Matemática" : "Algoritmos", `${batch} POSCOMP Q${n}`);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  // Sobe a API de produção depois do seed TEST ONLY para o cache de SEO incluir /poscomp
  // e manter EXAM_FAMILIES=ENADE,PND,POSCOMP restrito apenas a este teste.
  const npx = process.platform === "win32" ? "npx.cmd" : "npx";
  server = spawn(npx, ["tsx", "--tsconfig", "apps/api/tsconfig.json", "apps/api/src/serve.ts"], {
    env: {
      ...process.env,
      NODE_ENV: "test",
      PORT: String(PORT),
      HOST: "127.0.0.1",
      APP_ORIGIN: ORIGIN,
      WEB_DIST: path.resolve("dist/web/browser"),
      EXAM_FAMILIES: "ENADE,PND,POSCOMP",
    },
    stdio: "pipe",
  });
  await waitForHealth(`http://127.0.0.1:${PORT}/api/health`);
});

test.afterEach(async ({ context }) => {
  const cookie = (await context.cookies()).find((row) => row.name === "enade_session");
  if (!cookie) return;
  const hash = createHash("sha256").update(cookie.value).digest("hex");
  const row = (await pool.query("SELECT identity_id FROM browser_session WHERE token_hash=$1", [hash])).rows[0];
  if (row) sessionOwners.add(row.identity_id);
});

test.afterAll(async () => {
  if (server && !server.killed) {
    server.kill("SIGTERM");
    await new Promise((resolve) => server!.once("exit", resolve));
  }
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

test("server HTML, CSP, responsive layout and CLS stay healthy on /enade/computacao and /poscomp", async ({ page }) => {
  test.setTimeout(60_000);
  const cspErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /Content Security Policy/.test(message.text())) {
      cspErrors.push(message.text());
    }
  });

  await page.addInitScript(() => {
    const w = window as unknown as { __cls?: number; __lcp?: number };
    w.__cls = 0;
    w.__lcp = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as Array<PerformanceEntry & { hadRecentInput?: boolean; value?: number }>) {
        if (!entry.hadRecentInput && typeof entry.value === "number") w.__cls = (w.__cls ?? 0) + entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((list) => {
      const last = list.getEntries().at(-1);
      if (last) w.__lcp = last.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
  });

  for (const [trackPath, expectedTitle, expectedHeading] of [
    ["/enade/computacao", "ENADE Computação: questões oficiais com gabarito · CadernoCC", "ENADE Computação"],
    ["/poscomp", "POSCOMP: questões oficiais com gabarito · CadernoCC", "POSCOMP"],
  ] as const) {
    // 1. HTML entregue diretamente pelo servidor (webShell + seo.ts) sem JS.
    const raw = await fetch(`${ORIGIN}${trackPath}`);
    expect(raw.status).toBe(200);
    const html = await raw.text();
    expect(html).toContain(`<title>${expectedTitle}</title>`);
    expect(html).toContain(`<link rel="canonical" href="${ORIGIN}${trackPath}" />`);

    // 2. Renderização real no Chromium sob CSP real, teclado e 4 larguras.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${ORIGIN}${trackPath}`, { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: expectedHeading, level: 1 })).toBeVisible();
    await page.waitForTimeout(300);

    const vitals = await page.evaluate(() => {
      const w = window as unknown as { __cls?: number; __lcp?: number };
      return { cls: w.__cls ?? 0, lcp: w.__lcp ?? 0 };
    });
    expect(vitals.cls, `CLS on ${trackPath}`).toBeLessThan(0.1);
    expect(vitals.lcp, `LCP on ${trackPath}`).toBeGreaterThan(0);

    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 840 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      expect(overflow, `horizontal overflow on ${trackPath} at ${width}px`).toBe(false);
    }
  }

  // 3. Clique em "Fazer prova" na edição 2099 do POSCOMP abre o modal dela sobre a API real.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${ORIGIN}/poscomp`);
  await page.locator(".td-ledger-row").filter({ hasText: "2099" }).getByRole("button", { name: "Fazer prova" }).click();
  const dialog = page.getByRole("dialog", { name: "Começar a prova de 2099?" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Prova completa · POSCOMP · Pós-graduação");
  await dialog.getByRole("button", { name: "Cancelar" }).click();

  expect(cspErrors).toEqual([]);
});
