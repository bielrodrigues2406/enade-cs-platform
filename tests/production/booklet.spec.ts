import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Pool } from "pg";
import { test, expect, type Page } from "@playwright/test";
import { insertExam, insertOfficial, inTransaction, removeTestExams } from "../fixtures/official-questions";
import { startApiServer, type ApiServer } from "./api-server";

// O caderno aberto (ADR-025) no build otimizado, com a CSP real e PostgreSQL:
// abrir, folhear, resolver e voltar à mesma página com a marca na letra. O
// caderno é sintético, TEST ONLY: seis páginas desenhadas pelo navegador.
const PORT = 4321;
const ORIGIN = `http://localhost:${PORT}`;
const YEAR = 2086;
const EDITION = `/enade/computacao/${YEAR}-bacharelado`;
const EXAM_SHA256 = createHash("sha256").update(`TEST ONLY booklet ${randomUUID()}`).digest("hex");
const PAGES = 6;
const SIZE = { width: 540, height: 742 };

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const folder = mkdtempSync(path.join(tmpdir(), "booklet-pages-"));
let api: ApiServer;

const place = (page: number, top: number, height: number) => ({ page, box: [0.05, top, 0.9, height] });
const letters = (page: number, top: number) => ({
  A: { page, box: [0.06, top, 0.02, 0.014] }, B: { page, box: [0.06, top + 0.05, 0.02, 0.014] },
});
/** A 3 não foi publicada: aparece impressa, mas não leva a lugar nenhum. */
const QUESTIONS = [
  { number: 1, areas: [place(2, 0.1, 0.6)], letters: letters(2, 0.5) },
  { number: 2, areas: [place(4, 0.1, 0.8), place(5, 0.1, 0.3)], letters: letters(5, 0.3) },
  { number: 3, areas: [place(3, 0.1, 0.6)], letters: letters(3, 0.5) },
];

test.beforeAll(async ({ browser }) => {
  await inTransaction(pool, async client => {
    await removeTestExams(client, "ENADE", YEAR);
    const exam = await insertExam(client, "ENADE", YEAR, "computacao", "BACHARELADO", EXAM_SHA256);
    for (const number of [1, 2])
      await insertOfficial(client, exam, number, "Redes de computadores", `TEST ONLY booklet ${number} ${randomUUID()}: enunciado sintético.`);
  });
  const sheet = await browser.newPage({ viewport: SIZE });
  const pages = [];
  mkdirSync(path.join(folder, "test-only"));
  for (let page = 1; page <= PAGES; page++) {
    await sheet.setContent(`<body style="margin:60px;font:28px sans-serif">TEST ONLY página ${page}`);
    const bytes = await sheet.screenshot();
    const file = `0${page}.webp`;
    writeFileSync(path.join(folder, "test-only", file), bytes);
    pages.push({ file, sha256: createHash("sha256").update(bytes).digest("hex") });
  }
  await sheet.close();
  writeFileSync(path.join(folder, "test-only", "manifest.json"), JSON.stringify({ examSha256: EXAM_SHA256, ...SIZE, pages, questions: QUESTIONS }));
  api = await startApiServer(PORT, { EXAM_FAMILIES: "ENADE", EXAM_PAGES_DIR: folder });
});

test.afterAll(async () => {
  await api?.stop();
  await inTransaction(pool, client => removeTestExams(client, "ENADE", YEAR));
  await pool.end();
  rmSync(folder, { recursive: true, force: true });
});

const desk = (page: Page) => page.getByRole("dialog", { name: /ENADE Computação/ });
const label = (page: Page) => desk(page).getByRole("status");

/** Puxa a folha da esquerda para a direita, até passar do meio do caderno. */
async function pullBack(page: Page) {
  const book = (await page.locator(".book").boundingBox())!;
  const y = book.y + book.height * 0.2;
  await page.mouse.move(book.x + book.width * 0.1, y);
  await page.mouse.down();
  await page.mouse.move(book.x + book.width * 0.8, y, { steps: 6 });
  await expect(page.locator("app-booklet-leaf")).toHaveCount(1);
  await page.mouse.up();
}

