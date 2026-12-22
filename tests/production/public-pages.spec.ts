import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import { Pool } from "pg";
import { test, expect, type Page } from "@playwright/test";
import { insertExam, insertOfficial, removeTestExams } from "../fixtures/official-questions";
import { startApiServer, type ApiServer } from "./api-server";

// Páginas públicas de edição e de questão (ADR-019) sobre o build otimizado e
// a CSP real: a prévia do servidor se lê sem JavaScript e dá lugar à aplicação
// quando a mesma página está desenhada. Dados TEST ONLY de uma edição ENADE
// fictícia; o servidor sobe depois do seed porque o catálogo público fica em
// cache por 60 s.
const PORT = 4312;
const ORIGIN = `http://localhost:${PORT}`;
const YEAR = 2098;
const TRACK = { path: "/enade/computacao", name: "ENADE Computação" };
const EDITION = `${TRACK.path}/${YEAR}-bacharelado`;
const LABEL = `ENADE Computação ${YEAR} · Bacharelado`;
const TITLES = {
  edition: `${LABEL}: prova oficial com gabarito · Caderno`,
  question: (number: number) => `${LABEL} · Questão ${number} · Caderno`,
  missing: "Página não encontrada · Caderno",
};
const TOPICS = ["Redes de computadores", "Algoritmos", "Banco de dados"];
const batch = `TEST ONLY public-pages ${randomUUID()}`;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const sessionOwners = new Set<string>();
let api: ApiServer | null = null;

test.beforeAll(async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await removeTestExams(client, "ENADE", YEAR);
    const exam = await insertExam(client, "ENADE", YEAR, "computacao", "BACHARELADO");
    for (const [index, topic] of TOPICS.entries()) {
      const prompt = `${batch}: enunciado da questão ${index + 1}, longo o bastante para a linha da lista.`;
      await insertOfficial(client, exam, index + 1, topic, prompt);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  api = await startApiServer(PORT, { EXAM_FAMILIES: "ENADE,PND" });
});

test.afterEach(async ({ context }) => {
  const cookie = (await context.cookies()).find((row) => row.name === "enade_session");
  if (!cookie) return;
  const hash = createHash("sha256").update(cookie.value).digest("hex");
  const row = (await pool.query("SELECT identity_id FROM browser_session WHERE token_hash=$1", [hash])).rows[0];
  if (row) sessionOwners.add(row.identity_id);
});

