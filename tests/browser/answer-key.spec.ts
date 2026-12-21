import { test, expect, type Page } from "@playwright/test";

// Gabarito do ENADE 2026 (GAB-26): letras do gabarito preliminar do Inep, página pública, sem conta,
// mesa unificada de conferência (folha Inep | cartão-resposta), painel rápido sem perder a rolagem,
// caderno paginado, busca e abas de caderno.

const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test("the public page header links to the 2026 answer key", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Gabarito ENADE 2026" }).click();
  await expect(page).toHaveURL(/\/gabarito-2026$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Gabarito ENADE 2026");
  const note = page.getByRole("note");
  await expect(note).toContainText("sem vínculo com o Inep");
  await expect(note.getByRole("link", { name: "gabarito preliminar do Inep (abre em nova aba)" })).toHaveAttribute("href", /provas-e-gabaritos$/);
  const about = page.getByText("Sobre este gabarito", { exact: true });
  const method = page.getByRole("heading", { name: "Como fizemos" });
  await expect(method).toBeHidden();
  await about.press("Enter");
  await expect(method).toBeVisible();
  await expect(page.getByText(/gabarito preliminar: 73 das 75 questões batem/)).toBeVisible();
  await about.press("Space");
  await expect(method).toBeHidden();
});

test("the answer sheet peeks questions without losing scroll and can jump into the notebook", async ({ page }) => {
  await page.goto("/gabarito-2026?caderno=3103");
  const sheet = page.locator("app-answer-key-table");
  await expect(sheet.getByRole("row")).toHaveCount(3 + 45 + 1);
  await expect(sheet.getByRole("row", { name: /Questão discursiva 1/ })).toContainText("***");

  // Clicar na folha abre o painel rápido sem arrancar a posição da rolagem.
  const q20Btn = sheet.getByRole("button", { name: "Questão 20, abrir o comentário" });
  await q20Btn.scrollIntoViewIfNeeded();
  const scrollBefore = await page.evaluate(() => Math.round(window.scrollY));
  await q20Btn.click();
  const peek = page.locator("dialog.peek");
  await expect(peek).toBeVisible();
  await expect(peek.getByRole("article", { name: "Questão 20" })).toContainText("Gabarito do Inep: C");
  const scrollDuringPeek = await page.evaluate(() => Math.round(window.scrollY));
  expect(Math.abs(scrollDuringPeek - scrollBefore)).toBeLessThanOrEqual(2);
  await page.keyboard.press("Escape");
  await expect(peek).toBeHidden();

  // Do painel rápido, "Abrir no caderno" fecha o painel e posiciona Q35 na tela abaixo do header.
  await sheet.getByRole("button", { name: "Questão 35, abrir o comentário" }).click();
  await expect(peek.getByRole("article", { name: "Questão 35" })).toBeVisible();
  await peek.getByRole("button", { name: "Abrir no caderno" }).click();
  await expect(peek).toBeHidden();
  const q35 = page.getByRole("heading", { name: "Questão 35", level: 3 });
  await expect(q35).toBeFocused();
  await expect(q35).toBeInViewport();
  const q35Top = await q35.evaluate((el) => el.getBoundingClientRect().top);
  expect(q35Top).toBeGreaterThanOrEqual(64);

  // Linha da discursiva também abre o roteiro no painel rápido.
  await sheet.getByRole("button", { name: "Questão discursiva 1 · abrir o roteiro" }).click();
  await expect(peek.getByRole("heading", { name: "Questão discursiva", level: 3 })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(peek).toBeHidden();

  const originalViewport = page.viewportSize()!;
  await page.setViewportSize({ width: 320, height: 740 });
  const compact = sheet.getByRole("button", { name: "Questão 01, abrir o comentário" });
  await expect(compact).toHaveText("01", { useInnerText: true });
  await expect(sheet.getByRole("button", { name: "Disc. 1 · abrir o roteiro da questão discursiva" })).toBeVisible();
  await expect(sheet.getByRole("columnheader", { name: "Gab." })).toHaveCount(3);
  await page.setViewportSize(originalViewport);

  // A contagem por área vem dos dados e abre direto a questão clicada no caderno.
  const areas = page.locator(".ak-areas");
  await expect(areas.getByRole("listitem").filter({ hasText: "Redes" })).toContainText("Questão 20");
  await expect(areas.getByRole("listitem").first()).toContainText("Matemática");
  await areas.getByRole("listitem").filter({ hasText: "Redes" }).getByRole("button", { name: "20" }).click();
  await expect(page.getByRole("article", { name: "Questão 20" })).toBeVisible();
});

test("marks are scored without card shift, peekable in place, individually clearable and searchable", async ({ page }) => {
  await page.goto("/gabarito-2026?caderno=3103");
  // Alterna a mesa do topo para o cartão-resposta óptico.
  await page.getByRole("button", { name: /Marcar minha prova/ }).click();

  const score = page.locator(".ak-score");
  const row1 = page.locator("app-answer-key-card .row").first();
  const scoreBefore = await score.evaluate((el) => Math.round(el.getBoundingClientRect().height));
  const rowBefore = await row1.evaluate((el) => Math.round(el.getBoundingClientRect().height));

  const pick = (question: string, letter: string) =>
    page.getByRole("group", { name: `Questão ${question}` }).getByRole("radio", { name: letter, exact: true }).check();
  await pick("01", "B");
  await pick("05", "D");

  await expect(score).toContainText("1 de 2 marcadas");
  await expect(score).toContainText("Formação Geral: 1/2");
  await expect(score).toContainText("Componente específico: 0/0");

  // Marcar questões não pode estourar a altura do placar nem quebrar a linha do cartão.
  const scoreAfter = await score.evaluate((el) => Math.round(el.getBoundingClientRect().height));
  const rowAfter = await row1.evaluate((el) => Math.round(el.getBoundingClientRect().height));
  expect(scoreAfter).toBe(scoreBefore);
  expect(rowAfter).toBe(rowBefore);

  // Clicar no número 05 no cartão espia a resolução sem tirar o estudante do cartão.
  await page.getByRole("group", { name: "Questão 05" }).getByRole("button", { name: "Questão 05" }).click();
  const peek = page.locator("dialog.peek");
  await expect(peek.getByRole("article", { name: "Questão 05" })).toContainText("você marcou D");
  await page.keyboard.press("Escape");
  await expect(peek).toBeHidden();

  await page.reload();
  // O placar salvo já aparece no seletor do topo e volta intacto ao abrir o cartão.
  await expect(page.getByRole("button", { name: /Marcar minha prova/ })).toContainText("1/2");
  await page.getByRole("button", { name: /Marcar minha prova/ }).click();
  await expect(score).toContainText("1 de 2 marcadas");

  // Clicar de novo na letra já marcada limpa só aquela questão.
  await page.getByRole("group", { name: "Questão 05" }).getByRole("radio", { name: "D", exact: true }).click();
  await expect(score).toContainText("1 de 1 marcada");
  await expect(score).toContainText("Formação Geral: 1/1");

  await page.getByRole("button", { name: "Limpar marcações" }).click();
  await expect(score).toContainText("Nenhuma questão marcada ainda.");

  await page.getByRole("searchbox", { name: "Buscar no enunciado" }).fill("vigenere");
  await expect(page.locator("app-answer-key-notebook app-answer-key-question")).toHaveCount(1);
  await expect(page.getByRole("article", { name: "Questão 40" })).toBeVisible();

  // "Copiar link" sob busca copia a folha exibida (?q=40), mesmo sem virar folha antes.
  await page.evaluate(() => {
    (window as any).__copiedLink = "";
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (text: string) => { (window as any).__copiedLink = text; } },
    });
  });
  await page.getByRole("button", { name: "Copiar link" }).click();
  await expect(page.getByRole("button", { name: "Link copiado" })).toBeVisible();
  expect(await page.evaluate(() => (window as any).__copiedLink)).toMatch(/\/gabarito-2026\?caderno=3103&q=40$/);
});