/** A prova TEST ONLY não tem capa oficial. O botão que abre o caderno depende dela. */
async function openEdition(page: Page, width: number) {
  await page.route("**/api/collection/edition?*", async route => {
    const response = await route.fetch();
    const edition = await response.json();
    const { pages: [first] } = await (await page.request.get(ORIGIN + edition.booklet)).json();
    await route.fulfill({ response, json: { ...edition, cover: { titlePage: true, images: [{ url: first, ...SIZE }] } } });
  });
  await page.setViewportSize({ width, height: 844 });
  await page.goto(ORIGIN + EDITION);
}

for (const { width, first, second, back } of [
  { width: 390, first: "Página 2 de 6", second: "Página 4 de 6", back: "Página 4 de 6" },
  { width: 1440, first: "Páginas 2 e 3 de 6", second: "Páginas 4 e 5 de 6", back: "Páginas 4 e 5 de 6" },
]) {
  test(`em ${width}px, o caderno abre, folheia, leva à questão e volta na mesma página com a marca`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await openEdition(page, width);
    await page.getByRole("button", { name: "Abrir o caderno" }).click();
    await expect(label(page)).toHaveText(first);
    await expect(desk(page).getByRole("link", { name: /Questão 01|Resolver a 01/ }).first()).toBeVisible();
    await expect(desk(page).getByRole("link", { name: /03/ })).toHaveCount(0);
    await expect(desk(page).getByText("Resolver a 01").and(page.locator(":visible")), "um só convite por questão").toHaveCount(1);

    await expect(page.locator("app-booklet-leaf")).toHaveCount(0);
    await pullBack(page);
    await expect(label(page)).toHaveText("Capa");
    await desk(page).getByRole("button", { name: "Ir para a questão 2" }).click();
    await expect(label(page)).toHaveText(second);
    await expect(page.locator("app-booklet-leaf")).toHaveCount(0);
    await desk(page).getByRole("link", { name: width < 800 ? "Resolver a 02" : "Questão 02, Redes de computadores" }).first().click();
    await expect(page).toHaveURL(`${ORIGIN}${EDITION}/q2`);
    await page.getByRole("radio").nth(1).check();
    await page.getByRole("button", { name: "Confirmar resposta" }).last().click();
    await expect(page.getByRole("heading", { name: /Você (acertou|errou)/ })).toBeVisible();

    // A volta não depende da página da prova: ela só chega depois.
    let release = () => {};
    const held = new Promise<void>(resolve => { release = resolve; });
    await page.route("**/api/tracks/*/editions/*", async route => { await held; await route.continue(); });
    await page.goBack();
    await expect(label(page)).toHaveText(back);
    release();
    if (width < 800) await page.keyboard.press("ArrowRight");
    await expect(desk(page).locator("app-booklet-page app-pen-mark")).not.toHaveCount(0);
    await expect(page.locator("app-booklet-leaf")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    await page.keyboard.press("Escape");
    await expect(desk(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Abrir o caderno" })).toBeFocused();
    // De novo, agora com a capa grande já baixada.
    await page.getByRole("button", { name: "Abrir o caderno" }).click();
    await expect(label(page)).toHaveText(back);
    expect(errors).toEqual([]);
  });
}

test("setas, extremos, toque na margem e arrasto viram a folha; arrastar sobre a questão não a abre", async ({ page }) => {
  await openEdition(page, 1440);
  await page.getByRole("button", { name: "Abrir o caderno" }).click();
  await expect(label(page)).toHaveText("Páginas 2 e 3 de 6");
  await page.keyboard.press("Home");
  await expect(label(page)).toHaveText("Capa");
  await expect(desk(page).getByRole("button", { name: "Página anterior" })).toBeDisabled();
  await page.keyboard.press("End");
  await expect(label(page)).toHaveText("Contracapa");
  await page.keyboard.press("ArrowLeft");
  await expect(label(page)).toHaveText("Páginas 4 e 5 de 6");
  await expect(page.locator("app-booklet-leaf")).toHaveCount(0);

  await pullBack(page);
  await expect(label(page)).toHaveText("Páginas 2 e 3 de 6");
  await expect(page).toHaveURL(ORIGIN + EDITION);
  await expect(page.locator("app-booklet-leaf")).toHaveCount(0);

  const book = (await page.locator(".book").boundingBox())!;
  await page.mouse.click(book.x + book.width - 20, book.y + book.height * 0.9);
  await expect(label(page)).toHaveText("Páginas 4 e 5 de 6");
});

test("com movimento reduzido a página troca sem folha virando", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openEdition(page, 390);
  await page.getByRole("button", { name: "Abrir o caderno" }).click();
  await expect(label(page)).toHaveText("Capa");
  await desk(page).getByRole("button", { name: "Próxima página" }).click();
  expect(await page.locator("app-booklet-leaf").count()).toBe(0);
  await expect(label(page)).toHaveText("Página 2 de 6");
});

test("sem o caderno na API, a pessoa continua na página da prova", async ({ page }) => {
  await openEdition(page, 390);
  await page.route("**/api/exam-booklets/*", route => route.fulfill({ status: 503, json: {} }));
  await page.getByRole("button", { name: "Abrir o caderno" }).click();
  await expect(page.getByRole("alert")).toHaveText("Não foi possível abrir o caderno. Tente de novo.");
  await expect(page.getByRole("link", { name: /Começar na/ })).toBeVisible();
});

test("a API só entrega páginas de prova pública e as marcas de quem respondeu", async ({ page }) => {
  await page.goto(ORIGIN + EDITION);
  await expect(page.getByRole("link", { name: /Começar na/ })).toBeVisible();
  const get = (address: string) => page.request.get(ORIGIN + address);
  const booklet = await (await get(`/api/exam-booklets/${EXAM_SHA256}`)).json();
  expect(booklet.questions.map((question: { number: number }) => question.number)).toEqual([1, 2]);
  const image = await get(booklet.pages[0]);
  expect(image.headers()["content-type"]).toBe("image/webp");
  for (const missing of [`/api/exam-booklets/${"0".repeat(64)}`, `/api/exam-pages/${"0".repeat(64)}.webp`, "/api/exam-pages/..%2Fmanifest.json",
    "/api/me/exams/marks?path=/enade/computacao/1900"]) expect((await get(missing)).status(), missing).toBe(404);

  const marks = `/api/me/exams/marks?path=${encodeURIComponent(EDITION)}`;
  expect(await (await get(marks)).json()).toEqual({ marks: [] });
  const { questions } = await (await get(`/api/collection/edition?path=${encodeURIComponent(EDITION)}`)).json();
  const { options } = await (await get(`/api/questions/${questions[0].versionId}`)).json();
  const answer = await page.request.put(`${ORIGIN}/api/questions/${questions[0].versionId}/answer`, {
    headers: { Origin: ORIGIN }, data: { optionId: options[1].id, baseRevision: 0 },
  });
  expect(answer.ok()).toBe(true);
  const { rows: [{ position }] } = await pool.query<{ position: number }>(
    `SELECT count(*)::int AS position FROM question_option o JOIN question_version v ON v.id=o.question_id
     JOIN question_option correct ON correct.id=v.correct_option_id AND correct.question_id=v.id
     WHERE v.id=$1 AND o.position<=correct.position`, [questions[0].versionId]);
  expect(await (await get(marks)).json()).toEqual({ marks: [{ number: 1, letter: "B", answer: "ABCDE"[position - 1] }] });
});