test.afterAll(async () => {
  await api?.stop();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await removeTestExams(client, "ENADE", YEAR);
    const owners = [...sessionOwners];
    if (owners.length) {
      await client.query("DELETE FROM browser_session WHERE identity_id=ANY($1::uuid[])", [owners]);
      await client.query("DELETE FROM account WHERE identity_id=ANY($1::uuid[]) AND email LIKE 'recap-%@example.invalid'", [owners]);
      await client.query(
        "DELETE FROM study_identity WHERE id=ANY($1::uuid[]) AND NOT EXISTS(SELECT 1 FROM account a WHERE a.identity_id=study_identity.id)",
        [owners],
      );
    }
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

/** Soma dos deslocamentos de layout sem interação, como o CLS. */
async function watchLayoutShift(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __cls: number };
    w.__cls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as Array<PerformanceEntry & { hadRecentInput?: boolean; value?: number }>) {
        if (!entry.hadRecentInput && typeof entry.value === "number") w.__cls += entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
}

const layoutShift = (page: Page) => page.evaluate(() => (window as unknown as { __cls: number }).__cls);

/** A aplicação tomou o lugar da prévia do servidor. */
async function expectApp(page: Page) {
  await expect(page.locator("#page-preview")).toHaveCount(0);
  await expect(page.locator("app-root")).not.toHaveAttribute("hidden");
}

async function expectNoOverflow(page: Page, label: string) {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 840 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    expect(overflow, `horizontal overflow on ${label} at ${width}px`).toBe(false);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
}

/** Marca a janela: se a navegação recarregar a página, a marca some. */
const markWindow = (page: Page) => page.evaluate(() => ((window as unknown as { __kept: boolean }).__kept = true));
const windowKept = (page: Page) => page.evaluate(() => (window as unknown as { __kept?: boolean }).__kept === true);

test("edition: the server preview reads without JavaScript, then the app takes its place under the real CSP", async ({ browser, page }) => {
  test.setTimeout(60_000);
  const raw = await fetch(ORIGIN + EDITION);
  expect(raw.status).toBe(200);
  const html = await raw.text();
  expect(html).toContain(`<title>${TITLES.edition}</title>`);
  expect(html).toContain(`<link rel="canonical" href="${ORIGIN}${EDITION}" />`);
  expect(html).toMatch(/<app-root[^>]* hidden><\/app-root>/);

  // Sem JavaScript, como um leitor ou um robô: a prévia é a página, com o estilo do Caderno.
  const readerContext = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const reader = await readerContext.newPage();
  await reader.goto(ORIGIN + EDITION);
  const preview = reader.locator("#page-preview");
  await expect(preview.getByRole("heading", { level: 1, name: LABEL })).toBeVisible();
  await expect(preview.getByRole("link", { name: /^Questão 1\b/ })).toHaveAttribute("href", `${EDITION}/q1`);
  await expect(reader.locator("app-root")).toBeHidden();
  await expect(preview.getByRole("link", { name: "Começar na questão 01 →" })).toHaveAttribute("href", `${EDITION}/q1`);
  await preview.getByText("Ver assuntos e enunciados").click();
  await expect(preview.locator(".pp-topics .pp-note").first()).toBeVisible();
  expect(await reader.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await reader.screenshot({ path: "test-results/public-edition-preview-390.png", fullPage: true });
  await readerContext.close();

  // Com JavaScript: a aplicação aparece já com a edição, sem salto de layout.
  const errors = watchErrors(page);
  await watchLayoutShift(page);
  await page.goto(ORIGIN + EDITION, { waitUntil: "networkidle" });
  await expectApp(page);
  await expect(page.getByRole("heading", { level: 1, name: LABEL })).toBeVisible();
  await expect(page).toHaveTitle(TITLES.edition);
  const trail = page.getByRole("navigation", { name: "Você está em" });
  await expect(trail.getByRole("link", { name: TRACK.name })).toHaveAttribute("href", TRACK.path);
  await expect(trail.getByText(`${YEAR} · Bacharelado`)).toHaveAttribute("aria-current", "page");
  await expect(page.locator(".pe-questions")).toHaveCount(0);
  const subjects = page.getByRole("button", { name: "Assuntos", exact: true });
  await subjects.press("Enter");
  await expect(subjects).toBeFocused();
  await expect(subjects).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".pe-map")).toHaveCount(0);
  const list = page.locator(".pe-questions");
  await expect(list.getByRole("link")).toHaveCount(TOPICS.length);
  await expect(list.getByRole("link").first()).toContainText(TOPICS[0]);
  await page.getByText("Documentos oficiais", { exact: true }).click();
  await expect(page.getByRole("link", { name: "Gabarito publicado (PDF)" })).toBeVisible();
  expect(await layoutShift(page), "CLS on the edition page").toBeLessThan(0.1);
  await expectNoOverflow(page, EDITION);
  await page.screenshot({ path: "test-results/public-edition-1440.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("trocar a escolha e falhar ao enviar mantém a tentativa sem pistas até a confirmação", async ({ page }) => {
  const endpoint = "**/api/questions/*/answer";
  let release!: () => void;
  const stalled = new Promise<void>(resolve => { release = resolve; });
  await page.route(endpoint, async route => {
    await stalled;
    await route.fulfill({ status: 503, json: {} });
  }, { times: 1 });

  await page.goto(ORIGIN + EDITION + "/q1");
  await page.getByRole("radio", { name: "TEST ONLY A" }).check();
  const choice = page.getByRole("radio", { name: "TEST ONLY B" });
  await choice.check();
  const confirm = page.getByRole("button", { name: "Confirmar resposta" });
  const key = page.locator("app-public-question, app-study-reader").getByText(/gabarito/i);
  const result = page.getByRole("region", { name: "Resultado da resposta" });
  const sending = page.waitForRequest(endpoint);
  try {
    await confirm.click();
    await sending;
    await expect(key).toHaveCount(0);
    await expect(result).toHaveCount(0);
  } finally {
    release();
  }

  await expect(page.getByRole("alert")).toContainText("temporariamente indisponível");
  await expect(choice).toBeChecked();
  await expect(key).toHaveCount(0);
  await expect(result).toHaveCount(0);
  await confirm.click();
  await expect(result).toBeVisible();
  await expect(result).toContainText("Você marcou B. O gabarito é A.");
});

test("question: only confirmation reveals the official key and the next question hides it again", async ({ page }) => {
  test.setTimeout(60_000);
  const errors = watchErrors(page);
  await page.goto(ORIGIN + EDITION, { waitUntil: "networkidle" });
  await expectApp(page);
  await markWindow(page);

  await page.getByRole("link", { name: "Começar na questão 01" }).click();
  await expect(page).toHaveURL(`${ORIGIN}${EDITION}/q1`);
  await expect(page.getByRole("heading", { level: 1, name: "Questão 1" })).toBeVisible();
  await expect(page).toHaveTitle(TITLES.question(1));
  await expect(page.getByText(`1 de ${TOPICS.length} nesta prova`)).toBeVisible();

  const key = page.locator("app-public-question, app-study-reader").getByText(/gabarito/i);
  await expect(key).toHaveCount(0);
  await page.getByRole("radio", { name: "TEST ONLY B" }).check();
  await expect(key).toHaveCount(0);
  await page.getByRole("button", { name: "Confirmar resposta" }).click();
  const feedback = page.getByRole("region", { name: "Resultado da resposta" });
  await expect(feedback).toBeVisible();
  await expect(feedback.getByText("Você marcou B. O gabarito é A.", { exact: true })).toBeAttached();
  await expect(feedback.locator(".letters small")).toContainText(["Gabarito", "Marquei"]);
  await expect(page.getByRole("link", { name: /^Gabarito publicado:/ })).toBeVisible();

  await expect(page.locator(".pq-pager a[rel=next]")).toHaveCount(0);
  // "Próxima questão" segue a prova, não o banco.
  await page.getByRole("button", { name: "Próxima questão: TEST ONLY questão 2" }).click();
  await expect(page).toHaveURL(`${ORIGIN}${EDITION}/q2`);
  await expect(page.getByRole("heading", { level: 1, name: "Questão 2" })).toBeVisible();
  await expect(page).toHaveTitle(TITLES.question(2));
  await expect(key).toHaveCount(0);

  // Paginação, voltar do navegador e volta para a edição, sem recarregar.
  const pager = page.getByRole("navigation", { name: "Questões desta prova" });
  await pager.getByRole("link", { name: /Questão 3/ }).click();
  await expect(page).toHaveURL(`${ORIGIN}${EDITION}/q3`);
  await expect(pager.getByRole("link", { name: /Questão 3/ })).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(`${ORIGIN}${EDITION}/q2`);
  await expect(page.getByRole("heading", { level: 1, name: "Questão 2" })).toBeVisible();
  await page.getByRole("navigation", { name: "Você está em" }).getByRole("link", { name: `${YEAR} · Bacharelado` }).click();
  await expect(page).toHaveURL(ORIGIN + EDITION);
  await expect(page.getByRole("heading", { level: 1, name: LABEL })).toBeVisible();
  await expect(page).toHaveTitle(TITLES.edition);
  expect(await windowKept(page), "links followed inside the app").toBe(true);

  // De volta à questão já respondida: a correção continua, e o aviso de novidades
  // (que abre para quem já estudou) não cobre a questão.
  await page.goto(`${ORIGIN}${EDITION}/q1`, { waitUntil: "networkidle" });
  await expectApp(page);
  await expect(page.getByRole("region", { name: "Resultado da resposta" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Fechar aviso de novidades" })).toHaveCount(0);
  await expectNoOverflow(page, `${EDITION}/q1`);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "test-results/public-question-answered-390.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("question opened directly: the preview carries the prompt without the key or explanation", async ({ browser, page }) => {
  const html = await (await fetch(`${ORIGIN}${EDITION}/q3`)).text();
  expect(html).toContain(`<title>${TITLES.question(3)}</title>`);
  expect(html).not.toContain("Ver o gabarito oficial");
  expect(html).not.toContain("TEST ONLY explicação");
  expect(html).not.toContain("TEST ONLY comentário");

  const readerContext = await browser.newContext({ javaScriptEnabled: false });
  const reader = await readerContext.newPage();
  await reader.goto(`${ORIGIN}${EDITION}/q3`);
  await expect(reader.getByRole("heading", { level: 1, name: "Questão 3", exact: true })).toBeVisible();
  await expect(reader.getByText("TEST ONLY B")).toBeVisible();
  await expect(reader.getByText(/gabarito/i)).toHaveCount(0);
  await readerContext.close();

  const errors = watchErrors(page);
  await watchLayoutShift(page);
  await page.goto(`${ORIGIN}${EDITION}/q3`, { waitUntil: "networkidle" });
  await expectApp(page);
  await expect(page.getByRole("heading", { level: 1, name: "Questão 3" })).toBeVisible();
  await expect(page).toHaveTitle(TITLES.question(3));
  await expect(page.getByRole("navigation", { name: "Questões desta prova" }).getByRole("link", { name: /Questão 2/ })).toBeVisible();
  expect(await layoutShift(page), "CLS on a question page").toBeLessThan(0.1);
  expect(errors).toEqual([]);
});

test("an address under the track that is not a page answers 404 and leads back to the track", async ({ page }) => {
  for (const missing of [`${EDITION}/q99`, `${TRACK.path}/${YEAR}-licenciatura`, `${EDITION}/q1/extra`]) {
    const raw = await fetch(ORIGIN + missing);
    expect(raw.status, missing).toBe(404);
    expect(await raw.text(), missing).toContain('<meta name="robots" content="noindex" />');
  }

  const errors = watchErrors(page);
  await page.goto(`${ORIGIN}${EDITION}/q99`, { waitUntil: "networkidle" });
  await expectApp(page);
  await expect(page.getByRole("heading", { level: 1, name: "Página não encontrada" })).toBeVisible();
  await expect(page).toHaveTitle(TITLES.missing);
  await markWindow(page);
  await page.getByRole("link", { name: `Ver as provas de ${TRACK.name}` }).click();
  await expect(page).toHaveURL(ORIGIN + TRACK.path);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(TRACK.name);
  expect(await windowKept(page)).toBe(true);
  expect(errors).toEqual([]);
});

test("when the API cannot open a session, the server preview and its title stay", async ({ page }) => {
  await page.route("**/api/session", (route) => route.abort());
  const failed = page.waitForEvent("requestfailed", (request) => request.url().endsWith("/api/session"));
  await page.goto(ORIGIN + EDITION);
  await failed;
  await page.waitForTimeout(500);
  await expect(page.locator("#page-preview").getByRole("heading", { level: 1, name: LABEL })).toBeVisible();
  await expect(page.locator("app-root")).toBeHidden();
  await expect(page).toHaveTitle(TITLES.edition);
});

test("o resultado mostra um total e reabre a correção sem outra tentativa", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ORIGIN + EDITION + "/q2");
  const answer = async (index: number) => {
    const choice = page.getByRole("radio").nth(index);
    await choice.focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("Enter");
    await expect(page.locator(".verdict")).toBeFocused();
  };
  const verdict = page.locator(".summary .verdict");
  for (const index of [1, 0]) {
    await answer(index);
    await expect(verdict).toHaveText(index ? "✕ Você errou." : "✓ Você acertou.");
    await expect(verdict).toHaveAccessibleName(index ? "Você errou." : "Você acertou.");
    await expect(verdict).toBeInViewport({ ratio: 1 });
    const letters = await page.locator(".summary .letters").boundingBox();
    const line = await verdict.boundingBox();
    expect(line!.y + line!.height).toBeLessThanOrEqual(letters!.y);
    if (index) await page.getByRole("button", { name: /Próxima questão/ }).click();
  }
  await page.getByRole("button", { name: "Ver resultado" }).click();
  const totals = page.locator(".totals strong");
  await expect(totals).toHaveText(["1 de 2"]);
  await expect(page.getByRole("button", { name: /Refazer/ })).toHaveCount(0);
  await page.getByRole("button", { name: /Ver correção da questão 2/ }).click();
  await expect(page).toHaveURL(ORIGIN + EDITION + "/q2");
  await expect(page.locator(".verdict")).toHaveAccessibleName("Você errou.");
  await expect(page.locator(".letters small")).toHaveText(["Gabarito", "Marquei"]);
  await expect(page.getByRole("radio")).toHaveCount(0);
  await page.getByRole("button", { name: "Ver resultado" }).click();
  await expect(totals).toHaveText(["1 de 2"]);
  await expect(page.locator("app-study-result li")).toHaveCount(2);
});

test("marcação por ID da versão sobrevive ao reload e pode ser removida nas salvas", async ({ page }) => {
  await page.goto(ORIGIN + EDITION + "/q1");
  const save = page.getByRole("button", { name: "Salvar questão" });
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await page.goto(ORIGIN + "/questoes");
  await page.getByRole("button", { name: /Questões salvas/ }).click();
  const dialog = page.getByRole("dialog", { name: "Questões salvas" });
  await expect(dialog.getByRole("link")).toHaveAttribute("href", EDITION + "/q1");
  await dialog.getByRole("button", { name: /Remover das salvas/ }).click();
  await expect(dialog.getByRole("link")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("o mapa poupa o recorte grande e o clique baixa a imagem junto com a sessão", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const crops = [1, 2].map(i => "/api/question-images/" + String(i).repeat(64) + ".webp");
  const requests: string[] = [];
  page.on("request", request => requests.push(new URL(request.url()).pathname));
  const image = (index: number) => [{ url: crops[index], width: 32, height: 32, page: index + 1, byteSize: 256 * 1024 }];
  let releaseSession!: () => void;
  const session = new Promise<void>(resolve => releaseSession = resolve);
  let releaseCrop!: () => void;
  const crop = new Promise<void>(resolve => releaseCrop = resolve);
  await page.route("**/editions/*/questions/*", async route => {
    const response = await route.fetch();
    const data = await response.json();
    await route.fulfill({ response, json: { ...data, presentation: "IMAGE", images: image(data.number - 1) } });
  });
  let opened = 0;
  await page.route("**/api/questions/*", async route => {
    const index = opened++;
    if (!index) await session;
    const response = await route.fetch();
    const data = await response.json();
    await route.fulfill({ response, json: { ...data, presentation: "IMAGE", images: image(index) } });
  });
  await page.route("**/api/question-images/*", async route => {
    if (route.request().url().endsWith(crops[1])) await crop;
    await route.fulfill({ path: "apps/web/public/icons/favicon-32.png", contentType: "image/png" });
  });
  try {
    await page.goto(ORIGIN + EDITION, { waitUntil: "networkidle" });
    await expect.poll(() => requests.some(path => path.endsWith("/questions/1"))).toBe(true);
    expect(requests).not.toContain(crops[0]);
    expect(opened).toBe(0);
    await page.locator(".pe-start").click();
    await expect.poll(() => requests.includes(crops[0])).toBe(true);
    expect(requests.filter(path => path.endsWith("/questions/1"))).toHaveLength(1);
    releaseSession();
    await expect(page.getByRole("heading", { name: "Questão 1", exact: true })).toBeVisible();
    await expect.poll(() => requests.includes(crops[1])).toBe(true);
    expect(opened).toBe(1);
    expect(requests.some(path => path.endsWith("/questions/3"))).toBe(false);
    await page.getByRole("radio").first().check();
    await page.keyboard.press("Enter");
    await expect.poll(() => opened).toBe(2);
    await page.getByRole("button", { name: /Próxima questão/ }).click();
    await expect(page.locator(".dock button")).toHaveText("Abrindo…");
    await expect(page.locator(".verdict")).toBeVisible();
    expect(requests.filter(path => path.endsWith("/questions/2"))).toHaveLength(1);
    releaseCrop();
    await expect(page.getByRole("heading", { name: "Questão 2", exact: true })).toBeFocused();
    expect(await page.locator(".question-images img").first().evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(32);
    expect(opened).toBe(2);
  } finally {
    releaseSession();
    releaseCrop();
  }
});

test("a próxima questão abre mesmo com o recorte travado e reserva o espaço da imagem", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const path = "/api/tracks/enade-computacao/editions/" + YEAR + "-bacharelado/questions/2";
  const { versionId } = await (await page.request.get(ORIGIN + path)).json();
  const session = ORIGIN + "/api/questions/" + versionId;
  const url = "/api/question-images/" + "b".repeat(64) + ".webp";
  const images = [{ url, width: 32, height: 32, page: 2 }];
  for (const endpoint of [ORIGIN + path, session]) {
    await page.route(endpoint, async route => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...await response.json(), presentation: "IMAGE", images } });
    });
  }
  let release!: () => void;
  const blocked = new Promise<void>(resolve => release = resolve);
  const requested = page.waitForRequest(ORIGIN + url);
  await page.route(ORIGIN + url, async route => {
    await blocked;
    await route.fulfill({ path: "apps/web/public/icons/favicon-32.png", contentType: "image/png" });
  });
  try {
    await page.goto(ORIGIN + EDITION + "/q1", { waitUntil: "domcontentloaded" });
    await requested;
    const ready = page.waitForResponse(session);
    await page.getByRole("radio").first().check();
    await page.keyboard.press("Enter");
    await ready;
    await page.getByRole("button", { name: /Próxima questão/ }).click();
    // 800 ms de espera máxima pelo recorte, com margem para renderizar e mover o foco na CI.
    await expect(page.getByRole("heading", { name: "Questão 2", exact: true })).toBeFocused({ timeout: 1300 });
    const image = page.locator(".question-images img").first();
    const notice = page.locator(".question-images [role=status]");
    await expect(notice.locator(".original-loading")).toBeVisible();
    await expect(notice).toHaveText("Questão 2. Carregando original…");
    await expect(image).toHaveJSProperty("complete", false);
    const height = await image.evaluate(img => img.clientHeight);
    expect(height).toBeGreaterThan(0);
    release();
    await expect(image).toHaveJSProperty("naturalWidth", 32);
    await expect(notice).toBeEmpty();
    await expect(notice.locator(".original-loading")).toHaveCount(0);
    expect(await image.evaluate(img => img.clientHeight)).toBe(height);
  } finally {
    release();
  }
});

test("o mapa antecipa um recorte pequeno sem consultar a sessão nem abrir o leitor", async ({ page }) => {
  const url = "/api/question-images/" + "a".repeat(64) + ".webp";
  const requests: string[] = [];
  page.on("request", request => requests.push(new URL(request.url()).pathname));
  await page.route("**/api/tracks/enade-computacao/editions/*", async route => {
    const response = await route.fetch();
    const firstImage = { url, byteSize: 8192 };
    await route.fulfill({ response, json: { ...await response.json(), firstImage } });
  });
  // A imagem deve chegar mesmo se a consulta da primeira questão falhar.
  await page.route("**/editions/*/questions/1", route => route.fulfill({ status: 503, json: {} }));
  await page.route("**" + url, route => route.fulfill({ path: "apps/web/public/icons/favicon-32.png" }));
  await page.goto(ORIGIN + EDITION);
  await expect.poll(() => requests.includes(url)).toBe(true);
  expect(requests.some(path => path.startsWith("/api/questions/"))).toBe(false);
  await expect(page.locator(".pe-start")).toBeVisible();
  await expect(page.locator("app-study-reader")).toHaveCount(0);
});

test("economia de dados só busca a próxima questão ao navegar", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true } }));
  const requests: string[] = [];
  page.on("request", request => requests.push(new URL(request.url()).pathname));
  await page.goto(ORIGIN + EDITION, { waitUntil: "networkidle" });
  const scripts = () => requests.filter(path => path.endsWith(".js"));
  const before = scripts().length;
  expect(requests.some(path => path.includes("/questions/"))).toBe(false);
  await page.locator(".pe-start").click();
  await expect(page.getByRole("radio").first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(scripts().length).toBeGreaterThan(before);
  expect(requests.filter(path => path.endsWith("/questions/2"))).toHaveLength(0);
  await page.locator(".pq-pager a[rel=next]").click();
  await expect(page).toHaveTitle(TITLES.question(2));
  expect(requests.filter(path => path.endsWith("/questions/2"))).toHaveLength(1);
});

