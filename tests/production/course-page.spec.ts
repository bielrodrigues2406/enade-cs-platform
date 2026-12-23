import "dotenv/config";
import { createHash } from "node:crypto";
import { Pool } from "pg";
import { test, expect, type Page } from "@playwright/test";
import { insertExam, insertOfficial, removeTestExams } from "../fixtures/official-questions";
import { startApiServer, type ApiServer } from "./api-server";
import { freeCoverHashes } from "./exam-covers";

// Página de curso (PORT-2) sobre o build otimizado e a CSP real: a estante só
// do curso, "Isso já caiu?" dentro dele, a troca de escopo que leva o assunto
// para a outra página, "Como é a prova." com as áreas que abrem o banco e a PND
// ainda sem provas. Provas TEST ONLY: ENADE 2091 e 2090 e POSCOMP 2090, cada
// uma com o hash de uma capa do manifesto. O servidor sobe depois do seed
// porque o catálogo público fica em cache por 60 s.
const PORT = 4314;
const ORIGIN = `http://localhost:${PORT}`;
const ENADE_YEARS = [2091, 2090];
const POSCOMP_YEAR = 2090;
/** Assunto que só cai no ENADE 2091 e no POSCOMP 2090. */
const TERM = "árvore";
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
let api: ApiServer | null = null;

async function removeSeed(client: { query: Pool["query"] }) {
  await client.query(
    `DELETE FROM practice_attempt WHERE id IN (
       SELECT i.attempt_id FROM practice_item i JOIN question_version v ON v.id=i.version_id
       JOIN source_document s ON s.id=v.exam_source_id
       WHERE s.title='TEST ONLY prova' AND s.year=ANY($1::int[]) AND s.exam_family_id IN ('ENADE','POSCOMP')
     )`, [ENADE_YEARS]);
  for (const year of ENADE_YEARS) await removeTestExams(client, "ENADE", year);
  await removeTestExams(client, "POSCOMP", POSCOMP_YEAR);
}

test.beforeAll(async () => {
  const covers = await freeCoverHashes(pool, ENADE_YEARS.length + 1);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await removeSeed(client);
    for (const [index, year] of ENADE_YEARS.entries()) {
      const exam = await insertExam(client, "ENADE", year, "computacao", "BACHARELADO", covers[index]);
      const subject = year === 2091 ? `uma ${TERM} binária de busca` : "um grafo dirigido";
      await insertOfficial(client, exam, 1, "Formação Geral", `TEST ONLY ${year}: questão 1 sobre leitura de um gráfico de barras.`);
      await insertOfficial(client, exam, 2, "Algoritmos", `TEST ONLY ${year}: questão 2 sobre ${subject}, longa o bastante para a lista.`);
      await insertOfficial(client, exam, 3, "Redes", `TEST ONLY ${year}: questão 3 sobre roteamento entre sub-redes.`);
    }
    const poscomp = await insertExam(client, "POSCOMP", POSCOMP_YEAR, "computacao", "POS_GRADUACAO", covers[ENADE_YEARS.length]);
    await insertOfficial(client, poscomp, 1, "Matemática", `TEST ONLY ${POSCOMP_YEAR}: questão 1 sobre a altura de uma ${TERM} AVL.`);
    await insertOfficial(client, poscomp, 2, "Matemática", `TEST ONLY ${POSCOMP_YEAR}: questão 2 sobre um determinante.`);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  api = await startApiServer(PORT, { EXAM_FAMILIES: "ENADE,PND,POSCOMP" });
});

test.afterAll(async () => {
  await api?.stop();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await removeSeed(client);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
});