test("the notebook turns one leaf at a time, supports spoiler-free mode and two-page spread", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/gabarito-2026?caderno=3103");

  await expect(page.locator("app-answer-key-notebook app-answer-key-question")).toHaveCount(1);
  await expect(page.getByRole("article", { name: "Questão 01" })).toBeVisible();

  // Botões e setas do teclado viram uma folha por vez.
  await page.getByRole("button", { name: /Questão 02 →/ }).click();
  await expect(page.getByRole("article", { name: "Questão 02" })).toBeVisible();
  await expect(page).toHaveURL(/q=2/);

  await page.locator("body").click({ position: { x: 8, y: 8 } });
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("article", { name: "Questão 03" })).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("article", { name: "Questão 02" })).toBeVisible();

  // Ocultar gabarito para revisão e revelar só a folha atual.
  await page.getByLabel("Ocultar gabarito").check();
  const reveal = page.getByRole("button", { name: "Revelar gabarito" });
  await expect(reveal).toBeVisible();
  await reveal.click();
  await expect(page.getByRole("article", { name: "Questão 02" })).toContainText("Gabarito do Inep: A");
  await page.getByLabel("Ocultar gabarito").uncheck();

  // Modo duas páginas no desktop largo.
  const spreadBtn = page.getByRole("button", { name: "Duas páginas" });
  await spreadBtn.click();
  await expect(spreadBtn).toHaveAttribute("aria-pressed", "true");
  expect(await noHorizontalScroll(page)).toBe(true);
});