test("falha ao antecipar é silenciosa e não impede nova tentativa ao navegar", async ({ page }) => {
  let attempts = 0;
  await page.route("**/editions/*/questions/2", route => {
    if (++attempts === 1) return route.fulfill({ status: 503, json: {} });
    return route.continue();
  });
  await page.goto(ORIGIN + EDITION + "/q1");
  await expect.poll(() => attempts).toBe(1);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.locator(".pq-pager a[rel=next]").click();
  await expect(page).toHaveTitle(TITLES.question(2));
  expect(attempts).toBe(2);
});

test("ao voltar à aba, prepara a próxima questão com a resposta mais recente", async ({ page }) => {
  await page.goto(ORIGIN + EDITION + "/q1");
  const publicPath = "/api/tracks/enade-computacao/editions/" + YEAR + "-bacharelado/questions/2";
  const { versionId } = await (await page.request.get(ORIGIN + publicPath)).json();
  const url = ORIGIN + "/api/questions/" + versionId;
  const preview = page.waitForResponse(url);
  await page.getByRole("radio").first().check();
  await page.keyboard.press("Enter");
  const { options, answer } = await (await preview).json();
  expect(answer).toBeNull();
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  const saved = await page.request.put(url + "/answer", {
    headers: { Origin: ORIGIN }, data: { optionId: options[0].id, baseRevision: 0 },
  });
  expect(saved.ok()).toBe(true);
  const refreshed = page.waitForResponse(url, { timeout: 3000 });
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  expect((await (await refreshed).json()).answer).not.toBeNull();
  await page.getByRole("button", { name: /Próxima questão/ }).click();
  await expect(page).toHaveTitle(TITLES.question(2));
  await expect(page.locator(".verdict")).toHaveText("✓ Você acertou.");
});