/** Erros de CSP e exceções da página: os dois têm de ficar vazios. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /Content Security Policy/.test(message.text())) errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

const books = (page: Page) => page.locator(".vt-book");
const search = (page: Page) => page.getByRole("searchbox", { name: "Assunto" });
const examSection = (page: Page) => page.getByRole("region", { name: "Como é a prova." });

test("the course page presents the course, shelves only its exams and its areas open the bank", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(ORIGIN + "/enade/computacao");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ENADE Computação");
  await expect(page.locator(".in-kicker")).toHaveText("Bacharelado");
  await expect(page.locator(".in-lead")).toHaveText(/provas oficiais de \d{4} a \d{4}, com o gabarito do Inep\./);
  await expect(page).toHaveTitle("ENADE Computação: questões oficiais com gabarito · Caderno");

  // Só as provas do curso; o nome da prateleira não leva à própria página.
  await expect(books(page).filter({ has: page.locator("img") }).first()).toBeAttached();
  await expect(page.locator('.vt-book[data-path^="/poscomp"]')).toHaveCount(0);
  await expect(page.locator('.vt-book[data-path="/enade/computacao/2091-bacharelado"]')).toBeAttached();
  await expect(page.locator(".vt-shelf h3 a")).toHaveCount(0);

  // Formação Geral é da família (ENADE) e abre a lista; cada área leva ao banco filtrado.
  const areas = examSection(page).locator(".cx-areas button");
  await expect(areas.first()).toHaveText(/^Formação Geral/);
  await examSection(page).getByRole("button", { name: /^Algoritmos \d+ oficia/ }).click();
  await expect(page).toHaveURL(`${ORIGIN}/questoes?area=Algoritmos`);
  await expect(page.getByRole("heading", { name: "Banco de questões", exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("Isso já caiu? searches the course, and another scope carries the subject to its page", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(`${ORIGIN}/enade/computacao?q=${encodeURIComponent(TERM)}`);
  // O endereço com assunto chega na busca, já feita e com o foco nela.
  await expect(search(page)).toBeFocused();
  await expect(search(page)).toHaveValue(TERM);
  await expect(page.locator(".vt-book.is-hit")).toHaveCount(1);
  await expect(page.locator('.vt-book[data-path="/enade/computacao/2091-bacharelado"]')).toHaveClass(/is-hit/);

  // Teclado: da busca, a seta desce para a capa acesa e Enter abre a questão.
  await search(page).press("ArrowDown");
  await expect(page.locator(".vt-book.is-hit").first()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`${ORIGIN}/enade/computacao/2091-bacharelado/q2`);
  await page.goBack();
  await expect(search(page)).toHaveValue(TERM);

  await page.getByLabel("Onde buscar").selectOption("poscomp");
  await expect(page).toHaveURL(`${ORIGIN}/poscomp?q=%C3%A1rvore`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("POSCOMP");
  await expect(search(page)).toBeFocused();
  await expect(page.locator(".vt-book.is-hit")).toHaveCount(1);
  await expect(page.locator(`.vt-book[data-path="/poscomp/${POSCOMP_YEAR}"]`)).toHaveClass(/is-hit/);

  await page.getByLabel("Onde buscar").selectOption("");
  await expect(page).toHaveURL(`${ORIGIN}/?q=%C3%A1rvore`);
  await expect(page.locator(".in-kicker")).toHaveCount(0);
  await expect(page.locator(".vt-book.is-hit")).toHaveCount(2);
  expect(errors).toEqual([]);
});

test("the header Provas link leaves the course page for the index on the home page", async ({ page }) => {
  await page.goto(ORIGIN + "/poscomp");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("POSCOMP");
  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Provas" }).click();
  await expect(page).toHaveURL(`${ORIGIN}/#todas-as-provas`);
  const index = page.locator("#todas-as-provas");
  await expect(index).toBeFocused();
  await expect(index).toBeInViewport();
  await expect(page.locator(".in-kicker")).toHaveCount(0);
});

test("a course without published exams says they are on the way and offers no search", async ({ page }) => {
  const { tracks } = (await (await fetch(`${ORIGIN}/api/tracks`)).json()) as { tracks: { id: string; available: boolean }[] };
  test.skip(tracks.find((track) => track.id === "pnd-computacao")?.available !== false, "a PND já tem provas publicadas neste banco");
  const errors = watchErrors(page);
  await page.goto(ORIGIN + "/pnd/computacao");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("PND Computação");
  await expect(page.locator(".in-lead")).toHaveText(/^Questões oficiais em preparação\./);
  await expect(search(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Buscar um assunto" })).toHaveCount(0);
  // O formato da prova vale mesmo antes das questões; as áreas só com o banco.
  await expect(examSection(page)).toBeVisible();
  await expect(examSection(page).locator(".cx-areas")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("the course page reflows from 320 to 1440 px and nothing flies with reduced motion", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(ORIGIN + "/enade/computacao");
  await expect(examSection(page)).toBeVisible();
  await expect(page.locator(".vt-book.is-aloft")).toHaveCount(0);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight / 2));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `largura ${width}`).toBe(true);
    // No celular, o seletor de escopo desce para a linha de baixo e não espreme o campo.
    if (width < 560) expect((await search(page).boundingBox())?.width ?? 0, `campo em ${width}`).toBeGreaterThan(width * 0.6);
    await page.screenshot({ path: `test-results/production-course-${width}.png`, fullPage: true });
  }
  await context.close();
});

test("Com resolução usa a busca da API, acompanha a troca de curso e abre o item escolhido", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(`${ORIGIN}/enade/computacao?q=${encodeURIComponent(TERM)}`);
  const filter = page.getByRole("checkbox", { name: "Com resolução" });
  const links = page.getByRole("list", { name: "Questões encontradas" }).getByRole("link");
  await expect(links).toHaveCount(1);
  const response = page.waitForResponse((res) => {
    const url = new URL(res.url());
    return url.pathname === "/api/search" && url.searchParams.get("q") === TERM && url.searchParams.get("resolved") === "1";
  });
  await filter.press("Space");
  expect((await response).ok()).toBe(true);
  await expect(filter).toBeChecked();
  await page.getByLabel("Onde buscar").selectOption("");
  await expect(page).toHaveURL(`${ORIGIN}/?q=%C3%A1rvore&resolved=1`);
  await expect(filter).toBeChecked();
  await expect(links).toHaveCount(2);
  const poscomp = links.filter({ hasText: "POSCOMP" });
  await expect(poscomp).toHaveAttribute("href", `/poscomp/${POSCOMP_YEAR}/q1`);
  await poscomp.press("Enter");
  await expect(page).toHaveURL(`${ORIGIN}/poscomp/${POSCOMP_YEAR}/q1`);
  expect(errors).toEqual([]);
});

for (const action of ["focus", "press"]) {
  test(`slow course keeps the edition selected in the server preview by ${action}`, async ({ page }) => {
    const path = "/enade/computacao/2090-bacharelado";
    let release!: () => void;
    const ready = new Promise<void>((resolve) => { release = resolve; });
    await page.route("**/api/collection/index", async (route) => {
      await ready;
      await route.continue();
    });
    try {
      await page.goto(ORIGIN + "/enade/computacao", { waitUntil: "domcontentloaded" });
      const link = page.locator(`.pp-ledger a[href="${path}"]`);
      await link.focus();
      if (action === "press") {
        await link.hover();
        await page.mouse.down();
      }
      release();
      const book = page.locator(`.vt-book[data-path="${path}"]`);
      await expect(book).toBeAttached();
      if (action === "press") {
        await expect(link).toBeVisible();
        await page.mouse.up();
        await expect(page).toHaveURL(ORIGIN + path);
      } else {
        await expect(book).toBeFocused();
      }
    } finally {
      release();
    }
  });
}