test("each booklet tab shows its own key, keeps its own marks and follows the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/gabarito-2026?caderno=3103");
  await page.getByRole("tab", { name: "Caderno 3103" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Caderno 3104" })).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/caderno=3104/);
  const sheet = page.locator("app-answer-key-table");
  await expect(sheet.getByRole("row", { name: /Questão 37,/ })).toContainText("D");

  // Espia Q37 na folha em 320 px sem transbordar.
  await sheet.getByRole("button", { name: "Questão 37, abrir o comentário" }).click();
  const peek = page.locator("dialog.peek");
  await expect(peek.getByRole("article", { name: "Questão 37" })).toContainText("Também no 3101 (questão 17) e no 3105 (questão 27).");
  expect(await noHorizontalScroll(page)).toBe(true);
  await page.keyboard.press("Escape");

  // Marca no cartão do 3104 e confere persistência.
  await page.getByRole("button", { name: /Marcar minha prova/ }).click();
  await page.getByRole("group", { name: "Questão 01" }).getByRole("radio", { name: "D", exact: true }).check();
  await expect(page.locator(".ak-score")).toContainText("1 de 1 marcada");

  // Gaveta móvel de índice abre, sinaliza a folha atual e navega sem transbordar em 320 px.
  await page.locator(".nb-drawer-trigger").click();
  const drawer = page.getByRole("dialog", { name: /Folhas do caderno 3104/ });
  await expect(drawer).toBeVisible();
  const q01InDrawer = drawer.getByRole("button", { name: "01", exact: true });
  await expect(q01InDrawer).toHaveAttribute("aria-current", "page");
  await expect(q01InDrawer).toHaveAttribute("title", /Questão 01 —/);
  await q01InDrawer.click();
  await expect(page.getByRole("article", { name: "Questão 01" })).toBeVisible();
  expect(await noHorizontalScroll(page)).toBe(true);

  await page.reload();
  await expect(page.getByRole("tab", { name: "Caderno 3104" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: /Marcar minha prova/ }).click();
  await expect(page.locator(".ak-score")).toContainText("1 de 1 marcada");
  await page.getByRole("tab", { name: "Caderno 3105" }).click();
  await expect(page.locator(".ak-score")).toContainText("Nenhuma questão marcada ainda.");
  await page.getByRole("button", { name: "Folha de gabarito" }).click();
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

  await page.getByRole("button", { name: /Marcar minha prova/ }).click();
  await page.getByRole("group", { name: "Questão 01" }).getByRole("radio", { name: "C", exact: true }).check();
  await expect(page.locator(".ak-score")).toContainText("1 de 1 marcada");
  await tab.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Caderno 3102" })).toBeFocused();
  await expect(page).toHaveURL(/caderno=3102$/);
  await expect(page.locator(".ak-score")).toContainText("Nenhuma questão marcada ainda.");
  await page.keyboard.press("Home");
  await expect(tab).toBeFocused();
  await expect(page).toHaveURL(/caderno=3101/);
  await page.reload();
  await expect(page.getByRole("button", { name: /Marcar minha prova/ })).toContainText("1/1");

  // Link direto para folha específica do caderno 3101 (autômato da questão 17).
  await page.goto("/gabarito-2026?caderno=3101&q=17");
  await expect(page.getByRole("article", { name: "Questão 17" })).toContainText("Autômato");
  expect(await noHorizontalScroll(page)).toBe(true);
});

test("a capa e o assunto da primeira questão identificam o caderno antes de exibir respostas", async ({ page }) => {
  for (const [width, query] of [[320, ""], [390, "?caderno=9999&q=17"], [768, "?caderno=3101&caderno=3103"], [1440, "?q=17"]] as const) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/gabarito-2026" + query);
    const picker = page.getByRole("region", { name: "Qual é o seu caderno?" });
    await expect(picker.getByRole("button")).toHaveCount(5);
    await expect(page.locator("header app-exam-shelf")).toHaveCount(0);
    await expect(picker.getByRole("alert")).toHaveCount(query.includes("caderno") ? 1 : 0);
    await expect(page.locator("app-answer-key-table, app-answer-key-notebook")).toHaveCount(0);
    expect(await noHorizontalScroll(page)).toBe(true);
    const choose = picker.getByRole("button", { name: /3101.*Meu SUS/ });
    await choose.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("tab", { name: "Caderno 3101" })).toBeFocused();
    expect(new URL(page.url()).searchParams.getAll("caderno")).toEqual(["3101"]);
    if (query.includes("q=17")) await expect(page.getByRole("article", { name: "Questão 17" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("tab", { name: "Caderno 3101" })).toHaveAttribute("aria-selected", "true");
  }
});

test("a question where our resolution diverges shows the Inep letter and explains the difference", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/gabarito-2026?caderno=3103&q=37");
  const question = page.getByRole("article", { name: "Questão 37" });
  await expect(question.locator(".comparison dt")).toHaveText(["Inep · preliminar", "Resolução do Caderno"]);
  await expect(question.locator(".comparison dd")).toHaveText(["B", "D"]);
  await expect(question.locator(".score-rule")).toContainText("A contagem de acertos segue o Inep.");
  await expect(question.locator(".pen-ring")).toHaveCount(0);
  await expect(question.getByText("Alternativa B, resposta do gabarito do Inep")).toBeAttached();
  await expect(page.getByRole("tab", { name: "Caderno 3102" })).toBeVisible();
  expect(await noHorizontalScroll(page)).toBe(true);
});