test("um recorte indisponível mantém a prova e a transcrição acessíveis", async ({ page }) => {
  const url = "/api/question-images/" + "e".repeat(64) + ".webp";
  await page.route("**/api/questions/*", async route => {
    const response = await route.fetch();
    const question = await response.json();
    const images = [{ url, width: 32, height: 32, page: 1 }];
    await route.fulfill({ response, json: { ...question, presentation: "IMAGE", images } });
  });
  await page.route("**" + url, route => route.fulfill({ status: 404 }));
  await page.goto(ORIGIN + EDITION + "/q1");
  await expect(page.locator(".question-images .missing")).toContainText("não carregou");
  await page.getByRole("button", { name: "Ler em texto" }).click();
  await expect(page.getByText(/enunciado da questão 1, longo/).first()).toBeVisible();
  await expect(page.locator("app-question-content a").first()).toBeVisible();
});

test("a correção fica na tela até chegar a próxima questão e a edição sobrevive à recarga", async ({ page }) => {
  let release!: () => void;
  const ready = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/editions/*/questions/3", async route => {
    await ready;
    await route.continue();
  }, { times: 1 });
  await page.goto(ORIGIN + EDITION + "/q2");
  await page.getByRole("radio").last().check();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: /Próxima questão/ }).click();
  await expect(page.locator(".dock")).toContainText("Abrindo");
  await expect(page.locator(".verdict")).toBeVisible();
  await expect(page.locator(".public-placeholder")).toHaveCount(0);
  release();
  await expect(page.getByRole("heading", { name: "Questão 3", level: 1 })).toBeFocused();
  await page.reload();
  await page.getByRole("radio").first().check();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Ver resultado" }).click();
  await expect(page.locator(".totals strong")).toHaveText(["1 de 2"]);
  await page.getByRole("button", { name: /Ver correção da questão 2/ }).click();
  await expect(page).toHaveURL(ORIGIN + EDITION + "/q2");
  await expect(page.locator(".verdict")).toBeFocused();
});

test("a correção mantém o original aberto e oferece apenas avançar", async ({ page }) => {
  await page.goto(ORIGIN + EDITION + "/q2");
  await page.getByRole("radio").last().check();
  await page.keyboard.press("Enter");
  await expect(page.locator(".evidence .prompt")).toContainText("enunciado da questão 2");
  await expect(page.locator(".comparison, .letters button")).toHaveCount(0);
  await expect(page.locator(".verdict")).toBeFocused();
  await expect(page.locator(".verdict")).toHaveAccessibleName("Você errou.");
  await expect(page.locator(".verdict")).not.toHaveClass(/visually-hidden/);
  await expect(page.locator(".reason h2")).toHaveText("Por que é a A?");
  await expect(page.locator(".letters small")).toHaveText(["Gabarito", "Marquei"]);
  await expect(page.locator(".letters .wrong")).toHaveText(/B\s*Marquei/);
  await expect(page.locator(".dock button")).toHaveCount(1);
  await expect(page.locator(".dock button")).toContainText("Próxima questão");
  await expect(page.locator(".verdict")).toHaveText("✕ Você errou.");
});

test("a última alternativa fica acima da ação fixa, inclusive com movimento reduzido", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(ORIGIN + EDITION + "/q1");
  for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [1440, 960]]) {
    await page.setViewportSize({ width, height });
    const last = page.getByRole("radio").last();
    await last.check();
    await last.focus();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Confirmar resposta" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator(".pq-pager .pq-all")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(last).toBeFocused();
    await last.scrollIntoViewIfNeeded();
    expect(await last.evaluate(el => el.getBoundingClientRect().bottom))
      .toBeLessThanOrEqual(await page.locator(".dock").evaluate(el => el.getBoundingClientRect().top));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(height);
    await expect(page.locator("app-study-reader .toolbar")).toBeInViewport({ ratio: 1 });
    await expect(page.locator("app-study-reader .dock")).toBeInViewport({ ratio: 1 });
  }
});

test("a busca de quem já respondeu permanece livre do aviso de novidades", async ({ page }) => {
  await page.goto(ORIGIN + EDITION + "/q1");
  await page.getByRole("radio").first().check();
  await page.keyboard.press("Enter");
  await expect(page.locator(".verdict")).toBeFocused();
  const news = page.waitForResponse(r => r.url() === ORIGIN + "/api/news");
  await page.goto(ORIGIN + "/?q=redes");
  await news;
  await expect(page.locator("#isso-ja-caiu-assunto")).toHaveValue("redes");
  await expect(page.locator(".news-nudge")).toHaveCount(0);
});

test("um erro de resultado permite repetir e uma seleção retirada fica vazia", async ({ page }) => {
  await page.goto(ORIGIN + EDITION + "/q3");
  await page.getByRole("radio").first().check();
  await page.keyboard.press("Enter");
  const finish = page.getByRole("button", { name: "Ver resultado" });
  await page.route("**/api/study-results", route => route.fulfill({ status: 503, json: {} }), { times: 1 });
  await expect(page.locator("app-study-navigation [aria-current=page]")).toHaveCount(0);
  await finish.click();
  await expect(page.locator(".notice[role=alert]")).toContainText("Não foi possível carregar o resultado");
  await expect(page.getByRole("button", { name: "Reabrir questão" })).toHaveCount(0);
  await expect(page.locator(".verdict")).toBeVisible();
  await page.route("**/api/study-results", route => route.fulfill({ json: { items: [] } }));
  await finish.click();
  await expect(page.locator("app-study-result")).toContainText("não estão mais disponíveis");
  await page.getByRole("button", { name: "Voltar à prova" }).click();
  await expect(page).toHaveURL(ORIGIN + EDITION);
});

