import { test, expect } from "@playwright/test";

// Núcleo por área (NUC-1): mapa de confiança na Biblioteca, página da área,
// autoavaliação que muda a confiança e volta da ficha para a área.

test("the library shows the confidence map and an area page updates confidence on self-assessment", async ({ page }) => {
  await page.goto("/biblioteca");
  const map = page.getByRole("region", { name: "O que você precisa saber, área por área" });
  await expect(map).toBeVisible();
  const rows = map.getByRole("list", { name: /Áreas do componente específico/ }).getByRole("button");
  await expect(rows).toHaveCount(16);
  await expect(rows.first()).toHaveAccessibleName(/^Algoritmos: 13 lições$/);
  const history = map.getByRole("button", { name: "Como caiu" });
  await expect(map.locator("dl")).toHaveCount(0);
  await history.press("Enter");
  await expect(history).toHaveAttribute("aria-expanded", "true");
  await expect(map.locator(".frequency").first()).toContainText("15,1% das questões específicas · 6 de 6 provas");
  await expect(map.locator("dl").first().locator("dd")).toHaveCount(6);
  await history.press("Space");
  await expect(history).toBeFocused();
  await expect(map.getByRole("button", { name: /^Formação Geral$/ })).toBeVisible();

  await map.getByRole("button", { name: /^Sistemas operacionais/ }).click();
  await expect(page.getByRole("heading", { name: "Sistemas operacionais", level: 1 })).toBeFocused();
  const confidence = page.getByRole("group", { name: "Sua confiança nesta área" });
  await expect(confidence).toContainText("0/10 marcados");

  const deadlock = page.getByRole("radiogroup", { name: "Quanto você sabe de Deadlock" });
  const saved = page.waitForResponse((r) => r.url().endsWith("/api/core/concepts/so-deadlock") && r.request().method() === "PUT");
  await deadlock.getByRole("radio", { name: "Sei explicar" }).click();
  expect((await saved).status()).toBe(200);
  await expect(deadlock.getByRole("radio", { name: "Sei explicar" })).toHaveAttribute("aria-checked", "true");
  await expect(confidence).toContainText("10% (1/10 marcados)");

  for (const title of ["Fatos que cortam alternativas", "Pares que confundem", "Pistas do enunciado", "Pegadinhas da área"])
    await expect(page.getByRole("heading", { name: title, level: 2 })).toBeVisible();
  await expect(page.getByText("Núcleo escrito por IA (Claude)")).toBeVisible();

  // A ficha aberta a partir da área volta para a área.
  await page.getByRole("button", { name: "Ficha de uma página" }).click();
  await expect(page.getByRole("heading", { level: 1 })).not.toHaveText("Sistemas operacionais");
  await page.locator(".sheet-bar").getByRole("button", { name: "Biblioteca" }).click();
  await expect(page.getByRole("heading", { name: "Sistemas operacionais", level: 1 })).toBeVisible();
  await expect(deadlock.getByRole("radio", { name: "Sei explicar" })).toHaveAttribute("aria-checked", "true");

  await page.locator("app-core-area").getByRole("button", { name: "Biblioteca" }).click();
  await expect(map.getByRole("button", { name: /^Sistemas operacionais.*confiança [1-9]\d? de 100; 10 lições$/ })).toBeVisible();
});

test("an area page reflows on a small phone without horizontal scroll", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/biblioteca");
  await page.getByRole("button", { name: /^Teoria da computação: / }).click();
  await expect(page.getByRole("heading", { name: "Teoria da computação", level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("self-assessment follows the radio group pattern: arrows move and select, one tab stop", async ({ page }) => {
  // Revisão do Codex (R10).
  await page.goto("/biblioteca");
  await page.getByRole("button", { name: /^Sistemas operacionais: / }).click();
  const group = page.getByRole("radiogroup", { name: "Quanto você sabe de Deadlock" });
  const [none, some, sure] = ["Não sei", "Mais ou menos", "Sei explicar"].map((name) => group.getByRole("radio", { name }));
  await expect(none).toHaveAttribute("tabindex", "0");
  await expect(some).toHaveAttribute("tabindex", "-1");
  await none.focus();
  await page.keyboard.press("ArrowRight");
  await expect(some).toBeFocused();
  await expect(some).toHaveAttribute("aria-checked", "true");
  await expect(some).toHaveAttribute("tabindex", "0");
  await page.keyboard.press("End");
  await expect(sure).toBeFocused();
  await expect(sure).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("ArrowRight");
  await expect(none).toBeFocused();
  await expect(none).toHaveAttribute("aria-checked", "true");
  // Teclas rápidas não perdem a escolha: o servidor fica com o último nível.
  await expect.poll(async () => (await (await page.request.get("/api/core/sistemas-operacionais")).json())
    .concepts.find((c: { id: string }) => c.id === "so-deadlock").level).toBe(0);
});

test("a 200% e 320px, o cabeçalho, as fichas e a área cabem na tela", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/biblioteca");
  const first = page.locator(".core-index-link").first();
  await expect(first).toBeVisible();
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  const width = () => page.evaluate(() => document.documentElement.scrollWidth);
  expect(await width()).toBe(320);
  const buttons = page.locator("header").getByRole("button");
  const boxes = await buttons.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
  for (const [i, box] of boxes.entries()) {
    expect(box.right).toBeLessThanOrEqual(320);
    if (i) expect(box.left).toBeGreaterThanOrEqual(boxes[i - 1].right);
  }
  await first.click();
  await expect(page.locator(".core-lesson-link").first()).toBeVisible();
  expect(await width()).toBe(320);
});
