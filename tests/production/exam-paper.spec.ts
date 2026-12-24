import "dotenv/config";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { test, expect, type Browser, type Page } from "@playwright/test";
import { insertExam, insertOfficial, inTransaction, removeTestExams } from "../fixtures/official-questions";
import { startApiServer, type ApiServer } from "./api-server";

// Mesa de prova (ADR-024): marcar, riscar e corrigir sobre a folha oficial, no
// build otimizado e com a CSP real. A folha é sintética, TEST ONLY, desenhada
// pelo próprio navegador, que também mede onde cada palavra ficou: é o mapa.
const PORT = 4317;
const ORIGIN = `http://localhost:${PORT}`;
const YEAR = 2092;
const QUESTION = `/enade/computacao/${YEAR}-bacharelado/q1`;
const MAP = "/api/page-maps/" + "d".repeat(64) + ".json";
const CROP = { url: "/api/question-images/" + "d".repeat(64) + ".webp", width: 1200, height: 760, page: 1, map: MAP };
const NOTES = { credit: "Amostra TEST ONLY", byLetter: { B: "TEST ONLY: a B troca a causa pelo efeito." } };
type PageMap = { width: number; height: number; xHeight: number; blocks: { box: number[]; words?: number[][]; option?: string }[] };

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
let api: ApiServer, printed: Buffer, map: PageMap;

test.beforeAll(async ({ browser }) => {
  await inTransaction(pool, async client => {
    await removeTestExams(client, "ENADE", YEAR);
    const exam = await insertExam(client, "ENADE", YEAR, "computacao", "BACHARELADO");
    await insertOfficial(client, exam, 1, "Redes de computadores", `TEST ONLY paper ${randomUUID()}: enunciado sintético.`);
  });
  ({ printed, map } = await printPage(browser));
  api = await startApiServer(PORT, { EXAM_FAMILIES: "ENADE" });
});

test.afterAll(async () => {
  await api?.stop();
  await inTransaction(pool, client => removeTestExams(client, "ENADE", YEAR));
  await pool.end();
});

/** Enunciado, figura e as alternativas A e B, na largura e no corpo de um caderno a 200 dpi. */
async function printPage(browser: Browser) {
  const sheet = await browser.newPage({ viewport: { width: CROP.width, height: CROP.height } });
  const filler = "Trecho sintético de teste para medir linhas impressas em um caderno de prova. ".repeat(4);
  const option = (letter: string) => `<p data-option="${letter}" style="margin:24px 0">${letter} Resposta sintética da letra ${letter}.</p>`;
  await sheet.setContent(`<body style="margin:20px;font:30px/1.4 sans-serif;color:#000">
    <p>${filler}</p><div style="margin:30px 200px;height:160px;border:4px solid"></div>${option("A")}${option("B")}`);
  const blocks = await sheet.evaluate(() => [...document.body.children].map(element => {
    const round = ({ left, top, right, bottom }: DOMRect) => [left, top, right, bottom].map(Math.round);
    const box = round(element.getBoundingClientRect());
    const text = element.firstChild;
    if (!(text instanceof Text)) return { kind: "figure", box };
    const words = [...text.data.matchAll(/\S+/g)].map(({ 0: word, index }) => {
      const range = document.createRange();
      range.setStart(text, index); range.setEnd(text, index + word.length);
      const place = round(range.getBoundingClientRect());
      return [...place, place[3] - 8, 9];
    });
    return { kind: "text", box, indent: 0, hanging: 0, words, option: (element as HTMLElement).dataset.option };
  }));
  const png = await sheet.screenshot();
  await sheet.close();
  return { printed: png, map: { width: CROP.width, height: CROP.height, xHeight: 16, blocks } };
}

/** Abre a questão com o mapa dado; nulo é o mapa que não existe mais. */
async function open(page: Page, width: number, layout: unknown = map) {
  for (const pattern of ["**/editions/*/questions/*", "**/api/questions/*"]) {
    await page.route(pattern, async route => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...await response.json(), presentation: "IMAGE", images: [CROP] } });
    });
  }
  await page.route("**/api/questions/*/answer", async route => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...await response.json(), optionNotes: NOTES } });
  });
  await page.route("**" + CROP.url, route => route.fulfill({ body: printed, contentType: "image/png" }));
  await page.route("**" + MAP, route => layout ? route.fulfill({ json: layout }) : route.fulfill({ status: 404, json: {} }));
  await page.setViewportSize({ width, height: 844 });
  await page.goto(ORIGIN + QUESTION);
  await expect(page.locator("app-study-reader")).toBeVisible();
}

const paper = (page: Page) => page.locator("app-exam-paper");
const letter = (page: Page, name: string) => page.getByRole("radio", { name: "Alternativa " + name });
const strike = (page: Page, name: string) => page.getByRole("button", { name: "Riscar alternativa " + name });
const confirm = (page: Page) => page.getByRole("button", { name: "Confirmar resposta" }).last();
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