test("the course title stays on screen while its code loads from the exam map", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ORIGIN + "/enade/computacao/2091-bacharelado");
  await expect(page.locator(".pe-map")).toBeVisible();
  let release!: () => void;
  const ready = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/*.js", async (route) => {
    await ready;
    await route.continue();
  });
  const title = page.locator(".course-name");
  try {
    await page.locator('.trail a[href="/enade/computacao"]').click();
    await expect(title).toBeInViewport();
    await expect(title).toHaveText("ENADE Computação");
  } finally {
    release();
  }
  await expect(books(page).first()).toBeVisible();
  await expect(title).toHaveText("ENADE Computação");
});

test("O atalho Todas as provas preserva a busca e encontra a questão de outra prova", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto(ORIGIN + "/questoes");
  const range = page.getByRole("group", { name: "Alcance da busca" });
  const all = range.getByRole("button", { name: "Todas as provas" });
  const search = page.getByLabel("Buscar questão");
  const current = () => page.evaluate(() => localStorage.getItem("cadernocc.track.v1"));
  await expect(range).toContainText("ENADE");
  const track = await current();
  const filters = page.getByRole("button", { name: "Filtros", exact: true });
  const before = await filters.boundingBox();
  await filters.press("Enter");
  await expect(page.getByLabel("Ano da prova")).toBeVisible();
  expect(await filters.boundingBox()).toEqual(before);
  await filters.press("Space");
  await expect(page.getByLabel("Ano da prova")).toBeHidden();
  await search.fill(TERM);
  await all.press("Enter");
  await expect(page.locator(".catalog-sources")).toContainText("ENADE 1 · POSCOMP 1");
  const announcement = page.locator(".list-heading").getByRole("status");
  await expect(announcement).toHaveText("2 questões. ENADE, 1. POSCOMP, 1.");
  await expect(all).toBeFocused();
  await expect(all).toHaveAttribute("aria-current", "true");
  await expect(search).toHaveValue(TERM);
  expect(new URL(page.url()).searchParams.get("tracks")).toBe("all");
  const choose = range.getByRole("button", { name: "Escolher provas" });
  await choose.click();
  const dialog = page.getByRole("dialog", { name: "Onde buscar?" });
  await expect(dialog.getByRole("checkbox", { checked: true })).toHaveCount(0);
  await dialog.getByRole("checkbox", { name: /ENADE/ }).check();
  await dialog.getByRole("button", { name: "Buscar na seleção" }).click();
  await expect(page.locator(".question-list .solve")).toHaveCount(1);
  await search.fill("determinante");
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Nenhuma questão nesta seleção" })).toBeVisible();
  await expect(announcement).toHaveText("Nenhuma questão nesta seleção.");
  await page.getByRole("button", { name: "Buscar em todas as provas", exact: true }).press("Enter");
  await expect(page.locator("#catalog-results")).toBeFocused();
  await expect(search).toHaveValue("determinante");
  await expect(page.locator(".question-list .edition-line")).toContainText("POSCOMP");
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Nenhuma questão nesta seleção" })).toBeVisible();
  await expect(search).toHaveValue("determinante");
  expect(await current()).toBe(track);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test("Banco combina provas, mantém a busca ao voltar e não troca a prova em estudo", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ORIGIN + "/questoes");
  const scope = page.getByRole("button", { name: /^Buscar em / });
  const dialog = page.getByRole("dialog", { name: "Onde buscar?" });
  const selection = () => page.evaluate(() => localStorage.getItem("cadernocc.track.v1"));
  await expect(scope).toContainText("ENADE");
  const before = await selection();
  await page.getByLabel("Buscar questão").fill(TERM);
  await scope.press("Enter");
  await dialog.getByRole("checkbox", { name: /POSCOMP/ }).check();
  await page.keyboard.press("Escape");
  await expect(scope).toBeFocused();
  await scope.click();
  const poscomp = dialog.getByRole("checkbox", { name: /POSCOMP/ });
  await expect(poscomp).not.toBeChecked();
  await poscomp.check();
  await dialog.getByRole("button", { name: "Buscar em 2 provas" }).click();
  await expect(page.locator(".catalog-sources")).toContainText("ENADE 1 · POSCOMP 1");
  const url = page.url();
  expect(new URL(url).searchParams.get("tracks")).toBe("enade-computacao,poscomp");
  await page.reload();
  await expect(page.locator(".question-list .edition-line")).toHaveCount(2);
  const last = page.locator(".question-list .solve").last();
  await last.press("Enter");
  await page.getByRole("button", { name: "Voltar ao banco" }).click();
  await expect(last).toBeFocused();
  await expect(page).toHaveURL(url);
  await expect(page.getByLabel("Buscar questão")).toHaveValue(TERM);
  await scope.click();
  await dialog.getByRole("button", { name: "Todas as provas" }).click();
  await expect(page).toHaveURL(/tracks=all/);
  expect(await selection()).toBe(before);
  await page.getByLabel("Buscar questão").fill("algoritmos");
  await page.getByLabel("Buscar questão").press("Enter");
  await page.getByRole("button", { name: "Só da área Algoritmos" }).click();
  await expect(page.locator("#catalog-results")).toBeFocused();
  await expect(page).toHaveURL(/area=Algoritmos/);
  await expect(page.getByRole("button", { name: /^Filtros/ })).toContainText("Algoritmos");
  const first = page.locator(".question-list .solve").first();
  await first.press("Enter");
  await page.getByRole("button", { name: "Voltar ao banco" }).click();
  await expect(first).toBeFocused();
  await expect(page.getByRole("button", { name: /^Filtros/ })).toHaveAttribute("aria-expanded", "false");
});

test("folhear entre provas no Banco preserva a escolha e os riscos da questão anterior", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ORIGIN + "/questoes?tracks=all&q=" + encodeURIComponent(TERM));
  await page.locator(".question-list .solve").first().press("Enter");
  const reader = page.locator("app-study-reader");
  const position = reader.locator(".resolution-position");
  const heading = reader.locator("h1");
  await expect(position).toContainText("1 de 2");
  await expect(heading).toBeFocused();
  await page.keyboard.press("Shift+b");
  await page.keyboard.press("a");
  await expect(reader.getByRole("button", { name: "Confirmar resposta" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(position).toContainText("2 de 2");
  await expect(heading).toBeFocused();
  await expect(reader.locator(".crossed, :checked")).toHaveCount(0);
  await page.keyboard.press("ArrowLeft");
  await expect(position).toContainText("1 de 2");
  await expect(heading).toBeFocused();
  await expect(reader.getByRole("radio").first()).toBeChecked();
  await expect(reader.getByRole("radio").nth(1)).toHaveAttribute("aria-description", "Riscada");
});

test("treino da busca mantém as duas provas na correção, na volta e ao refazer os erros", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = watchErrors(page);
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await page.goto(ORIGIN + "/questoes?tracks=all&q=" + encodeURIComponent(TERM));
  const trigger = button("Montar treino");
  await expect(trigger).toBeVisible();
  const more = page.getByRole("button", { name: /^Filtros/ });
  await more.press("Enter");
  const url = page.url();
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Ver sequência").press("Enter");
  await expect(dialog.getByRole("listitem")).toHaveText(["ENADE 2091 · Questão 2", "POSCOMP 2090 · Questão 1"]);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.click();
  await button("Começar com 2 questões").click();
  await expect(page.locator(".exam-bar-kicker")).toContainText("ENADE 2091");
  await button("Riscar alternativas").click();
  await page.getByRole("button", { name: /^Riscar alternativa A/ }).click();
  await button("Concluir riscos").click();
  await expect(page.locator(".practice-options input").first()).toHaveAttribute("aria-description", "Riscada");
  await page.locator(".practice-options input").last().check();
  await page.setViewportSize({ width: 390, height: 460 });
  await button("Próxima questão").click();
  await expect(page.locator("#practice-position")).toBeFocused();
  await expect.poll(() => page.evaluate(() => {
    const top = document.querySelector(".practice-step")!.getBoundingClientRect().top;
    return top - document.querySelector(".exam-bar")!.getBoundingClientRect().bottom;
  })).toBeGreaterThanOrEqual(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".exam-bar-kicker")).toContainText("POSCOMP 2090");
  const origin = page.locator(".question-origin a");
  await expect(origin).toHaveAccessibleName(/Prova oficial.*questão 1, página/);
  expect(await origin.evaluate(link => link.firstChild?.textContent?.trim())).toMatch(/^Q1 · p\. \d+$/);
  const last = page.locator(".practice-options input").last();
  await last.press("Space");
  await expect(page.locator(".practice-save-status")).toHaveText("Alterações salvas.");
  await expect(last).toBeChecked();
  await expect(last).toBeFocused();
  await button("Sair do treino").click();
  await button("Sair").click();
  await expect(page).toHaveURL(url);
  await expect(more).toHaveAttribute("aria-expanded", "true");
  await page.reload();
  await trigger.click();
  await button("Retomar treino").click();
  await expect(page.locator("#practice-position")).toHaveText("Questão 2 de 2");
  await expect(page.locator(".practice-options input").last()).toBeChecked();
  await page.reload();
  await expect(page.locator("#practice-position")).toHaveText("Questão 2 de 2");
  await page.locator(".practice-options input").last().check();
  await button("Revisar e finalizar").click();
  await button("Finalizar treino").click();
  const corrections = page.locator("app-catalog-review button");
  await expect(corrections).toHaveCount(2);
  await corrections.last().click();
  await expect(page.locator("#practice-position")).toHaveText("Questão 2 de 2");
  await button("Voltar ao resultado").click();
  await button("Voltar à busca").click();
  await expect(page).toHaveURL(url);
  await expect(page.getByLabel("Buscar questão")).toHaveValue(TERM);
  await page.goForward();
  await button("Refazer as erradas (2)").click();
  await expect(page.locator("#practice-position")).toHaveText("Questão 1 de 2");
  expect(errors).toEqual([]);
});

test("questões salvas viram uma lista por link, e quem recebe resolve na mesma ordem", async ({ page, browser }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = watchErrors(page);
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", {
    value: { writeText: async (text: string) => { document.documentElement.dataset.copied = text; } },
  }));
  const chosen = ["/enade/computacao/2091-bacharelado/q2", "/poscomp/2090/q1"];
  for (const path of chosen) {
    await page.goto(ORIGIN + path);
    await page.getByRole("button", { name: "Salvar questão" }).click();
  }
  await page.goto(ORIGIN + "/questoes");
  await page.getByRole("button", { name: /Questões salvas/ }).click();
  await page.getByRole("button", { name: "Compartilhar como lista" }).click();
  await expect(page.getByRole("heading", { name: "Lista de questões", level: 1 })).toBeVisible();
  const name = page.getByLabel("Nome da lista");
  await name.fill("Árvores & <b>aula 3</b>");
  await name.press("Enter");
  await expect(page.getByRole("button", { name: "Link copiado" })).toBeVisible();
  // O nome vem de outra pessoa: entra como texto, nunca como marcação.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Árvores & <b>aula 3</b>");
  const link = await page.locator("html").getAttribute("data-copied");
  expect(link).toMatch(/\/lista#t=.+&q=enade\/computacao\/2091-bacharelado:2;poscomp\/2090:1$/);

  const guest = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  try {
    const visitor = await guest.newPage();
    const visitorErrors = watchErrors(visitor);
    const sent: string[] = [];
    visitor.on("request", (request) => sent.push(request.url() + (request.postData() ?? "")));
    await visitor.goto(link! + ",99");
    await expect(visitor.getByText("Uma questão deste link não está mais publicada.")).toBeVisible();
    const items = visitor.getByRole("list", { name: "Questões da lista" }).getByRole("link");
    expect(await items.evaluateAll((links) => links.map((item) => item.getAttribute("href")))).toEqual(chosen);
    await visitor.getByRole("button", { name: "Resolver a lista" }).click();
    await expect(visitor.locator("#practice-position")).toHaveText("Questão 1 de 2");
    await expect(visitor.locator(".exam-bar-kicker")).toContainText("ENADE 2091");
    // O nome dado à lista não sai do navegador.
    expect(sent.filter((request) => decodeURIComponent(request).includes("aula 3"))).toEqual([]);
    await visitor.goBack();
    await expect(visitor).toHaveURL(link! + ",99");
    await visitor.getByRole("button", { name: "Resolver a lista" }).click();
    await expect(visitor.getByRole("alert")).toContainText("Você já tem um treino em andamento.");
    await visitor.getByRole("button", { name: "Ver treino em andamento" }).click();
    await expect(visitor).toHaveURL(/\/treino/);
    expect(visitorErrors).toEqual([]);
  } finally {
    await guest.close();
  }
  await page.goto(ORIGIN + "/lista#q=nada");
  await expect(page.getByRole("button", { name: "Escolher questões" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("treino da busca aceita setas e permite tentar de novo se a seleção falhar", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.route("**/api/catalog/practice?*", route => route.fulfill({ status: 503 }), { times: 1 });
  await page.goto(ORIGIN + "/questoes?tracks=all&q=TEST+ONLY");
  const sheet = page.locator("app-catalog-practice");
  await sheet.getByRole("button", { name: "Montar treino" }).click();
  await sheet.getByRole("button", { name: "Atualizar seleção" }).click();
  await sheet.getByRole("radio", { name: "5", exact: true }).press("ArrowLeft");
  await expect(sheet.getByRole("button", { name: "Começar com 3 questões" })).toBeVisible();
  await expect(sheet.getByRole("radio", { name: "3", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(sheet.getByRole("button", { name: "Montar treino" })).toBeFocused();
});

test("disciplinas abrem o Banco global pelo início, refinam por área e sobrevivem ao histórico", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto(ORIGIN);
  const trigger = page.getByRole("button", { name: "Disciplinas", exact: true });
  const dialog = page.getByRole("dialog");
  await trigger.press("Enter");
  await expect(dialog.getByRole("button", { name: /Computação/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  // Verifique a reabertura no mesmo turno do clique, antes de a API devolver a nova lista.
  const previousListVisible = await trigger.evaluate(button => {
    (button as HTMLButtonElement).click();
    return !!document.querySelector("app-discipline-index dialog[open] summary");
  });
  expect(previousListVisible).toBe(false);
  await dialog.getByText(/Ver .* áreas de Computação/).press("Enter");
  await dialog.getByRole("button", { name: /Algoritmos/ }).press("Enter");
  await expect(page).toHaveURL(/tracks=all&discipline=computacao&area=Algoritmos/);
  await expect(page.getByRole("button", { name: /^Filtros/ })).toContainText("Algoritmos");
  const count = page.locator("#catalog-results");
  await expect(count).toContainText(/questões/);
  await page.getByRole("button", { name: "Computação", exact: true }).click();
  await dialog.getByRole("button", { name: /Matemática/ }).click();
  await expect(page).toHaveURL(/discipline=matematica$/);
  await page.reload();
  await page.getByRole("button", { name: "Montar treino" }).click();
  await expect(dialog.getByRole("heading")).toHaveText("Matemática");
  await expect(dialog).toContainText("POSCOMP");
  await page.keyboard.press("Escape");
  await page.goBack();
  await expect(page.getByRole("button", { name: /^Filtros/ })).toContainText("Algoritmos");
  await expect(page.getByRole("button", { name: "Computação", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test("a busca sugere a disciplina sem trocar a prova e o índice recupera falhas", async ({ page }) => {
  await page.goto(ORIGIN + "/questoes?q=computacao");
  const suggestion = page.getByRole("button", { name: /Computação em todas as provas/ });
  await expect(suggestion).toBeVisible();
  await expect(page.getByText("Nenhuma questão nesta seleção")).toHaveCount(0);
  await suggestion.click();
  await expect(page).toHaveURL(/tracks=all&discipline=computacao$/);
  await expect(page.getByLabel("Buscar questão")).toHaveValue("");
  await page.route("**/api/catalog/disciplines", route => route.fulfill({ status: 503 }), { times: 1 });
  await page.getByRole("button", { name: "Computação", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("alert")).toContainText("Não foi possível");
  await dialog.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(dialog.getByRole("button", { name: /Matemática/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.route("**/api/catalog/disciplines", route => route.fulfill({ json: [] }));
  await page.getByRole("button", { name: "Computação", exact: true }).click();
  await expect(dialog.getByRole("status")).toContainText("Ainda não há");
});

test("questões por ano começam pela prova recente e a maior barra corresponde à maior contagem", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // Na massa de teste os dois anos têm o mesmo peso. Aumente só a contagem do mais antigo.
  await page.route("**/api/catalog?*discipline=formacao-geral*", async route => {
    const response = await route.fetch();
    const data = await response.json();
    const earlier = data.overview.distribution.find((row: { year: number }) => row.year === 2090);
    earlier.count = 4;
    await route.fulfill({ response, json: data });
  }, { times: 1 });
  await page.goto(ORIGIN + "/questoes?tracks=all&discipline=formacao-geral");
  const rows = page.locator("app-discipline-page .frequency .row");
  await expect(rows).toHaveText([/^2091 /, /^2090 /]);
  expect(await rows.locator(".rule span").evaluateAll(bars => bars.map(bar => (bar as HTMLElement).style.width))).toEqual(["25%", "100%"]);
  await rows.first().press("Enter");
  await expect(page).toHaveURL(/discipline=formacao-geral&year=2091$/);
  await expect(page.locator("#year")).toHaveValue("2091");
});

test("disciplina abre a área, volta pelo histórico e leva o foco à busca", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 320, height: 700 });
  const address = ORIGIN + "/questoes?tracks=all&discipline=computacao";
  await page.goto(address);
  const panel = page.locator("app-discipline-page");
  await expect(panel.getByRole("heading", { level: 1 })).toHaveText("Computação");
  await expect(page).toHaveTitle("Computação · Caderno");
  const row = panel.getByRole("button", { name: /^Algoritmos / });
  await row.press("Enter");
  await expect(page).toHaveURL(/discipline=computacao&area=Algoritmos$/);
  await expect(panel).toHaveCount(0);
  await page.goBack();
  await expect(row).toBeVisible();
  await panel.getByRole("button", { name: "Buscar nesta disciplina" }).click();
  await expect(page.locator("#search")).toBeFocused();
  await expect(page.locator("#catalog-results")).toContainText("questões");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  expect(errors).toEqual([]);
});

test("uma revisão vencida abre em branco e a volta à disciplina compara primeira e última escolha", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ORIGIN + "/questoes?tracks=all&discipline=computacao");
  const panel = page.locator("app-discipline-page");
  await expect(panel.locator(".start")).toHaveText(/Resolver questão/);
  const session = (await page.context().cookies()).find(c => c.name === "enade_session")!;
  const hash = createHash("sha256").update(session.value).digest("hex");
  const seed = await pool.query(
    `INSERT INTO answer_event(owner_id,version_id,option_id,correct,origin,answered_at)
     SELECT b.identity_id,v.id,o.id,false,'STUDY',now()-interval '25 hours'
     FROM browser_session b CROSS JOIN question_version v JOIN question_option o ON o.question_id=v.id
     WHERE b.token_hash=$1 AND v.prompt LIKE 'TEST ONLY 2091: questão 2 sobre uma árvore%'
       AND o.id<>v.correct_option_id LIMIT 1`, [hash]);
  expect(seed.rowCount).toBe(1);
  await page.reload();
  await panel.getByRole("button", { name: "Refazer questão" }).press("Enter");
  await expect(page.getByRole("radio").first()).toBeVisible();
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Confirmar resposta" }).click();
  await page.locator(".dock").getByRole("button", { name: "Voltar para Computação" }).click();
  await expect(panel.locator(".start")).toContainText("Resolver questão");
  await panel.locator(".history summary").press("Enter");
  await expect(panel.locator(".history li")).toContainText("Acertou ao refazer");
  await expect(panel.locator(".letters")).toHaveText(/B.*→.*A/);
  await expect(panel.locator(".note")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("girar a tela durante a abertura de uma capa mantém o mapa sem erro de transição", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ORIGIN + "/enade/computacao");
  const book = books(page).filter({ has: page.locator("img") }).first();
  await book.scrollIntoViewIfNeeded();
  await book.locator("img").evaluate((cover: HTMLImageElement) => cover.decode());
  const path = await book.getAttribute("href");
  let release!: () => void;
  const wait = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/tracks/*/editions/*", async route => {
    await wait;
    await route.continue();
  }, { times: 1 });
  await book.click();
  await expect(page).toHaveURL(ORIGIN + path);
  await page.setViewportSize({ width: 844, height: 390 });
  release();
  await expect(page.locator(".pe-intro h1")).toBeVisible();
  await expect(page.locator(".opening-cover")).toHaveCount(0);
  expect(errors).toEqual([]);
});
