import { test, expect, type Page } from "@playwright/test";

// Gabarito extraoficial do ENADE 2026 (GAB-26): página pública, sem conta,
// com folha no formato do Inep, conferência local, busca e abas de caderno.

const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test("after the exam the public page links to the unofficial answer key", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 10, 30, 10, 0));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "A prova de 2026 passou. Confira o gabarito e siga estudando." })).toBeVisible();
  await page.getByRole("link", { name: /Gabarito do ENADE 2026 disponível/ }).click();
  await expect(page).toHaveURL(/\/gabarito-2026$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Gabarito extraoficial");
  await expect(page.getByRole("note")).toContainText("sem vínculo com o Inep");
});

test("the answer sheet lists every item and opens the commented question", async ({ page }) => {
  await page.goto("/gabarito-2026");
  const sheet = page.locator("app-answer-key-table");
  await expect(sheet.getByRole("row")).toHaveCount(3 + 45 + 1);
  await expect(sheet.getByRole("row", { name: /Questão discursiva 1/ })).toContainText("***");
  await sheet.getByRole("button", { name: "Questão 20, abrir o comentário" }).click();
  await expect(page.getByRole("heading", { name: "Questão 20", level: 3 })).toBeFocused();
  await expect(page.getByRole("article", { name: "Questão 20" })).toContainText("Resposta: C");
  // A contagem por área vem dos dados: uma questão de redes, quatro de matemática.
  const areas = page.locator(".ak-areas");
  await expect(areas.getByRole("listitem").filter({ hasText: "Redes" })).toContainText("Questão 20");
  await expect(areas.getByRole("listitem").first()).toContainText("Matemática");
});

test("marks are scored, kept in this browser and searchable by text", async ({ page }) => {
  await page.goto("/gabarito-2026");
  const pick = (question: string, letter: string) =>
    page.getByRole("group", { name: `Questão ${question}` }).getByRole("radio", { name: letter, exact: true }).check();
  await pick("01", "B");
  await pick("05", "D");
  await expect(page.locator(".ak-score")).toContainText("1 de 2 marcadas");
  await expect(page.getByRole("article", { name: "Questão 05" })).toContainText("você marcou D");

  await page.reload();
  await expect(page.locator(".ak-score")).toContainText("1 de 2 marcadas");
  await page.getByRole("button", { name: "Limpar marcações" }).click();
  await expect(page.locator(".ak-score")).toContainText("Nenhuma questão marcada ainda.");

  await page.getByRole("searchbox", { name: "Buscar no enunciado" }).fill("vigenere");
  await expect(page.locator("app-answer-key-question")).toHaveCount(1);
  await expect(page.getByRole("article", { name: "Questão 40" })).toBeVisible();
});

test("each booklet tab shows its own key, keeps its own marks and follows the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/gabarito-2026");
  await page.getByRole("tab", { name: "Caderno 3103" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Caderno 3104" })).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/caderno=3104/);
  const sheet = page.locator("app-answer-key-table");
  await expect(sheet.getByRole("row", { name: /Questão 37,/ })).toContainText("D");
  await page.getByRole("group", { name: "Questão 01" }).getByRole("radio", { name: "D", exact: true }).check();
  await expect(page.locator(".ak-score")).toContainText("1 de 1 marcada");
  await expect(page.getByRole("article", { name: "Questão 37" })).toContainText("Também no 3101 (questão 17) e no 3105 (questão 27).");
  expect(await noHorizontalScroll(page)).toBe(true);

  await page.reload();
  await expect(page.getByRole("tab", { name: "Caderno 3104" })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".ak-score")).toContainText("1 de 1 marcada");
  await page.getByRole("tab", { name: "Caderno 3105" }).click();
  await expect(page.locator(".ak-score")).toContainText("Nenhuma questão marcada ainda.");
  await expect(sheet.getByRole("row", { name: /Questão 45,/ })).toContainText("B");
  expect(await noHorizontalScroll(page)).toBe(true);
});

test("caderno 3101 has a direct link, its own marks and a complete key", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/gabarito-2026?caderno=3101");
  const tab = page.getByRole("tab", { name: "Caderno 3101" });
  await expect(tab).toHaveAttribute("aria-selected", "true");
  const sheet = page.locator("app-answer-key-table");
  await expect(sheet.getByRole("row")).toHaveCount(49);
  await expect(sheet.getByRole("row", { name: /Questão 45,/ }).getByRole("cell", { name: "C", exact: true })).toBeVisible();
  await expect(page.getByRole("article", { name: "Questão 01" })).toContainText("Também no 3104 (questão 11) e no 3105 (questão 06).");
  expect(await noHorizontalScroll(page)).toBe(true);

  await page.getByRole("group", { name: "Questão 01" }).getByRole("radio", { name: "C", exact: true }).check();
  await expect(page.locator(".ak-score")).toContainText("1 de 1 marcada");
  await tab.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Caderno 3103" })).toBeFocused();
  await expect(page).toHaveURL(/\/gabarito-2026$/);
  await expect(page.locator(".ak-score")).toContainText("Nenhuma questão marcada ainda.");
  await page.keyboard.press("Home");
  await expect(tab).toBeFocused();
  await expect(page).toHaveURL(/caderno=3101/);
  await page.reload();
  await expect(page.locator(".ak-score")).toContainText("1 de 1 marcada");
});
