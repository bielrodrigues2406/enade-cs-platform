import "dotenv/config";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { Pool } from "pg";
import { insertExam, insertOfficial, removeTestExams } from "../fixtures/official-questions";
import { startApiServer, type ApiServer } from "./api-server";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const image = readFileSync("tests/fixtures/test-only-question.webp");
const hash = createHash("sha256").update(image).digest("hex");
const year = 2094;
const path = "/enade/computacao/" + year + "-bacharelado/q1";
let server: ApiServer;
let created = false;

test.beforeAll(async () => {
  await removeTestExams(pool, "ENADE", year);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const asset = await client.query(
      "INSERT INTO question_asset(sha256,media_type,byte_size,width,height) VALUES($1,'image/webp',$2,760,240) ON CONFLICT DO NOTHING",
      [hash, image.length],
    );
    created = asset.rowCount === 1;
    const exam = await insertExam(client, "ENADE", year, "computacao", "BACHARELADO");
    await insertOfficial(client, exam, 1, "TEST ONLY tópico longo em um celular estreito", "TEST ONLY texto da questão", { imageSha: hash });
    await insertOfficial(client, exam, 2, "TEST ONLY Redes", "TEST ONLY próxima questão");
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  server = await startApiServer(4335, { EXAM_FAMILIES: "ENADE" });
});

test.afterAll(async () => {
  await server?.stop();
  await removeTestExams(pool, "ENADE", year);
  if (created) await pool.query("DELETE FROM question_asset WHERE sha256=$1", [hash]);
  await pool.end();
});

test.use({ viewport: { width: 320, height: 720 } });
test.beforeEach(async ({ page }) => {
  await page.route("**/api/question-images/" + hash + ".webp", route => route.fulfill({ body: image, contentType: "image/webp" }));
});

test.describe("somente HTML", () => {
  test.use({ javaScriptEnabled: false });
  test("sem JavaScript a prévia abre no original e o texto só aparece a pedido", async ({ page }) => {
    await page.goto(server.origin + path);
    await expect(page.getByRole("heading", { name: "Questão 1", exact: true })).toBeVisible();
    const figure = page.locator(".pp-figure img");
    await expect(figure).toBeVisible();
    const topic = await page.locator(".pp-meta").boundingBox();
    expect((await figure.boundingBox())!.y).toBeGreaterThanOrEqual(topic!.y + topic!.height);
    const text = page.locator(".pp-transcription .pp-prompt");
    await expect(text).toBeHidden();
    await page.locator(".pp-transcription summary").press("Enter");
    await expect(text).toBeVisible();
    await expect(page.locator(".pp-key strong")).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
});

for (const text of [true, false]) {
  test("a troca para o leitor preserva o foco e a abertura de " + (text ? "texto" : "gabarito"), async ({ page }) => {
    let release!: () => void;
    const delay = new Promise<void>(resolve => release = resolve);
    await page.route("**/api/session", async route => {
      await delay;
      await route.continue();
    });
    try {
      await page.goto(server.origin + path, { waitUntil: "domcontentloaded" });
      await page.locator(text ? ".pp-transcription summary" : ".pp-key summary").press("Enter");
    } finally {
      release();
    }
    const trigger = text ? page.getByRole("button", { name: "Ler em texto" }) : page.locator(".pq-key summary");
    await expect(trigger).toBeFocused();
    await expect(text ? page.locator(".question-reading") : page.locator(".pq-key strong")).toBeInViewport();
    if (text) await expect(page.locator(".pq-key strong")).toBeHidden();
    await page.locator(".pq-pager a[rel=next]").click();
    await expect(page.getByRole("heading", { name: "Questão 2", exact: true })).toBeVisible();
    await expect(page.locator(".pq-key strong")).toBeHidden();
  });
}