test("o início retoma a edição, compara só a pedido e mantém a seleção ao trocar de questão", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.request.post(ORIGIN + "/api/session", { data: {} });
  const account = await page.request.post(ORIGIN + "/api/auth/register", {
    data: { email: `recap-${randomUUID()}@example.invalid`, name: "Pessoa Teste", password: randomUUID() + "!Az" },
  });
  expect(account.status()).toBe(201);
  await page.goto(ORIGIN + EDITION + "/q2");
  await page.getByRole("radio").first().check();
  await page.keyboard.press("Enter");
  await expect(page.locator(".verdict")).toBeFocused();
  await page.getByRole("button", { name: /Próxima questão/ }).click();
  await expect(page).toHaveURL(ORIGIN + EDITION + "/q3");
  await expect(page.getByRole("radio").first()).toBeVisible();

  let calls = 0;
  await page.route("**/api/study-results", route => ++calls === 1
    ? route.fulfill({ status: 503, json: { message: "Teste" } })
    : (async () => {
        // Histórico de uma revisão anterior, sem responder de novo após ver o gabarito.
        const response = await route.fetch();
        const data = await response.json();
        data.items[0].first = { letter: "B", correct: false };
        await route.fulfill({ response, json: data });
      })());
  await page.goto(ORIGIN);
  const recap = page.locator("app-edition-recap");
  await expect(recap.locator("h1")).toContainText(TOPICS[2]);
  await expect(recap.locator(".reference")).toContainText("Questão 3");
  await expect(recap.getByRole("button", { name: "Continuar" })).toBeVisible();
  await expect(page.locator(".news-nudge")).toHaveCount(0);
  expect(calls).toBe(0);
  await recap.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(recap.getByRole("alert")).toBeVisible();
  await recap.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(recap.locator("li")).toContainText("Acertou ao refazer");
  await expect(recap.locator(".letters")).toContainText(/B.*A/);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await recap.locator("li button").click();
  await expect(page).toHaveURL(ORIGIN + EDITION + "/q2");
  await expect(page.locator(".verdict")).toBeVisible();
  await page.goto(ORIGIN);
  await page.unroute("**/api/study-results");
  await recap.getByText("Respostas da sessão").click();
  await expect(recap.locator(".letters")).toHaveText("A");
  await expect(recap.locator("li")).not.toContainText("→");
  await recap.getByRole("button", { name: "Mapa da prova" }).click();
  await expect(page).toHaveURL(ORIGIN + EDITION);
  expect(errors).toEqual([]);
});

