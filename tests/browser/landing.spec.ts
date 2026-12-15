import { test, expect, type Page } from "@playwright/test";

// Página inicial de quem não entrou (PORT-1d): o que vale com qualquer acervo,
// inclusive vazio (o banco do CI só tem as questões de demonstração). O leque,
// a estante e a busca com provas de verdade estão em
// tests/production/landing.spec.ts, sobre o build otimizado.

const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

const search = (page: Page) => page.getByRole("searchbox", { name: "Assunto" });

test("the public page is the presentation, without the study sidebar or the exam switcher", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Estude pelas provas que já caíram.");
  await expect(page.getByRole("heading", { name: "Isso já caiu?", level: 2 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Todas as provas", level: 2 })).toBeAttached();
  await expect(page.getByRole("heading", { name: "Seu caderno lembra o que você errou.", level: 2 })).toBeAttached();
  await expect(page.getByRole("complementary", { name: "Sobre este caderno" })).toBeHidden();
  await expect(page.locator("header app-exam-shelf")).toHaveCount(0);
  const preview = page.getByRole("region", { name: "OAB", exact: true });
  await expect(preview).toContainText("Em breve");
  await expect(preview.locator("a, button")).toHaveCount(0);
  // Com o acervo vazio, a página diz isso em vez de mostrar uma busca sem provas.
  const collection = (await (await page.request.get("/api/collection")).json()) as { tracks: { editions: unknown[] }[] };
  if (!collection.tracks.some((track) => track.editions.length)) {
    await expect(page.getByText("Ainda não há provas publicadas.")).toBeVisible();
    await expect(search(page)).toBeHidden();
  }
});

test("the header and the closing lead to the exams, the bank and the account", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Principal" });
  await nav.getByRole("link", { name: "Provas", exact: true }).click();
  await expect(page.locator("#todas-as-provas")).toBeFocused();
  await expect(page.getByRole("heading", { name: "Todas as provas", level: 2 })).toBeInViewport();

  await nav.getByRole("link", { name: "Banco de questões" }).click();
  await expect(page).toHaveURL(/\/questoes$/);
  await expect(page.getByRole("heading", { name: "Banco de questões", exact: true })).toBeVisible();

  await page.goto("/");
  await page.getByRole("button", { name: "Abrir o banco de questões" }).click();
  await expect(page).toHaveURL(/\/questoes$/);

  await page.goto("/");
  await page.getByRole("button", { name: "Criar conta grátis" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/conta/i);
});

test("the public page reflows without horizontal scrolling and keeps Criar conta in reach", async ({ page }) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await noHorizontalScroll(page), `largura ${width}`).toBe(true);
    await expect(page.locator("header").getByRole("button", { name: "Criar conta", exact: true })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Principal" })).toBeVisible({ visible: width > 900 });
  }
});
