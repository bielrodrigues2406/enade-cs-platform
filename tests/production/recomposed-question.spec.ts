import "dotenv/config";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { test, expect, type Browser, type Page } from "@playwright/test";
import { insertExam, insertOfficial, removeTestExams } from "../fixtures/official-questions";
import { startApiServer, type ApiServer } from "./api-server";

// Questão impressa recomposta na largura do celular (ADR-022), sobre o build
// otimizado e a CSP real. O recorte é uma página sintética TEST ONLY desenhada
// pelo próprio navegador; nada aqui reproduz conteúdo oficial.
const PORT = 4316;
const ORIGIN = `http://localhost:${PORT}`;
const YEAR = 2097;
const QUESTION = `/enade/computacao/${YEAR}-bacharelado/q1`;
const CROP = { url: "/api/question-images/" + "c".repeat(64) + ".webp", width: 1200, height: 960, page: 1 };
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
let api: ApiServer;
let printed: Buffer;

test.beforeAll(async ({ browser }) => {
  await inTransaction(async client => {
    await removeTestExams(client, "ENADE", YEAR);
    const exam = await insertExam(client, "ENADE", YEAR, "computacao", "BACHARELADO");
    await insertOfficial(client, exam, 1, "Redes de computadores", `TEST ONLY recomposed ${randomUUID()}: enunciado sintético.`);
  });
  printed = await printPage(browser);
  api = await startApiServer(PORT, { EXAM_FAMILIES: "ENADE" });
});

test.afterAll(async () => {
  await api?.stop();
  await inTransaction(client => removeTestExams(client, "ENADE", YEAR));
  await pool.end();
});

test.beforeEach(async ({ page }) => {
  for (const pattern of ["**/editions/*/questions/*", "**/api/questions/*"]) {
    await page.route(pattern, async route => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...await response.json(), presentation: "IMAGE", images: [CROP] } });
    });
  }
  await page.route("**" + CROP.url, route => route.fulfill({ body: printed, contentType: "image/png" }));
});

async function inTransaction(work: (client: Awaited<ReturnType<Pool["connect"]>>) => Promise<unknown>) {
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

/** Dois parágrafos, uma figura e cinco alternativas, na largura e no corpo de um caderno a 200 dpi. */
async function printPage(browser: Browser): Promise<Buffer> {
  const sheet = await browser.newPage({ viewport: { width: CROP.width, height: CROP.height } });
  const filler = "Trecho sintético de teste para medir linhas impressas em um caderno de prova. ".repeat(4);
  const options = ["A", "B", "C", "D", "E"].map(letter => `<p>${letter}) Alternativa sintética ${letter}.</p>`).join("");
  await sheet.setContent(`<body style="margin:20px;font:30px/1.4 sans-serif;color:#000">
    <p>${filler}</p><div style="margin:30px 200px;height:160px;border:4px solid"></div><p>${filler}</p>${options}`);
  const png = await sheet.screenshot();
  await sheet.close();
  return png;
}

async function open(page: Page, width: number) {
  await page.setViewportSize({ width, height: 844 });
  await page.goto(ORIGIN + QUESTION);
  await expect(page.getByRole("heading", { name: "Questão 1", exact: true })).toBeVisible();
}

const sheet = (page: Page) => page.locator(".question-images .sheet");
const original = (page: Page) => page.locator(".question-images img");
const wordHeight = (page: Page) => sheet(page).locator(".word").first().evaluate(word => word.getBoundingClientRect().height);

test("no celular as palavras impressas são recompostas na largura da tela", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (/Content Security Policy/.test(message.text())) errors.push(message.text()); });
  for (const width of [390, 320]) {
    await open(page, width);
    await expect(sheet(page)).toBeVisible();
    await expect(original(page)).toBeHidden();
    // Uma única imagem com o mesmo nome acessível do original, qualquer que seja o número de palavras.
    await expect(page.getByRole("img", { name: /^Questão 1 da prova/ })).toHaveCount(1);
    // Dois enunciados e cinco alternativas; a figura continua inteira entre os parágrafos.
    await expect(sheet(page).locator(".paragraph")).toHaveCount(7);
    await expect(sheet(page).locator(".figure")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const outside = await sheet(page).evaluate(element => {
      const { right } = element.getBoundingClientRect();
      return [...element.querySelectorAll(".word, .figure")].filter(piece => piece.getBoundingClientRect().right > right + 1).length;
    });
    expect(outside).toBe(0);
  }
  expect(errors).toEqual([]);
});

test("as palavras seguem a grade de pixels: o navegador não aperta espaços nem sobe letras", async ({ page }) => {
  await open(page, 390);
  const words = sheet(page).locator(".word");
  await expect(words.first()).toBeVisible();
  const loose = await words.evaluateAll(all => all.filter(word => {
    const { width, height, marginRight, verticalAlign, backgroundPosition } = getComputedStyle(word);
    return [width, height, marginRight, verticalAlign, ...backgroundPosition.split(" ")].some(size => !Number.isInteger(parseFloat(size)));
  }).length);
  expect(loose).toBe(0);
});

test("a questão já aparece recomposta, sem deslocar as alternativas", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __shift: number };
    w.__shift = 0;
    new PerformanceObserver(list => {
      for (const entry of list.getEntries() as (PerformanceEntry & { value: number })[]) w.__shift += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  await open(page, 390);
  await expect(sheet(page)).toBeVisible();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect(await page.evaluate(() => (window as unknown as { __shift: number }).__shift)).toBeLessThan(0.1);
});

test("em tela larga a questão fica como foi impressa", async ({ page }) => {
  await open(page, 1440);
  await expect(original(page)).toBeVisible();
  await expect(sheet(page)).toHaveCount(0);
  // Girar ou reduzir a janela recompõe sem recarregar a página, e voltar restaura o original.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(sheet(page)).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 844 });
  await expect(original(page)).toBeVisible();
});

test("a letra recomposta segue o tamanho do texto e a preferência pode desligar o ajuste", async ({ page }) => {
  await open(page, 390);
  await expect(sheet(page)).toBeVisible();
  const usual = await wordHeight(page);
  await page.evaluate(() => localStorage.setItem("caderno.leitura.v1", JSON.stringify({ size: 125 })));
  await page.reload();
  await expect(sheet(page)).toBeVisible();
  expect(await wordHeight(page) / usual).toBeCloseTo(1.25, 1);
  await page.keyboard.press("Alt+0");
  await page.getByLabel("Ajustar questões à tela").uncheck();
  await page.getByRole("button", { name: "Concluir" }).click();
  await expect(original(page)).toBeVisible();
  await expect(sheet(page)).toHaveCount(0);
});

test("tocar na figura amplia o original naquele ponto e o foco volta a ela", async ({ page }) => {
  await open(page, 390);
  const figure = sheet(page).locator(".figure");
  await figure.click();
  const dialog = page.getByRole("dialog", { name: "Questão ampliada" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: /ampliação de 150%/ })).toBeVisible();
  expect(await dialog.locator(".zoom-body").evaluate(body => body.scrollLeft)).toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(figure).toBeFocused();
});

test("um recorte que não carrega mantém o aviso e as alternativas", async ({ page }) => {
  await page.route("**" + CROP.url, route => route.fulfill({ status: 404 }));
  await open(page, 390);
  await expect(page.getByRole("alert").filter({ hasText: "O recorte da página 1 não carregou" })).toBeVisible();
  await expect(sheet(page)).toHaveCount(0);
  await expect(page.getByRole("radio")).toHaveCount(2);
});