test("visitante que volta à entrada abre a última questão e recupera o resultado", async ({ page, context }) => {
  await page.goto(ORIGIN + EDITION + "/q3");
  await page.getByRole("radio").first().check();
  await page.keyboard.press("Enter");
  await expect(page.locator(".verdict")).toBeFocused();
  const next = await context.newPage();
  await page.close();
  await next.goto(ORIGIN);
  await expect(next.locator(".continue-reference")).toContainText("Questão 3 · Última");
  await expect(next.locator(".in-flight .in-card")).toHaveCount(0);
  await next.getByRole("button", { name: "Rever resposta", exact: true }).click();
  await expect(next).toHaveURL(ORIGIN + EDITION + "/q3");
  await next.getByRole("button", { name: "Ver resultado" }).click();
  await expect(next.locator(".totals strong")).toHaveText(["1 de 1"]);
  await next.close();
});

test("depois da resposta, a volta segue para a próxima e a correção fica a um toque", async ({ page }) => {
  await page.goto(ORIGIN + EDITION + "/q2");
  await page.getByRole("radio").nth(1).check();
  await page.keyboard.press("Enter");
  await expect(page.locator(".verdict")).toBeFocused();
  // Entrada, página da edição, menu e estante levam ao mesmo lugar, com o mesmo verbo.
  await page.goto(ORIGIN + EDITION);
  await expect(page.getByRole("link", { name: "Continuar na questão 03" })).toHaveAttribute("href", EDITION + "/q3");
  await page.goto(ORIGIN + "/questoes");
  await expect(page.getByRole("button", { name: `Em aberto ENADE ${YEAR} Questão 3 Continuar`, exact: true })).toContainText("Questão 3");
  await page.getByRole("button", { name: /^Trocar de prova, ENADE/ }).click();
  await expect(page.getByRole("dialog", { name: "Escolha a prova" })
    .getByRole("button", { name: `Continuar · ${YEAR} · Questão 3` })).toBeVisible();
  await page.goto(ORIGIN);
  await expect(page.locator(".continue-title")).toHaveText(TOPICS[2]);
  await expect(page.locator(".continue-reference")).toContainText("Questão 3");
  await page.getByRole("button", { name: "Rever a questão 2" }).click();
  await expect(page).toHaveURL(ORIGIN + EDITION + "/q2");
  await expect(page.locator(".verdict")).toBeVisible();
  await page.goto(ORIGIN);
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page).toHaveURL(ORIGIN + EDITION + "/q3");
  // A próxima questão continua a mesma passagem: o resultado soma as duas respostas.
  await page.getByRole("radio").first().check();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Ver resultado" }).click();
  await expect(page.locator(".totals strong")).toHaveText(["1 de 2"]);
});

test("o marcador da prova sobrevive à troca da última atividade e recupera a seleção", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ORIGIN + EDITION + "/q3");
  await page.getByRole("radio").first().check();
  await page.keyboard.press("Enter");
  await expect(page.locator(".verdict")).toBeFocused();
  // Outra atividade substituiu o atalho geral. A edição tem marcador próprio.
  await page.evaluate(() => localStorage.removeItem("enade:resume:guest"));
  await page.goto(ORIGIN + "/questoes");
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  // Última questão da prova, já respondida: resta a correção.
  const marker = page.getByRole("button", { name: `Respondida ENADE ${YEAR} Questão 3 Rever resposta`, exact: true });
  await expect(marker).toContainText("Questão 3");
  await expect(marker.locator("img")).toHaveCount(0);
  await page.getByRole("button", { name: "Trocar de prova, ENADE · Computação", exact: true }).click();
  const shelf = page.getByRole("dialog", { name: "Escolha a prova" });
  await shelf.getByRole("button", { name: `Rever resposta · ${YEAR} · Questão 3` }).click();
  await expect(page).toHaveURL(ORIGIN + EDITION + "/q3");
  await page.getByRole("button", { name: "Ver resultado" }).click();
  await expect(page.locator(".totals strong")).toHaveText(["1 de 1"]);
});

test("a régua abre o marcador real da edição e Esc volta por nível", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ORIGIN + EDITION + "/q2");
  await expect(page.getByRole("radio").first()).toBeVisible();
  await page.goto(ORIGIN + "/questoes");
  const trigger = page.getByRole("button", { name: /^Prova aberta:/ });
  await trigger.press("Enter");
  const browse = page.getByRole("button", { name: /^Folhear .*ENADE/ });
  await browse.click();
  const dialog = page.getByRole("dialog", { name: TRACK.name });
  const ruler = dialog.getByRole("slider", { name: "Folhear questões" });
  await expect(dialog.getByRole("radio", { name: /2098.*Onde parou/ })).toBeChecked();
  await expect(dialog.locator(".front > img")).toHaveCount(0);
  await expect(dialog.getByRole("link", { name: "Abrir mapa da prova" })).toHaveAttribute("href", EDITION);
  await expect(ruler).toHaveValue("1");
  await page.setViewportSize({ width: 320, height: 568 });
  await ruler.press("End");
  await expect(dialog.getByRole("link", { name: /^Q3 / })).toBeInViewport({ ratio: 1 });
  await expect(ruler).toHaveAttribute("aria-valuetext", /^Questão 3,/);
  await page.keyboard.press("Escape");
  await expect(browse).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.click();
  await browse.click();
  await ruler.press("Home");
  await dialog.getByRole("link", { name: /^Q1 / }).click();
  await expect(page).toHaveURL(ORIGIN + EDITION + "/q1");
  await expect(page.getByRole("radio").first()).toBeVisible();
});

