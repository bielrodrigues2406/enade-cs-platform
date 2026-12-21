import "dotenv/config";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { Pool } from "pg";
import { insertExam, insertOfficial, removeTestExams } from "../fixtures/official-questions.js";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const year = 2092;
const ocr = "TEST ONLY OCR 2092";
const image = readFileSync("tests/fixtures/test-only-question.webp");
const hash = createHash("sha256").update(image).digest("hex");
let created = false;
let version: string;

test.beforeAll(async () => {
  await removeTestExams(pool, "ENADE", year);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const insert = await client.query(
      "INSERT INTO question_asset(sha256,media_type,byte_size,width,height) VALUES($1,'image/webp',$2,760,240) ON CONFLICT DO NOTHING",
      [hash, image.length],
    );
    created = insert.rowCount === 1;
    const exam = await insertExam(client, "ENADE", year);
    version = await insertOfficial(client, exam, 1, "Redes", ocr, { imageSha: hash, explanation: "" });
    // A seta direita mudaria de questão se o atalho capturasse a rolagem dos blocos.
    await insertOfficial(client, exam, 2, "Redes", ocr, { imageSha: hash, explanation: "" });
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

test.afterAll(async () => {
  try {
    await removeTestExams(pool, "ENADE", year);
    if (created) await pool.query("DELETE FROM question_asset WHERE sha256=$1", [hash]);
  } finally {
    await pool.end();
  }
});

const title = "TEST ONLY leitura em blocos";
const code = "#include <stdio.h>\n    // " + "TEST ONLY ".repeat(9).trim();
const header = Array.from({ length: 10 }, (_, i) => "Coluna " + i);
const paragraph = (text: string) => ({ kind: "paragraph", text });

// O detalhe vem da API. Somente o campo reading simula o contrato da ADR-021.
async function open(page: Page, state: "CONFERRED" | "NONE" | "sem figura" | "ordem trocada", broken = false) {
  await page.setViewportSize({ width: 390, height: 844 });
  if (!broken) await page.route("**/api/question-images/" + hash + ".webp", route => route.fulfill({ body: image, contentType: "image/webp" }));
  await page.route("**/api/questions/" + version, async route => {
    const response = await route.fetch();
    const question = await response.json();
    const letters = state === "ordem trocada" ? ["B", "A"] : ["A", "B"];
    const reading = state === "NONE" ? { status: state, blocks: [], options: [], figures: [] } : {
      status: "CONFERRED",
      blocks: [paragraph(title), { kind: "code", text: code }, { kind: "table", header, rows: [header] },
        { kind: "figure", image: 0, alt: "TEST ONLY figura" }],
      figures: state === "sem figura" ? [] : question.images,
      options: letters.map(letter => ({ letter, blocks: [paragraph("TEST ONLY leitura " + letter)] })),
    };
    await route.fulfill({ response, json: { ...question, reading } });
  });
  await page.goto("/questoes?" + new URLSearchParams({ q: ocr }));
  await page.locator("#solve-" + version).click();
  await expect(page.getByRole("heading", { name: "Questão 1", exact: true })).toBeVisible();
}

test("leitura conferida preserva a rolagem, a escolha e o acesso ao original", async ({ page }) => {
  await open(page, "CONFERRED");
  const prompt = page.getByText(title, { exact: true });
  await expect(prompt).toBeVisible();
  expect(await prompt.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
  await expect(page.getByText(ocr, { exact: true })).toBeHidden();
  await expect(page.getByRole("img", { name: "TEST ONLY figura" })).toBeVisible();
  const figure = page.getByRole("button", { name: "Ampliar figura" });
  await figure.click();
  await expect(page.getByRole("dialog", { name: "Figura ampliada" })).toBeVisible();
  const viewer = page.getByRole("dialog", { name: "Figura ampliada" });
  await viewer.getByRole("button", { name: "Alternativas" }).click();
  await viewer.getByRole("radio", { name: /Alternativa B.*TEST ONLY leitura B/ }).check();
  await page.keyboard.press("Escape");
  await expect(figure).toBeFocused();
  await expect(page.getByRole("radio").nth(1)).toBeChecked();
  const original = page.getByRole("button", { name: "Ver original" });
  await original.click();
  await expect(page.getByRole("dialog", { name: "Questão ampliada" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(original).toBeFocused();
  const source = page.getByRole("region", { name: /código/i });
  expect(await source.textContent()).toContain(code);
  await source.focus();
  for (const region of [source, page.getByRole("region", { name: /tabela/i })]) {
    await expect(region).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => region.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
    await page.keyboard.press("Tab");
  }
  await expect(page.getByRole("columnheader")).toHaveCount(header.length);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Riscar alternativas" }).click();
  await page.getByRole("checkbox", { name: /Riscar alternativa A.*TEST ONLY leitura A/ }).check();
  await page.getByRole("button", { name: "Concluir riscos" }).click();
  await expect(page.getByRole("radio").first()).toHaveAccessibleDescription("Riscada");
  await page.getByRole("radio", { name: /Alternativa B.*TEST ONLY leitura B/ }).check();
  await original.click();
  const zoom = page.getByRole("dialog", { name: "Questão ampliada" });
  await zoom.getByRole("button", { name: "Alternativas" }).click();
  const selected = zoom.getByRole("radio", { name: /Alternativa B/ });
  await selected.focus();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(zoom).toHaveCSS("width", "844px");
  await expect(selected).toBeFocused();
  await expect(selected).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(page.locator("app-question-content .question-sheet")).toBeAttached();
  await expect(prompt).toBeHidden();
  await expect(page.getByRole("button", { name: "Ampliar original" })).toBeFocused();
  await expect(page.getByRole("radio", { name: "Alternativa B", exact: true })).toBeChecked();
  await page.getByRole("button", { name: "Ler em texto" }).click();
  await expect(prompt).toBeVisible();
  await expect(page.getByText(ocr, { exact: true })).toBeHidden();
});

test("girar com a figura aberta mantém o foco e a resposta até fechar o visor", async ({ page }) => {
  await open(page, "CONFERRED");
  await page.getByRole("button", { name: "Ampliar figura" }).click();
  const viewer = page.getByRole("dialog", { name: "Figura ampliada" });
  await viewer.getByRole("button", { name: "Alternativas" }).click();
  const choice = viewer.getByRole("radio", { name: /Alternativa B/ });
  await choice.check();
  await choice.focus();
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect(viewer).toHaveCSS("width", "768px");
  await expect(choice).toBeFocused();
  await expect(choice).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Ampliar original" })).toBeFocused();
  await expect(page.getByRole("radio", { name: "Alternativa B", exact: true })).toBeChecked();
});

test("o visor avisa se a imagem original falha e conserva o acesso ao texto", async ({ page }) => {
  await page.route("**/api/question-images/**", route => route.abort());
  await open(page, "CONFERRED", true);
  await page.getByRole("button", { name: "Ver original" }).click();
  const viewer = page.getByRole("dialog", { name: "Questão ampliada" });
  await expect(viewer.getByRole("alert")).toContainText("Não foi possível carregar");
  await viewer.getByRole("button", { name: "Texto" }).click();
  await expect(viewer.getByText(title)).toBeVisible();
  await page.setViewportSize({ width: 844, height: 390 });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Ler em texto" })).toBeFocused();
});

test("a correção compara a leitura, sem mostrar a transcrição bruta", async ({ page }) => {
  await open(page, "CONFERRED");
  await page.getByRole("radio").nth(1).check();
  await page.getByRole("button", { name: "Confirmar resposta" }).click();
  await expect(page.getByRole("heading", { name: /Você errou/ })).toBeFocused();
  const comparison = page.locator(".comparison");
  await expect(comparison).toContainText("TEST ONLY leitura B");
  await expect(comparison).toContainText("TEST ONLY leitura A");
  await expect(page.locator("app-correction")).not.toContainText(ocr);
  await page.getByRole("button", { name: "Ampliar figura" }).click();
  const viewer = page.getByRole("dialog", { name: "Figura ampliada" });
  await viewer.getByRole("button", { name: "Resposta", exact: true }).click();
  await expect(viewer.locator(".comparison")).toContainText("TEST ONLY leitura B");
  const key = viewer.getByRole("button", { name: /A Gabarito/ });
  await key.focus();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(viewer).toHaveCSS("width", "844px");
  await expect(key).toBeFocused();
  await key.press("Enter");
  await expect(viewer.locator(".comparison")).not.toContainText("TEST ONLY leitura B");
});

for (const state of ["NONE", "sem figura", "ordem trocada"] as const) {
  test("mantém o original para leitura inválida ou indisponível (" + state + ")", async ({ page }) => {
    await open(page, state);
    await expect(page.getByRole("button", { name: "Ampliar original" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Ler em texto" })).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByText(title, { exact: true })).toBeHidden();
    await expect(page.getByRole("radio", { name: "Alternativa A", exact: true })).toBeVisible();
  });
}