test("the divergence counts as a caution in the total, the sheet, the index and the filter", async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/gabarito-2026?caderno=3103&q=37");
    await expect(page.locator(".ak-facts")).toContainText("5 com ressalva");
    await expect(page.locator("app-answer-key-table tr.is-caution th")).toHaveText([/10/, /14/, /28/, /37/, /45/]);
    await expect(page.locator(".nb-drawer .nb-cell:has(.nb-dot)")).toHaveText([/10/, /14/, /28/, /37/, /45/]);
    await page.getByRole("group", { name: "Filtrar questões" }).getByRole("button", { name: "Com ressalva" }).click();
    await expect(page.locator(".nb-count")).toContainText("5 questões encontradas");
    await expect(page.locator(".sheet-page")).toHaveText("4 de 5 no filtro");
    await expect(page.locator(".comparison dd")).toHaveText(["B", "D"]);
    await page.getByRole("button", { name: "Questão 45 →", exact: true }).click();
    const title = page.getByRole("heading", { name: "Questão 45", exact: true });
    await expect(title).toBeFocused();
    await expect(title).toBeInViewport();
    expect(await title.evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(64);
    await expect(page.locator(".sheet-page")).toHaveText("5 de 5 no filtro");
  }
});

test("clicking the text marks the answer, hiding the key hides both sources and Space clears the mark", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/gabarito-2026?caderno=3103&q=37");
  await page.getByLabel("Ocultar gabarito").check();
  const article = page.getByRole("article", { name: "Questão 37" });
  const sources = article.locator(".source-tag");
  await expect(sources).toHaveCount(0);
  await expect(article.locator(".comparison,.is-answer")).toHaveCount(0);
  const option = article.getByRole("listitem").filter({ has: page.getByRole("button", { name: "Marcar alternativa D" }) });
  await option.locator("app-inline").click();
  const marked = article.getByRole("button", { name: "Limpar marcação da alternativa D" });
  await expect(marked).toHaveAttribute("aria-pressed", "true");
  await expect(sources).toHaveText(["Inep · preliminar", "Resolução do Caderno"]);
  await expect(article.locator(".score-rule")).toHaveText("Você marcou D. Pelo Inep, conta como erro.");
  await expect(page.getByRole("button", { name: /Marcar minha prova/ })).toContainText("0/1");
  await marked.press("Space");
  await expect(sources).toHaveCount(0);
  await expect(article.getByRole("button", { name: "Marcar alternativa D" })).toHaveAttribute("aria-pressed", "false");
  await article.getByRole("button", { name: "Marcar alternativa B" }).press("Enter");
  await expect(article.locator(".score-rule")).toHaveText("Você marcou B. Pelo Inep, conta como acerto.");
});