test("a estante tolera demora, falha e acervo vazio sem trocar a prova", async ({ page }) => {
  await page.goto(ORIGIN + "/questoes");
  await page.getByRole("button", { name: /^Prova aberta:/ }).click();
  const browse = page.getByRole("button", { name: /^Folhear .*ENADE/ });
  await page.route("**/api/collection?track=enade-computacao", async route => {
    await expect(page.getByText("Abrindo edições…")).toBeVisible();
    await expect(page.getByRole("dialog", { name: "Escolha a prova" })).toBeVisible();
    await route.fulfill({ status: 503, json: {} });
  }, { times: 1 });
  await browse.click();
  await expect(page.getByRole("alert")).toContainText("Não foi possível carregar");
  await page.route("**/api/collection?track=enade-computacao", route => route.fulfill({ json: { tracks: [] } }), { times: 1 });
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page.getByText("Ainda não há edições com questões publicadas.")).toBeVisible();
  await page.getByRole("button", { name: "Voltar às provas" }).click();
  await expect(browse).toBeFocused();
  await browse.click();
  await page.getByRole("link", { name: "Abrir mapa da prova" }).click();
  await expect(page).toHaveURL(ORIGIN + EDITION);
});

test("a régua pula lacunas e respeita a mudança para uma edição menor", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(ORIGIN + "/questoes");
  await page.getByRole("button", { name: /^Prova aberta:/ }).click();
  let requests = 0;
  await page.route("**/api/collection?track=enade-computacao", async route => {
    requests++;
    const response = await route.fetch();
    const data: import("../../apps/web/src/landing-collection").Collection = await response.json();
    const track = data.tracks.find(t => t.editions.some(book => book.path === EDITION))!;
    const book = track.editions.find(item => item.path === EDITION)!;
    // Mesmo material TEST ONLY. A segunda edição omite o item 2 e começa sem folha de rosto.
    track.editions = [book, {
      ...book, path: EDITION + "-curta", year: YEAR - 1, shortLabel: String(YEAR - 1),
      questionCount: book.questions.length,
      questions: book.questions.filter(q => q.number !== 2),
      cover: { titlePage: false, images: [{ width: 300, height: 400, url: "/nao-exibir.webp" }] },
    }];
    await route.fulfill({ response, json: data });
  });
  const browse = page.getByRole("button", { name: /^Folhear .*ENADE/ });
  await browse.click();
  const radio = page.getByRole("radio", { name: /2098/ });
  const ruler = page.getByRole("slider", { name: "Folhear questões" });
  await radio.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "2097" })).toBeChecked();
  await expect(page.locator(".front > img")).toHaveCount(0);
  await ruler.press("ArrowRight");
  await expect(ruler).toHaveValue("1");
  await expect(ruler).toHaveAttribute("aria-valuetext", /^Questão 3,/);
  await expect(page.locator(".front .date")).toContainText(`${TOPICS.length - 1} de ${TOPICS.length} questões disponíveis`);
  await expect(page.locator(".spread")).toHaveCSS("animation-name", "none");
  await page.keyboard.press("Escape");
  await browse.click();
  await expect(radio).toBeChecked();
  // O cancel do diálogo pode deixar de ser cancelável depois de vários Esc.
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press("Escape");
    await expect(browse).toBeFocused();
    await browse.click();
    await expect(radio).toBeChecked();
  }
  await page.keyboard.press("Escape");
  await expect(browse).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /^Prova aberta:/ })).toBeFocused();
  expect(requests).toBe(1);
});

test("a prévia da lista não substitui a questão em andamento", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ORIGIN + EDITION + "/q3");
  await expect(page.getByRole("radio").first()).toBeVisible();
  const marker = () => page.evaluate(() => localStorage.getItem("enade:resume:guest"));
  const original = await marker();
  expect(original).toContain(EDITION + "/q3");
  await page.goto(ORIGIN + "/questoes");
  const preview = page.getByRole("button", { name: /^Ver enunciado:/ }).first();
  const solve = page.locator(".question-list .solve").first();
  await expect(solve).toHaveText(/\S/);
  await expect(page.locator(".question-list .edition-line").first()).toContainText(/\d{4}/);
  const position = () => solve.evaluate(button => button.getBoundingClientRect().top + scrollY);
  const before = await position();
  await preview.click();
  await expect(page.locator("app-catalog-preview app-question-content")).toBeVisible();
  await expect(page.locator("app-study-reader")).toHaveCount(0);
  expect(Math.abs(await position() - before)).toBeLessThan(2);
  expect(await marker()).toBe(original);
  await page.getByRole("button", { name: /^Ocultar enunciado:/ }).click();
  await expect(preview).toBeFocused();
});

test("INT-1 · mapa distingue resolução, só gabarito e lacuna sem depender de cor", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/collection/edition?*", async route => {
    const response = await route.fetch();
    const data = await response.json();
    data.questionCount = 3;
    data.questions = data.questions.slice(0, 2);
    data.questions[0].hasResolution = true;
    data.questions[1].hasResolution = false;
    await route.fulfill({ response, json: data });
  });
  await page.goto(ORIGIN + EDITION);
  const map = page.locator(".pe-map");
  await expect(map.locator("a.resolved")).toHaveCSS("border-bottom-style", "double");
  await expect(map.locator("a:not(.resolved)")).toHaveCSS("border-bottom-style", "solid");
  await expect(map.locator("li > span.missing")).toHaveCSS("border-bottom-style", "dashed");
  await expect(map.locator(".pe-legend .resolved")).toHaveText("Com resolução");
  await expect(map.getByRole("link")).toHaveCount(2);
});

