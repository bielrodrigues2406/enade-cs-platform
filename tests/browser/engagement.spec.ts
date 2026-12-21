import { navigateTo, openAccountMenu } from "./navigation-helpers";
import { test, expect } from "@playwright/test";
import { signUp } from "./session-helpers";

// Meta diária, conquistas, flashcards e biblioteca (ENG-1, FLASH-1, LIB-1).

test("answering fills today's goal, unlocks a medal and shows it in Conquistas", async ({ page, context }) => {
  await signUp(context);
  await page.goto("/questoes");
  await page.getByRole("button", { name: /^Resolver:/ }).first().click();
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Confirmar resposta" }).click();
  await expect(page.locator("app-correction")).toBeVisible();
  await page.getByRole("button", { name: "Voltar ao banco" }).click();
  await openAccountMenu(page);
  await expect(page.getByRole("button", { name: /^Hoje · 1 questão/ })).toBeVisible();
  await expect(page.getByText("Conquista desbloqueada")).toBeVisible();
  await expect(page.getByText("Primeiro passo").first()).toBeVisible();

  await page.getByRole("button", { name: /^Hoje ·/ }).click();
  await expect(page.getByRole("heading", { name: "Conquistas", level: 1 })).toBeVisible();
  await expect(page.getByText("1 dia de estudo nos últimos 7 dias")).toBeVisible();
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  await expect(page.getByRole("radiogroup", { name: "Meta de questões por dia" })).toHaveAccessibleDescription(/A meta é opcional.*sequência/);
  await expect(page.getByText(/Faltam .*questões hoje/)).toHaveCount(0);
  const medals = page.getByRole("region", { name: /Medalhas/ });
  await expect(medals).toContainText("1 de 14");
  await expect(medals.getByRole("listitem").first()).toContainText("Primeiro passo");
  await expect(medals.getByRole("listitem")).toHaveCount(1);
  await medals.getByRole("button", { name: "Ver todas as medalhas", exact: true }).click();
  await expect(medals.getByRole("listitem")).toHaveCount(14);
  await medals.getByRole("button", { name: "Mostrar menos medalhas", exact: true }).click();
  await expect(medals.getByRole("listitem")).toHaveCount(1);
  // A meta reflete a resposta já registrada.
  await page.getByRole("radiogroup", { name: "Meta de questões por dia" }).getByText("3", { exact: true }).click();
  await page.getByRole("radiogroup", { name: "Meta de questões por dia" }).getByText("3", { exact: true }).click();
  await expect(page.getByText(/Faltam 2 questões/)).toBeVisible();
  await page.getByText("O que muda se eu trocar a meta?").press("Enter");
  await expect(page.getByText(/A nova meta vale para os últimos 400 dias/)).toBeVisible();
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(1);
  await expect(page.getByRole("region", { name: "Ranking de constância" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Últimas quatro semanas" })).toBeVisible();
});

test("a flashcard session flips cards, schedules them and ends with a summary", async ({ page, context }) => {
  await signUp(context);
  await page.goto("/");
  await navigateTo(page, "Flashcards");
  await expect(page.getByRole("heading", { name: "Flashcards", level: 1 })).toBeVisible();
  const sources = page.getByRole("button", { name: "Assuntos e fontes" });
  await expect(page.locator(".deck-desc")).toHaveCount(0);
  await sources.press("Enter");
  await expect(page.locator(".deck-desc").first()).toBeVisible();
  await page.getByRole("button", { name: /Compiladores/ }).click();
  await expect(page.locator(".flash-session")).toContainText("gerados por IA, sem revisão humana");
  await expect(page.getByText(/faltam 8/)).toBeVisible();
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Space");
    await expect(page.getByRole("group", { name: "Como foi lembrar?" })).toBeVisible();
    // Espera a nota ser salva: durante o salvamento o cartão não vira.
    const saved = page.waitForResponse((r) => /\/api\/flashcards\/.+\/review$/.test(r.url()));
    await page.keyboard.press(i === 0 ? "1" : "3");
    await saved;
    await expect(page.getByRole("group", { name: "Como foi lembrar?" })).toBeHidden();
  }
  // O cartão errado volta no fim da mesma sessão.
  await expect(page.getByText(/falta 1/)).toBeVisible();
  await page.getByRole("button", { name: "Mostrar resposta" }).click();
  await page.getByRole("button", { name: /^Fácil/ }).click();
  await expect(page.getByRole("heading", { name: "9 revisões" })).toBeVisible();
  await page.getByRole("button", { name: "Ver baralhos" }).click();
  await expect(page.getByRole("button", { name: /Compiladores/ })).toContainText("Em dia");
});

test("flashcard grading respects reading preferences and leaves keyboard focus on the card", async ({ page }) => {
  const grades: number[] = [];
  page.on("request", request => {
    if (/\/api\/flashcards\/.+\/review$/.test(request.url())) grades.push(request.postDataJSON().grade);
  });
  await page.goto("/flashcards");
  await page.getByRole("button", { name: /Compiladores/ }).click();
  const card = page.locator(".flash-card");
  await expect(card).toBeFocused();
  await page.getByRole("button", { name: "Mostrar resposta" }).press("Enter");
  await expect(card).toHaveAccessibleName(/^Resposta:/);
  await expect(card).toBeFocused();
  await card.press("Alt+3");
  await card.dispatchEvent("keydown", { key: "3", repeat: true });
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: /^Errei/ })).toBeFocused();
  await page.keyboard.press("Alt+0");
  const panel = page.getByRole("dialog", { name: "Leitura" });
  await expect(panel).toBeVisible();
  await page.keyboard.press("3");
  await panel.getByRole("checkbox", { name: "Atalhos de uma tecla" }).uncheck();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(page.locator(".flash-keys")).toHaveCount(0);
  await card.press("3");
  // Um clique explícito ainda vale. A única gravação deve ser a nota 4.
  const saved = page.waitForResponse(r => /\/api\/flashcards\/.+\/review$/.test(r.url()));
  await page.getByRole("button", { name: /^Fácil/ }).click();
  expect((await saved).ok()).toBe(true);
  await expect(card).toHaveAccessibleName(/^Pergunta:/);
  await expect(card).toBeFocused();
  expect(grades).toEqual([4]);
});

