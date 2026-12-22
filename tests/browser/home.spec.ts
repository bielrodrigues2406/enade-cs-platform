import { navigateTo } from "./navigation-helpers";
import { test, expect, type Page } from "@playwright/test";
import { signUp } from "./session-helpers";

const noHorizontalScroll = (page: Page) =>
  page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
const goHome = (page: Page) =>
  page.getByRole("link", { name: "Caderno, início" }).click();

/** Erra uma questão de Redes no banco. */
async function missNetworks(page: Page) {
  await page.goto("/questoes");
  await page.getByRole("button", { name: "Resolver: Entrega confiável de um fluxo" }).click();
  await page.getByRole("radio", { name: /^Alternativa [A-E]: UDP$/ }).check();
  await page.getByRole("button", { name: "Confirmar resposta" }).click();
  await expect(page.locator("app-correction")).toBeVisible();
}

test.beforeEach(async ({ context }) => {
  await signUp(context);
});

test("home shows what to do today and leads to study and back", async ({
  page,
}) => {
  await page.route("**/api/me/progress", async route => {
    const response = await route.fetch();
    const data = await response.json();
    await route.fulfill({ response, json: { ...data, errors: { total: 3, ready: 1 } } });
  });
  await page.goto("/");
  // O Dudu só aparece no início quando há erro pronto para refazer.
  const today = page.getByRole("region", { name: "Para hoje" });
  await expect(today).toContainText("1 erro no caderno");
  await expect(today.getByRole("button", { name: "Refazer", exact: true })).toBeEnabled();
  await expect(page.locator('app-home img[src$="lupa.webp"]')).toBeVisible();
  await expect(page.locator("app-home app-mascot")).toHaveClass(/mascot-none/);
  await page.unroute("**/api/me/progress");
  await page.reload();
  await expect(today.getByRole("button", { name: "Conferir", exact: true })).toBeVisible();
  await expect(page.locator("app-home app-mascot")).toHaveCount(0);
  // Sem resposta não há desempenho para mostrar.
  await expect(page.getByRole("region", { name: "Seu desempenho por área" })).toHaveCount(0);
  await expect(page.locator(".cover-summary")).toContainText("Autoral demonstrativa");
  await expect(
    page.getByRole("link", { name: "Início", exact: true }).first(),
  ).toHaveAttribute("aria-current", "page");

  const first = page.getByRole("button", { name: /^Começar por: / });
  const title = (await first.getAttribute("aria-label"))!.replace(/^Começar por: /, "");
  await first.click();
  await expect(page.locator(".prompt")).toBeVisible();
  await expect(page).toHaveURL(/\/questoes$/);

  await goHome(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(page.locator(".home-cover .cover-primary")).toHaveAccessibleName("Continuar");
  await expect(page).toHaveURL(/\/$/);

  await navigateTo(page, "Banco de questões");
  await expect(
    page.getByRole("heading", { name: "Banco de questões" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/questoes$/);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Banco de questões" }),
  ).toBeVisible();
});

test("home is reachable by keyboard and shows saved progress", async ({
  page,
}) => {
  await page.goto("/");
  const start = page.getByRole("button", { name: /^Começar por: / });
  await expect(start).toBeVisible();
  let reached = false;
  for (let i = 0; i < 20 && !reached; i++) {
    await page.keyboard.press("Tab");
    reached = await start.evaluate((el) => el === document.activeElement);
  }
  expect(reached).toBe(true);
  await page.keyboard.press("Enter");
  await expect(page.locator(".prompt")).toBeVisible();

  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Confirmar resposta" }).click();
  await expect(page.locator("app-correction")).toBeVisible();

  await goHome(page);
  await expect(
    page.getByRole("region", { name: "Seu desempenho por área" }),
  ).toContainText(/1 de \d+ questões respondidas/);
  // A contagem fica no desempenho. O topo só leva de volta à questão.
  await expect(page.locator(".cover-summary")).toHaveCount(0);
  await expect(
    page.locator(".home-cover").getByRole("button", { name: /^(Continuar|Rever resposta)$/ }),
  ).toBeVisible();
});

test("um erro recente fica no caderno sem convite a repetir a questão no início", async ({
  page,
}) => {
  await missNetworks(page);

  await goHome(page);
  const today = page.getByRole("region", { name: "Para hoje" });
  await expect(today).toContainText("1 erro no caderno");
  await expect(today.getByRole("button", { name: "Refazer" })).toHaveCount(0);
  await today.getByRole("button", { name: "Abrir o caderno" }).click();
  await page.getByRole("button", { name: "Ver correção: Entrega confiável de um fluxo" }).click();
  await expect(page.locator(".verdict")).toHaveAccessibleName("Você errou.");
  await expect(page.getByRole("radio")).toHaveCount(0);
});

test("an area simulation starts from the home page and opens on its first question", async ({
  page,
}) => {
  await missNetworks(page);
  await goHome(page);
  await page.getByRole("button", { name: /^Treinar Redes: / }).click();
  // O cronômetro é opcional: em aula a turma resolve junto, sem tempo.
  const choice = page.getByRole("dialog", { name: "Redes" });
  await expect(choice.getByRole("button", { name: "Sem cronômetro" })).toBeVisible();
  await choice.getByRole("button", { name: /^Com cronômetro \(\d+ min\)$/ }).click();
  await expect(page).toHaveURL(/\/treino\?attempt=/);
  await expect(page.getByText(/^Questão 1 de \d+$/)).toBeVisible();
  await expect(page.getByText("Redes · com cronômetro")).toBeVisible();
  await expect(page.locator(".practice-clock time")).toBeVisible();

  // Pausada pela saída, a prova aparece como "Em andamento" e retoma dali.
  await goHome(page);
  const leave = page.getByRole("dialog", { name: "Sair agora?" });
  await leave.getByRole("button", { name: "Pausar e sair" }).click();
  await expect(page.locator(".cover-summary")).toContainText("Respostas salvas");
  await expect(page.getByRole("button", { name: /^Treinar Redes: / })).toBeDisabled();
  await page.getByRole("button", { name: /^Retomar: Treino de Redes/ }).click();
  await expect(page.getByRole("heading", { name: /^Questão 1 de \d+$/, level: 1 })).toBeVisible();
});

test("an untimed area simulation leaves through its own exit dialog", async ({
  page,
}) => {
  await missNetworks(page);
  await goHome(page);
  await page.getByRole("button", { name: /^Treinar Redes: / }).click();
  await page
    .getByRole("dialog", { name: "Redes" })
    .getByRole("button", { name: "Sem cronômetro" })
    .click();
  await expect(page.getByText("Redes · sem cronômetro")).toBeVisible();
  await expect(page.locator(".practice-clock")).toHaveCount(0);
  await page.getByRole("button", { name: "Sair do treino" }).click();
  const leave = page.getByRole("dialog", { name: "Sair do treino?" });
  await expect(leave.getByRole("button", { name: "Finalizar agora" })).toBeVisible();
  // Continuar respondendo é só fechar a janela.
  await leave.getByRole("button", { name: "Fechar" }).click();
  await expect(leave).toBeHidden();
  await expect(page.getByText(/^Questão 1 de \d+$/)).toBeVisible();
  await page.getByRole("button", { name: "Sair do treino" }).click();
  await leave.getByRole("button", { name: "Sair", exact: true }).click();
  // O treino fica salvo e aparece para retomar; cancelar apaga de vez.
  await expect(page.getByRole("button", { name: "Retomar treino", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Cancelar treino", exact: true }).click();
  const cancel = page.getByRole("dialog", { name: "Cancelar o treino?" });
  await cancel.getByRole("button", { name: "Voltar" }).click();
  await expect(page.getByRole("button", { name: "Retomar treino", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Cancelar treino", exact: true }).click();
  await cancel.getByRole("button", { name: "Cancelar o treino" }).click();
  await expect(page.getByRole("button", { name: "Retomar treino", exact: true })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Simulado por área" })).toBeVisible();
});

test("home reflows without horizontal scrolling", async ({ page }) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await noHorizontalScroll(page), `largura ${width}`).toBe(true);
  }
});

// A Biblioteca abre o menu e o início sugere a área prioritária (peso na prova x confiança).
test("the library leads the menu and the home suggests where to study", async ({ page }) => {
  await page.goto("/");
  const card = page.getByRole("region", { name: "Para hoje" });
  await expect(card).toContainText("15,1% das específicas do ENADE");
  await expect(card).toContainText("Algoritmos");
  await card.getByRole("button", { name: "Ler as 13 lições" }).click();
  await expect(page).toHaveURL(/\/biblioteca\/algoritmos$/);
  await expect(page.getByRole("heading", { name: "Algoritmos", level: 1 })).toBeVisible();

  await page.goto("/questoes");
  await page.setViewportSize({ width: 1280, height: 900 });
  // Visível de cara: é o primeiro grupo do menu.
  const estudar = page.getByRole("navigation", { name: "Estudo" }).getByRole("region", { name: "Estudar" });
  await expect(estudar.getByRole("link", { name: "Biblioteca", exact: true })).toBeVisible();
});