for (const noKey of [false, true]) {
  test("INT-1 · veredito com alternativas sem texto e título " + (noKey ? "sem chave" : "com letra"), async ({ page }) => {
    await page.route("**/api/questions/*", async route => {
      const response = await route.fetch();
      const question = await response.json();
      for (const option of question.options) option.text = "";
      await route.fulfill({ response, json: question });
    });
    if (noKey) await page.route("**/api/questions/*/answer", async route => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...await response.json(), correctOptionId: null } });
    });
    await page.goto(ORIGIN + EDITION + "/q2");
    await page.getByRole("radio").first().check();
    await page.keyboard.press("Enter");
    const verdict = page.locator(".verdict");
    await expect(verdict).toBeFocused();
    await expect(verdict).toBeInViewport();
    await expect(verdict).not.toHaveClass(/visually-hidden/);
    await expect(verdict).toHaveAccessibleName(noKey ? "Não foi possível conferir as alternativas desta versão." : "Você acertou.");
    await expect(page.locator(".letters small")).toHaveText(noKey ? [] : ["Gabarito"]);
    await expect(page.locator(".reason h2")).toHaveText(noKey ? "Explicação" : "Por que é a A?");
  });
}

test("a edição retoma a última questão publicada, mesmo sem o mapa", async ({ page }) => {
  await page.goto(ORIGIN + EDITION + "/q2");
  // A prévia também tem “Questão 2” no título. Só o leitor aberto registra a retomada.
  await expect(page.locator("app-root").getByRole("heading", { level: 1, name: "Questão 2" })).toBeVisible();
  await page.route("**/api/collection/edition?*", route => route.fulfill({ status: 503 }));
  await page.goto(ORIGIN + EDITION);
  await expect(page.locator(".pe-questions a")).toHaveCount(TOPICS.length);
  const resume = page.getByRole("link", { name: "Continuar na questão 02" });
  await expect(resume).toHaveAttribute("href", EDITION + "/q2");
  await resume.press("Enter");
  await expect(page).toHaveURL(ORIGIN + EDITION + "/q2");
});

test("um mapa atrasado não substitui a lista sob o foco do teclado", async ({ page }) => {
  let release!: () => void;
  const ready = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/collection/edition?*", async route => {
    await ready;
    await route.continue();
  });
  await page.goto(ORIGIN + EDITION, { waitUntil: "domcontentloaded" });
  const first = page.locator(".pe-questions a").first();
  await first.focus();
  release();
  await expect(page.getByRole("button", { name: "Assuntos", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(first).toBeFocused();
  const numbers = page.getByRole("button", { name: "Números", exact: true });
  await numbers.press("Space");
  await expect(numbers).toBeFocused();
  await expect(page.locator(".pe-map a")).toHaveCount(TOPICS.length);
});

test("riscos e escolha acompanham a questão sem confirmar ao folhear", async ({ page }) => {
  await page.goto(ORIGIN + EDITION + "/q1");
  const reader = page.locator("app-study-reader");
  const confirm = page.getByRole("button", { name: "Confirmar resposta" });
  const heading = reader.locator("h1");
  await expect(heading).toBeFocused();
  await page.getByRole("button", { name: "Riscar alternativas" }).click();
  await expect(reader.getByRole("radio")).toHaveCount(0);
  const mark = reader.getByRole("button", { name: /^Riscar alternativa B/ });
  await mark.click();
  await expect(mark).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Concluir riscos" }).click();
  await page.keyboard.press("a");
  await expect(confirm).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(heading).toHaveText(/Questão 2/);
  await expect(heading).toBeFocused();
  await expect(reader.locator(".crossed, :checked")).toHaveCount(0);
  await page.keyboard.press("ArrowLeft");
  await expect(heading).toHaveText(/Questão 1/);
  await expect(heading).toBeFocused();
  await expect(reader.getByRole("radio").first()).toBeChecked();
  const last = reader.getByRole("radio").last();
  await expect(last).toHaveAttribute("aria-description", "Riscada");
  await page.keyboard.press("Shift+b");
  await expect(last).not.toHaveAttribute("aria-description", "Riscada");
  await page.keyboard.press("Shift+b");
  await page.keyboard.press("b");
  await expect(last).toBeChecked();
  await expect(reader.locator(".crossed")).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect(reader.locator(".verdict")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(heading).toHaveText(/Questão 2/);
});

test("gesto horizontal respeita a rolagem e a opção de desligar atalhos", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ORIGIN + EDITION + "/q1");
  const title = page.locator("app-study-reader h1");
  await expect(title).toBeFocused();
  await page.keyboard.press("Alt+0");
  await page.getByRole("checkbox", { name: "Atalhos de uma tecla" }).uncheck();
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(title).toBeFocused();
  await page.keyboard.press("a");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".dock button")).toHaveAttribute("aria-disabled", "true");
  const swipe = async (x: number, y: number) => {
    const options = { pointerId: 4, pointerType: "touch", isPrimary: true };
    await title.dispatchEvent("pointerdown", { ...options, clientX: 310, clientY: 100 });
    await title.dispatchEvent("pointermove", { ...options, clientX: x, clientY: y });
    await expect(page.locator("article[questionGestures]")).not.toHaveClass(/dragging/);
    await title.dispatchEvent("pointerup", { ...options, clientX: x, clientY: y });
  };
  await swipe(200, 320);
  await expect(page).toHaveURL(ORIGIN + EDITION + "/q1");
  await swipe(70, 104);
  await expect(title).toHaveText(/Questão 2/);
  await expect(title).toBeFocused();
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("o deslize iniciado no título sobrevive à transferência de captura para o artigo", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  await page.goto(ORIGIN + EDITION + "/q1");
  const title = page.locator("app-study-reader h1");
  await expect(title).toBeFocused();
  const bounds = (await title.boundingBox())!;
  const y = bounds.y + bounds.height / 2;
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 300, y }] });
  for (const x of [270, 240, 180, 120, 75]) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(title).toHaveText(/Questão 2/);
  await expect(title).toBeFocused();
});

test("a conta reaberta retoma a questão em um toque mesmo se o mapa falhar", async ({ page, browser }) => {
  await page.request.post(ORIGIN + "/api/session", { data: {} });
  const account = await page.request.post(ORIGIN + "/api/auth/register", {
    data: { email: `recap-volta-${randomUUID()}@example.invalid`, name: "Pessoa Teste", password: randomUUID() + "!Az" },
  });
  expect(account.status()).toBe(201);
  await page.goto(ORIGIN + EDITION + "/q3");
  await expect(page.getByRole("radio").first()).toBeVisible();
  const storageState = await page.context().storageState();
  await page.close();
  const again = await browser.newPage({ storageState, viewport: { width: 390, height: 844 } });
  try {
    await again.route("**/api/collection/edition?*", route => route.abort());
    await again.goto(ORIGIN);
    const resume = again.getByRole("button", { name: "Continuar", exact: true });
    await expect(resume).toBeInViewport();
    await resume.click();
    await expect(again).toHaveURL(ORIGIN + EDITION + "/q3");
    await expect(again.getByRole("radio").first()).toBeVisible();
  } finally {
    await again.close();
  }
});