test("the library links directly to the sheets and opens one", async ({ page, context }) => {
  await signUp(context);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  // As áreas chegam depois e deslocam a lista de fichas para baixo.
  let release!: () => void;
  const areas = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/core", async route => { await areas; await route.continue(); }, { times: 1 });
  await navigateTo(page, "Biblioteca");
  await expect(page.getByRole("heading", { name: "Biblioteca", level: 1 })).toBeVisible();
  const shortcut = page.getByRole("link", { name: "Ir às fichas de uma página" });
  const index = page.getByRole("heading", { name: "Fichas de uma página" });
  const graphs = page.getByRole("button", { name: /Grafos e seus algoritmos/ });
  try {
    await shortcut.focus();
    await shortcut.press("Enter");
    await expect(page).toHaveURL(/\/biblioteca#fichas$/);
  } finally {
    release();
  }
  await expect(page.locator(".core-row").first()).toBeVisible();
  await expect(index).toBeFocused();
  await expect(index).toBeInViewport();
  await expect(page.getByRole("list", { name: "Fichas por assunto", exact: true }).getByRole("listitem")).toHaveCount(12);
  await graphs.click();
  await expect(page.getByRole("heading", { name: "Grafos e seus algoritmos", level: 1 })).toBeVisible();
  await expect(page.getByRole("region", { name: "Pegadinhas comuns" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Biblioteca", exact: true }).click();
  await expect(graphs).toBeFocused();
  await expect(graphs).toBeInViewport();
  await graphs.press("Enter");
  await expect(page.locator("#sheet-title")).toBeFocused();
  await page.goBack();
  await expect(graphs).toBeFocused();
  await expect(graphs).toBeInViewport();
});