test("selecionar uma palavra ou a alternativa inteira preserva a marcação e o gabarito oculto", async ({ page }) => {
  await page.clock.install();
  await page.goto("/gabarito-2026?caderno=3103&q=37");
  await page.getByLabel("Ocultar gabarito").check();
  const article = page.getByRole("article", { name: "Questão 37" });
  const text = article.locator(".option-text app-inline").last();
  for (const clickCount of [2, 3]) {
    await text.click({ clickCount, position: { x: 30, y: 8 } });
    await page.clock.fastForward(500);
    expect(await page.evaluate(() => window.getSelection()?.toString().trim().length)).toBeGreaterThan(0);
    await expect(article.locator(".is-marked, .comparison")).toHaveCount(0);
  }
  await article.getByRole("button", { name: "Marcar alternativa B" }).click();
  await text.click({ clickCount: 3, position: { x: 30, y: 8 } });
  await page.clock.fastForward(500);
  await expect(article.locator(".is-marked .option-letter")).toHaveText("B");
});

test("em alternativas curtas a marca de resposta ocupa a própria linha", async ({ page }) => {
  await page.goto("/gabarito-2026?caderno=3103&q=20");
  const article = page.getByRole("article", { name: "Questão 20" });
  await article.getByRole("button", { name: "Marcar alternativa A" }).click();
  const mark = article.getByText("Sua resposta", { exact: true });
  await expect(mark).toBeVisible();
  await expect(mark).toHaveCSS("display", "block");
});

test("scrolling or copying code leaves the page and the answer unchanged", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/gabarito-2026?caderno=3103&q=42");
  const article = page.getByRole("article", { name: "Questão 42" });
  const code = article.locator(".option-text code").first();
  await code.evaluate(el => el.scrollIntoView({ behavior: "instant", block: "center" }));
  const box = await code.boundingBox();
  if (!box) throw new Error("Bloco de código ausente");
  await page.mouse.move(box.x + 18, box.y + 22);
  await page.mouse.down();
  await page.mouse.move(box.x + 102, box.y + 22, { steps: 8 });
  await page.mouse.up();
  expect(await page.evaluate(() => window.getSelection()?.toString().length)).toBeGreaterThan(0);
  await expect(article.locator('[aria-pressed="true"]')).toHaveCount(0);
  await code.press("ArrowRight");
  await expect(article).toBeVisible();
  await code.click();
  await expect(article.locator('[aria-pressed="true"]')).toHaveCount(1);
  expect(await noHorizontalScroll(page)).toBe(true);
});
