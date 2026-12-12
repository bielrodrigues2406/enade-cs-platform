import { test, expect } from "@playwright/test";

for (const width of [390, 1440]) {
  test(`skip link preserves filters and an unconfirmed answer at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/questoes");
    if (!await page.getByLabel("Assunto", { exact: true }).isVisible()) await page.locator(".catalog-more-filters > summary").click();
    await page.getByLabel("Assunto", { exact: true }).selectOption("Banco de dados");
    await page.getByLabel("Buscar questão").fill("transação");
    await page.getByRole("button", { name: "Filtrar", exact: true }).click();
    const question = page.getByRole("button", { name: "Resolver: Quando uma transação falha" });
    await expect(question).toBeVisible();
    // The SQL question is visible in both the full and filtered catalog.
    // Wait for the applied selection before capturing its address.
    await expect(page).toHaveURL((address) =>
      address.searchParams.get("q") === "transação" &&
      address.searchParams.get("topic") === "Banco de dados",
    );
    await expect(page.locator(".question-list > li")).toHaveCount(1);
    await expect(question).toBeEnabled();
    const url = page.url();
    const skip = page.getByRole("link", { name: "Ir para o conteúdo" });
    await skip.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("main#content")).toBeFocused();
    await expect(page).toHaveURL(url);
    await expect(page.getByLabel("Buscar questão")).toHaveValue("transação");
    await expect(page.getByLabel("Assunto", { exact: true })).toHaveValue("Banco de dados");

    await question.click();
    const choice = page.getByRole("radio", { name: /Isolamento/ });
    await choice.check();
    await skip.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("main#content")).toBeFocused();
    await expect(page).toHaveURL(url);
    await expect(page.getByRole("heading", { name: "Quando uma transação falha", exact: true })).toBeVisible();
    await expect(choice).toBeChecked();
    await expect(page.getByRole("button", { name: "Confirmar resposta" })).toBeEnabled();
    await expect(page.getByText("Resposta salva no seu histórico.", { exact: true })).toHaveCount(0);
  });
}

test("filter, keyboard response, persistence, failure and retry", async ({
  page,
}) => {
  await page.goto("/questoes");
  await expect(
    page.getByRole("heading", { name: "Banco de questões" }),
  ).toBeVisible();
  await page.getByLabel("Buscar questão").fill("inexistente");
  await page.getByRole("button", { name: "Filtrar", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Nenhuma questão nesta seleção" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await page
    .getByRole("button", { name: "Resolver: Quando uma transação falha" })
    .click();
  const correct = page.getByRole("radio", { name: /Atomicidade/ });
  await correct.focus();
  await page.keyboard.press("Space");
  await expect(correct).toBeChecked();
  await page.route("**/api/questions/*/answer", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ message: "Falha temporária de conexão." }),
    }),
  );
  await page.getByRole("button", { name: "Confirmar resposta" }).click();
  await expect(page.getByRole("alert")).toContainText("O Caderno está temporariamente indisponível.");
  await expect(correct).toBeChecked();
  await expect(page.getByText("Resposta salva no seu histórico.", { exact: true })).toHaveCount(
    0,
  );
  await page.unroute("**/api/questions/*/answer");
  await page.getByRole("button", { name: "Confirmar resposta" }).click();
  await expect(page.getByRole("status")).toContainText("Você acertou");
  await page.reload();
  await page
    .getByRole("button", { name: "Revisar: Quando uma transação falha" })
    .click();
  // A correção volta com a resposta salva: a letra marcada é o gabarito e o texto dela aparece.
  await expect(page.getByRole("status")).toContainText("Resposta salva no seu histórico.");
  await expect(page.getByRole("button", { name: /, sua escolha e gabarito$/ })).toBeVisible();
  await expect(page.locator(".compare")).toContainText("Atomicidade");
  await page.getByRole("button", { name: "Refazer", exact: true }).click();
  // Refazer reabre as alternativas com a anterior marcada e o foco nela.
  await expect(page.getByRole("radio", { name: /Atomicidade/ })).toBeChecked();
  await expect(page.getByRole("radio", { name: /Atomicidade/ })).toBeFocused();
  await page.getByRole("radio", { name: /Isolamento/ }).check();
  await page.getByRole("button", { name: "Confirmar resposta" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Você errou",
  );
});
for (const width of [320, 390, 768, 1440]) {
  test(`catalog and resolution reflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/questoes");
    await expect(
      page.getByRole("button", {
        name: "Resolver: Entrega confiável de um fluxo",
      }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/catalog-${width}.png`,
      fullPage: true,
    });
    await page
      .getByRole("button", { name: "Resolver: Entrega confiável de um fluxo" })
      .click();
    await expect(
      page.getByRole("heading", { name: "Entrega confiável de um fluxo" }),
    ).toBeVisible();
    await page.getByRole("radio", { name: /: TCP$/ }).check();
    await page.getByRole("button", { name: "Confirmar resposta" }).click();
    await expect(page.getByRole("status")).toContainText("Você acertou");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/resolution-${width}.png`,
      fullPage: true,
    });
  });
}

test("feedback leads to the next question of the current selection", async ({
  page,
}) => {
  await page.goto("/questoes");
  // A lista chega depois do evento load; lê os títulos só quando já há pelo menos dois.
  await expect(page.locator(".question-list h3").nth(1)).toBeVisible();
  const titles = await page.locator(".question-list h3").allTextContents();
  expect(titles.length).toBeGreaterThan(1);
  const [first, second] = titles.map((title) => title.trim());
  await page
    .getByRole("button", { name: `Resolver: ${first}`, exact: true })
    .click();
  await expect(
    page.getByText(`1 de ${titles.length} nesta seleção`, { exact: true }),
  ).toBeVisible();
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Confirmar resposta" }).click();
  await expect(page.locator(".feedback")).toContainText("Resposta salva no seu histórico.");
  await page
    .getByRole("button", { name: `Próxima questão: ${second}`, exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: second, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(`2 de ${titles.length} nesta seleção`, { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
});