for (const width of [390, 1440]) {
  test(`em ${width}px, a marca, o risco e a correção ficam sobre a alternativa impressa`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (/Content Security Policy/.test(message.text())) errors.push(message.text()); });
    await open(page, width);
    await expect(paper(page).locator(".card")).toHaveCount(0);
    expect(await paper(page).evaluate(element => element.classList.contains("printed"))).toBe(width === 1440);
    await strike(page, "A").click();
    await expect(strike(page, "A")).toHaveAttribute("aria-pressed", "true");
    await letter(page, "B").check({ force: true });
    await expect(paper(page).locator(".student")).toHaveCount(1);
    await expect(paper(page).locator(".teacher")).toHaveCount(0);
    await confirm(page).click();

    const verdict = page.getByRole("heading", { name: "Você marcou B. O gabarito é A." });
    await expect(verdict).toBeFocused();
    await expect(verdict).toBeInViewport();
    await expect(page.getByText(NOTES.byLetter.B)).toBeInViewport();
    await expect(page.getByText(NOTES.credit)).toBeVisible();
    // A nota abre logo depois da alternativa marcada, e não no fim da página.
    expect(await verdict.evaluate(element => element.closest("app-option-note")!.previousElementSibling!.tagName)).toBe("APP-PAPER-OPTION");
    await expect(page.getByRole("button", { name: "Alternativa B, sua resposta, incorreta" })).toHaveAttribute("aria-expanded", "true");

    // O realce é da alternativa, não o azul dos botões do site, que esconderia o texto.
    const other = page.getByRole("button", { name: /^Alternativa A/ });
    await other.hover();
    await expect(other).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

    await page.getByRole("button", { name: "Por que é a A", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Por que é a A" })).toBeFocused();
    await expect(page.getByText("TEST ONLY explicação")).toBeVisible();
    expect(await noSideScroll(page)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test("na alternativa que é uma figura, o círculo do aluno cai sobre a letra impressa", async ({ page }) => {
  const figures = { ...map, blocks: map.blocks.map(({ words, ...block }) => block.option ? { ...block, kind: "figure", letter: words![0].slice(0, 4) } : { ...block, words }) };
  await open(page, 390, figures);
  await letter(page, "B").check({ force: true });
  const drawn = (await paper(page).locator(".student").boundingBox())!;
  const figure = (await paper(page).locator("app-paper-option.chosen .figure").boundingBox())!;
  const { box, letter: [left, top, right, bottom] } = figures.blocks.find(({ option }) => option === "B")! as { box: number[]; letter: number[] };
  const scale = figure.width / (box[2] - box[0]);
  expect(Math.abs(drawn.x + drawn.width / 2 - (figure.x + ((left + right) / 2 - box[0]) * scale))).toBeLessThan(4);
  expect(Math.abs(drawn.y + drawn.height / 2 - (figure.y + ((top + bottom) / 2 - box[1]) * scale))).toBeLessThan(4);
});

test("o teclado marca, risca e confirma, e o gabarito só chega com a resposta", async ({ page }) => {
  const bodies: string[] = [];
  page.on("response", async response => { if (/\/questions\//.test(response.url())) bodies.push(await response.text().catch(() => "")); });
  await open(page, 1440);
  await page.keyboard.press("Shift+B");
  await expect(strike(page, "B")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("a");
  await expect(letter(page, "A")).toBeChecked();
  expect(bodies.length).toBeGreaterThan(0);
  expect(bodies.join()).not.toMatch(/correctOptionId|optionNotes|TEST ONLY explicação/);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Você acertou: é a A." })).toBeFocused();
  await expect(page.getByText("TEST ONLY explicação")).toBeVisible();
});

test("sem as letras localizadas, o cartão sob a folha oferece as mesmas ações", async ({ page }) => {
  const withoutLetters = { ...map, blocks: map.blocks.map(({ option, ...block }) => block) };
  await open(page, 390, withoutLetters);
  const card = paper(page).locator(".card");
  await expect(card.getByText("Marque a letra da alternativa")).toBeVisible();
  await strike(page, "A").click();
  await letter(page, "B").check({ force: true });
  await confirm(page).click();
  await expect(page.getByRole("heading", { name: "Você marcou B. O gabarito é A." })).toBeFocused();
  await expect(card.getByText(NOTES.byLetter.B)).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
});

test("mapa ausente ou inválido mantém a tela anterior, e a questão continua respondível", async ({ page }) => {
  for (const layout of [null, { ...map, width: map.width + 1 }]) {
    await page.unrouteAll();
    await open(page, 390, layout);
    await expect(paper(page)).toHaveCount(0);
    await expect(page.locator(".question-images")).toBeVisible();
    await expect(page.getByRole("radio")).toHaveCount(2);
  }
  await page.getByRole("radio").nth(1).check({ force: true });
  await confirm(page).click();
  await expect(page.locator(".verdict")).toBeVisible();
});
