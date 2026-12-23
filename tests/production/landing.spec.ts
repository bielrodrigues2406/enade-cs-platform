import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import { Pool } from "pg";
import { test, expect, type Page } from "@playwright/test";
import { insertExam, insertOfficial, removeTestExams } from "../fixtures/official-questions";
import { startApiServer, type ApiServer } from "./api-server";
import { freeCoverHashes } from "./exam-covers";

// Página inicial (PORT-1d) sobre o build otimizado e a CSP real: o leque de
// capas oficiais pousa na estante, "Isso já caiu?" acende as provas e cada capa
// abre a sua. Três provas ENADE TEST ONLY (2093–2095); cada uma nasce com o hash
// de uma capa do manifesto (data/exam-covers) para ganhar capa de verdade. O
// servidor sobe depois do seed porque o catálogo público fica em cache por 60 s.
const PORT = 4313;
const ORIGIN = `http://localhost:${PORT}`;
const YEARS = [2095, 2094, 2093];
/** Assunto que só cai nas provas de 2095 e 2093. */
const TERM = "árvore";
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const sessionOwners = new Set<string>();
let api: ApiServer | null = null;

test.beforeAll(async () => {
  const covers = await freeCoverHashes(pool, YEARS.length);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const year of YEARS) await removeTestExams(client, "ENADE", year);
    for (const [index, year] of YEARS.entries()) {
      const exam = await insertExam(client, "ENADE", year, "computacao", "BACHARELADO", covers[index]);
      for (const number of [1, 2, 3]) {
        const tree = year === 2095 ? "uma árvore AVL" : "uma árvore binária de busca";
        const subject = number === 2 && year !== 2094 ? tree : "um grafo dirigido";
        await insertOfficial(client, exam, number, "Algoritmos", `TEST ONLY ${year}: questão ${number} sobre ${subject}, longa o bastante para a lista.`);
      }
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
    for (const year of YEARS) await removeTestExams(client, "ENADE", year);
    const owners = [...sessionOwners];
    if (owners.length) {
      await client.query("DELETE FROM browser_session WHERE identity_id=ANY($1::uuid[])", [owners]);
      await client.query("DELETE FROM account WHERE identity_id=ANY($1::uuid[]) AND email LIKE 'landing-%@example.invalid'", [owners]);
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

const book = (page: Page, year: number) => page.locator(`.vt-book[data-path="/enade/computacao/${year}-bacharelado"]`);
const search = (page: Page) => page.getByRole("searchbox", { name: "Assunto" });

for (const [width, motion] of [[390, "no-preference"], [412, "no-preference"], [1440, "no-preference"], [390, "reduce"]] as const) {
  test(`a primeira capa abre no mesmo lugar a ${width} px (${motion})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: motion });
    let release!: () => void;
    const lock = new Promise<void>(resolve => { release = resolve; });
    await page.route("**/api/session", async route => { await lock; await route.continue(); });
    try {
      await page.goto(ORIGIN, { waitUntil: "domcontentloaded" });
      await page.locator("#page-preview .in-sheets img").evaluate(async (preview: HTMLImageElement) => {
        await preview.decode();
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            const { element } = entry as PerformanceEntry & { element: Element | null };
            performance.mark("candidato-lcp", { detail: element === preview });
          }
        }).observe({ type: "largest-contentful-paint", buffered: true });
        // O quadro da troca importa. Esperar pela visibilidade no Playwright pode
        // capturar o leque já aberto e esconder um salto de um único quadro.
        const firstFrame = () => {
          if (preview.isConnected) return requestAnimationFrame(firstFrame);
          const cover = document.querySelector<HTMLImageElement>(".in-card.is-front img");
          if (!cover?.naturalWidth) return;
          performance.mark("capa-angular", { detail: cover.getBoundingClientRect().toJSON() });
        };
        performance.mark("capa-inicial", { detail: preview.getBoundingClientRect().toJSON() });
        requestAnimationFrame(firstFrame);
      });
      await page.waitForFunction(() => performance.getEntriesByName("candidato-lcp").some(e => (e as PerformanceMark).detail));
    } finally {
      release();
    }
    await expect(page.locator("#page-preview")).toHaveCount(0);
    await page.waitForFunction(() => performance.getEntriesByName("capa-angular").length > 0);
    const [before, after] = await page.evaluate(() =>
      ["capa-inicial", "capa-angular"].map(name => (performance.getEntriesByName(name)[0] as PerformanceMark).detail),
    );
    expect(Math.abs(after.width - before.width)).toBeLessThanOrEqual(3);
    for (const rect of [before, after]) expect(rect.width).toBeGreaterThan(100);
    expect(Math.abs(after.x + after.width / 2 - before.x - before.width / 2)).toBeLessThan(2);
    expect(Math.abs(after.y + after.height / 2 - before.y - before.height / 2)).toBeLessThan(2);
    const front = page.locator(".in-card.is-front");
    if (motion === "reduce") {
      await expect(front).toBeVisible();
      expect((await front.boundingBox())!.width).toBeCloseTo(after.width, 0);
    } else {
      await expect.poll(async () => (await front.boundingBox())!.width).toBeLessThan(before.width * 0.85);
    }
    await front.evaluate(async el => {
      await Promise.all(el.getAnimations().map(a => a.finished));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const stayedOnPreview = await page.evaluate(() =>
      (performance.getEntriesByName("candidato-lcp").at(-1) as PerformanceMark).detail,
    );
    expect(stayedOnPreview).toBe(true);
  });
}

test("o rodapé mantém os links acessíveis com texto a 200%", async ({ page }) => {
  await page.goto(ORIGIN + "/");
  const footer = page.locator(".site-footer");
  const contact = footer.getByRole("link", { name: "direitos@cadernocc.com.br" });
  await expect(contact).toBeVisible();
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    const overflow = await footer.evaluate(el => el.scrollWidth - el.clientWidth);
    expect(overflow, `rodapé em ${width}px`).toBeLessThanOrEqual(1);
    await contact.focus();
    await expect(contact).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Tab");
    await expect(footer.getByRole("button", { name: /Dudu/ })).toBeFocused();
  }
});

test("the covers fan out on the fold, land on the shelf and open their exam", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(ORIGIN + "/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Qual prova você vai fazer?");
  for (const year of YEARS) await expect(book(page, year).locator("img")).toHaveAttribute("src", /^\/api\/exam-covers\/[a-f0-9]{64}\.webp$/);
  // O leque abre com as capas que têm página de rosto; as cópias são decorativas.
  await expect(page.locator(".in-flight")).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator(".in-card")).toHaveCount(await page.locator(".vt-book").count());
  await expect(page.locator(".vt-book.is-aloft").first()).toBeAttached();

  await expect(page.locator(".vt-print")).toHaveCount(0);

  // Ao chegar na estante, as cópias pousaram e o teclado já está no primeiro curso.
  await page.getByRole("button", { name: "Ver provas", exact: true }).click();
  await expect(page.locator(".vt-book.is-aloft")).toHaveCount(0);
  await expect(book(page, 2095).locator("img")).toBeVisible();
  await expect(page.locator("app-cover-shelf a").first()).toBeFocused();
  await expect(page.locator(".vt-head").first()).toBeInViewport();
  await expect(search(page)).not.toBeInViewport();

  await book(page, 2095).click();
  await expect(page).toHaveURL(`${ORIGIN}/enade/computacao/2095-bacharelado`);
  await expect(page.locator("app-landing")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("a escolha do curso traz a capa dele para a frente do leque e muda a prova que abre", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(ORIGIN + "/");
  const choice = page.getByLabel("Escolha a prova pelo curso");
  const open = page.locator(".in-open");
  await expect(open).toHaveAttribute("href", "/enade/computacao/2095-bacharelado");
  await expect(choice).toBeVisible();
  // Girar o leque e escolher de novo o mesmo curso devolve a capa mais recente à frente.
  await page.getByRole("button", { name: "Próxima capa" }).click();
  await expect(open).not.toHaveAttribute("href", "/enade/computacao/2095-bacharelado");
  await choice.selectOption({ index: 0 });
  await choice.dispatchEvent("change");
  await expect(open).toHaveAttribute("href", "/enade/computacao/2095-bacharelado");
  await expect(page.locator(".in-pile")).toHaveAttribute("href", "/enade/computacao/2095-bacharelado");
  await open.click();
  await expect(page).toHaveURL(ORIGIN + "/enade/computacao/2095-bacharelado");
  expect(errors).toEqual([]);
});

test("slow covers never display empty sheets and the front cover opens by keyboard", async ({ page }) => {
  let release!: () => void;
  const ready = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/api/exam-covers/**", async (route) => {
    await ready;
    await route.continue();
  });
  try {
    await page.goto(ORIGIN + "/", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".in-card").first()).toBeAttached();
    await expect(page.locator(".in-card:visible")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Ver provas", exact: true })).toBeVisible();
  } finally {
    release();
  }
  await expect(page.locator(".in-card:visible").first()).toBeVisible();
  const front = page.locator(".in-pile");
  const initial = await front.getAttribute("href");
  await front.press("ArrowRight");
  await expect(front).not.toHaveAttribute("href", initial!);
  const selected = await front.getAttribute("href");
  await front.press("ArrowLeft");
  await expect(front).toHaveAttribute("href", initial!);
  await page.getByRole("button", { name: "Próxima capa" }).click();
  // O clique agenda a renderização. Espere o mesmo destino da seta do teclado.
  await expect(front).toHaveAttribute("href", selected!);
  await expect(front).toHaveAccessibleName(/Abrir .*209/);
  await front.press("Enter");
  await expect(page).toHaveURL(ORIGIN + selected);
});

test("Isso já caiu? lights the exams where the subject fell and the lit cover opens its first question", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(ORIGIN + "/");
  await expect(page.locator(".vt-book").first()).toBeAttached();
  // A busca fica abaixo das capas e aceita os dois atalhos.
  await page.locator("body").press("/");
  await expect(search(page)).toBeFocused();
  await search(page).blur();
  await page.keyboard.press("Control+k");
  await expect(search(page)).toBeFocused();
  await expect(page.locator(".in-hero input, .in-find")).toHaveCount(0);
  await page.keyboard.type(TERM);
  await expect(page.locator("#in-count")).toContainText(`sobre “${TERM}”`);
  await expect(page.locator(".vt-book.is-hit")).toHaveCount(2);
  await expect(book(page, 2094)).toHaveClass(/is-miss/);
  await expect(book(page, 2094).locator(".vt-print")).toHaveCount(0);
  await expect(book(page, 2095).locator(".vt-tick.on")).toHaveCount(1);
  await expect(book(page, 2095)).toHaveAttribute("href", "/enade/computacao/2095-bacharelado/q2");
  await expect(book(page, 2095)).toHaveAccessibleName(`2095 Bacharelado 1 de 3 questões sobre “${TERM}”`);
  await expect(page.getByRole("button", { name: new RegExp(`^${TERM} [0-9.]+ questões$`) })).toHaveAttribute("aria-pressed", "true");

  await search(page).press("ArrowDown");
  await expect(page.locator(".vt-book.is-hit").first()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/enade\/computacao\/209[35]-bacharelado\/q2$/);
  expect(errors).toEqual([]);
});

test("with reduced motion nothing flies and the shelf survives a failed load", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors = watchErrors(page);
  let fail = true;
  await page.route("**/api/collection/index", async (route) => {
    if (fail) await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ message: "fora do ar" }) });
    else await route.continue();
  });
  await page.goto(ORIGIN + "/");
  await expect(page.getByText("Não foi possível carregar as provas agora.")).toBeVisible();
  await expect(page.locator(".in-card")).toHaveCount(0);
  fail = false;
  await page.getByRole("button", { name: "Tentar de novo" }).click();
  await expect(book(page, 2095)).toBeVisible();
  // Movimento reduzido: as capas de verdade estão na estante desde o início, sem transição nas cópias.
  await expect(page.locator(".vt-book.is-aloft")).toHaveCount(0);
  for (const card of await page.locator(".in-card").all())
    expect(await card.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
  expect(errors.filter((error) => !/503/.test(error))).toEqual([]);
  await context.close();
});

test("the page reflows from 320 to 1440 px without horizontal scrolling", async ({ page }) => {
  await page.goto(ORIGIN + "/");
  await expect(book(page, 2093)).toBeAttached();
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight / 2));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `largura ${width}`).toBe(true);
    await page.screenshot({ path: `test-results/production-landing-${width}.png`, fullPage: true });
  }
});

test("mapa respeita o tamanho oficial, mostra lacunas sem link e abre uma questão com Enter", async ({ page }) => {
  const path = "/enade/computacao/2095-bacharelado";
  const errors = watchErrors(page);
  await page.goto(ORIGIN + path);
  const map = page.getByRole("navigation", { name: "Mapa da prova" });
  await expect(map.getByRole("listitem")).toHaveCount(45);
  await expect(map.getByRole("link")).toHaveCount(3);
  await expect(map.getByRole("listitem").last()).toContainText("45 indisponível");
  const link = map.getByRole("link", { name: /^Questão 02, .*com resolução$/ });
  await expect(link).toHaveAttribute("href", path + "/q2");
  await expect(link).toHaveText("02");
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    const size = await link.boundingBox();
    expect(size?.height).toBeGreaterThanOrEqual(44);
    expect(size?.width).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await link.press("Enter");
  await expect(page).toHaveURL(ORIGIN + path + "/q2");
  expect(errors).toEqual([]);
});

test("o leque sai cedo, pousa após um salto e volta ao subir", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ORIGIN + "/");
  const front = page.locator(".in-card.is-front.has-cover");
  await expect(front).toBeVisible();
  await page.evaluate(() => scrollTo({ top: 160, behavior: "instant" }));
  await expect(page.locator(".in-flight")).toHaveClass(/is-flying/);
  await expect(front).toBeInViewport();
  await page.locator("#isso-ja-caiu").evaluate(el => el.scrollIntoView({ behavior: "instant" }));
  await expect(page.locator(".vt-book.is-aloft")).toHaveCount(0);
  await expect(front).toBeHidden();
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect(front).toBeInViewport();
  await expect(page.locator(".in-flight")).toHaveClass(/is-resting/);
});

test("a paused or reversed flight never paints over the mobile search", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ORIGIN + "/");
  await expect(page.locator(".in-card.has-cover").first()).toBeVisible();
  // Em WebKit sem blur, a transparência deixava passar as ações da dobra.
  await expect(page.locator("header").first()).toHaveCSS("background-color", "rgb(255, 255, 255)");
  for (const y of [240, 320, 240]) {
    await page.evaluate(y => scrollTo({ top: y, behavior: "instant" }), y);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
    const covered = await page.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      // Inclua a camada decorativa na verificação da ordem de pintura.
      const flight = document.querySelector<HTMLElement>(".in-flight")!;
      flight.style.pointerEvents = "auto";
      try {
        return ["#in-ask-title", ".in-search input"].filter(selector => {
          const node = document.querySelector(selector)!;
          const r = node.getBoundingClientRect();
          const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return !top || !node.contains(top);
        });
      } finally { flight.style.removeProperty("pointer-events"); }
    });
    expect(covered).toEqual([]);
  }
  await search(page).focus();
  await expect(search(page)).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("a primeira visita distingue uma edição, um assunto e uma prova ausente", async ({ page }) => {
  await page.goto(ORIGIN + "/");
  await expect(page.getByRole("button", { name: "Ver provas", exact: true })).toBeInViewport();
  await expect(page.locator(".in-choices, app-exam-index")).toHaveCount(0);
  const course = page.locator('app-landing a[href="/enade/computacao"]');
  await expect(course).toHaveCount(1);
  await expect(page.locator("app-cover-shelf").getByRole("link", { name: /^ENADE/ })).toHaveCount(1);
  await expect(page.locator("app-cover-shelf").getByRole("link", { name: /OAB|ENEM/ })).toHaveCount(0);
  await search(page).click();
  await search(page).fill("ENEM");
  await expect(page.locator("#in-count")).toContainText("ENEM ainda não está no acervo.");
  await page.getByRole("button", { name: "Limpar filtros e ver todas as provas" }).click();
  await expect(course).toBeFocused();
  await expect(search(page)).toHaveValue("");
  await expect(page.locator(".vt-book:visible")).toHaveCount(YEARS.length);
  await search(page).fill("computacao 2095");
  const direct = page.getByRole("navigation", { name: "Provas encontradas" }).getByRole("link").first();
  await expect(direct).toHaveAttribute("href", "/enade/computacao/2095-bacharelado");
  await expect(page.locator(".vt-none:visible")).toHaveCount(0);
  await search(page).press("ArrowDown");
  await expect(direct).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".pe-intro h1")).toContainText("2095");
  await page.goBack();
  await expect(search(page)).toHaveValue("computacao 2095");
});

test("folha de papel só confere marcas explícitas e conserva os erros ao rever a questão", async ({ page }) => {
  const path = "/enade/computacao/2095-bacharelado";
  await page.goto(ORIGIN + path);
  const toggle = page.getByRole("button", { name: "Resolvi no papel" });
  const writes: string[] = [];
  page.on("request", request => {
    if (request.method() === "POST" && request.url().includes("/api/")) writes.push(request.url());
  });
  await toggle.click();
  const sheet = page.locator("app-paper-sheet");
  await expect(sheet.locator("h2")).toBeFocused();
  const check = sheet.getByRole("button", { name: /Conferir/ });
  await expect(check).toHaveAttribute("aria-disabled", "true");
  const one = sheet.getByRole("group", { name: "Questão 1", exact: true });
  await expect(one.getByRole("button")).toHaveCount(2);
  await one.getByRole("button", { name: "B" }).click();
  await one.getByRole("button", { name: "B" }).click();
  await expect(check).toHaveAttribute("aria-disabled", "true");
  await one.getByRole("button", { name: "A" }).press("b");
  await page.keyboard.press("a");
  await check.click();
  await expect(sheet.locator("h2")).toHaveText("1 acerto em 2");
  await expect(sheet.getByText("1 em branco, fora da contagem.")).toBeVisible();
  const error = sheet.getByRole("link", { name: /Questão 1, marquei B, gabarito A/ });
  await expect(error).toHaveAttribute("href", path + "/q1");
  await expect(error).toHaveAttribute("target", "_blank");
  const readSaved = () => page.evaluate(() => localStorage.getItem("caderno:saved:v1:guest"));
  expect(await readSaved()).toBeNull();
  await sheet.getByRole("button", { name: "Salvar 1 questão" }).click();
  await expect(sheet.getByRole("button", { name: "Salva neste navegador" })).toHaveAttribute("aria-disabled", "true");
  const saved = await readSaved();
  const { items } = await (await page.request.get(ORIGIN + "/api/tracks/enade-computacao/editions/2095-bacharelado/answer-sheet")).json();
  expect(JSON.parse(saved!)).toEqual([items[0].versionId]);
  await sheet.getByRole("button", { name: "Editar respostas" }).click();
  await expect(one.getByRole("button", { name: "B" })).toHaveAttribute("aria-pressed", "true");
  await sheet.getByRole("group", { name: "Questão 2" }).getByRole("button", { name: "B" }).click();
  await check.click();
  await sheet.getByRole("button", { name: "Salvar 1 questão" }).click();
  expect(JSON.parse((await readSaved())!)).toEqual([items[0].versionId, items[1].versionId]);
  await sheet.getByRole("button", { name: "Editar respostas" }).click();
  await sheet.getByRole("button", { name: "Voltar à prova" }).click();
  await expect(toggle).toBeFocused();
  await expect(sheet).toBeHidden();
  await toggle.press("Enter");
  await expect(sheet.locator("h2")).toBeFocused();
  await expect(one.getByRole("button", { name: "B" })).toHaveAttribute("aria-pressed", "true");
  expect(writes).toEqual([]);
  await page.goto(ORIGIN + "/");
  await page.getByRole("button", { name: /Questões salvas.*2/ }).click();
  await expect(page.getByRole("dialog").getByRole("link", { name: /^Questão 01 / })).toHaveAttribute("href", path + "/q1");
});

test("sem armazenamento local, uma falha ao salvar preserva a conferência", async ({ page }) => {
  await page.goto(ORIGIN + "/enade/computacao/2095-bacharelado");
  await page.getByRole("button", { name: "Resolvi no papel" }).click();
  const sheet = page.locator("app-paper-sheet");
  await sheet.getByRole("button", { name: "B", exact: true }).first().click();
  await sheet.getByRole("button", { name: /Conferir/ }).click();
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith("caderno:saved:")) throw new DOMException("quota", "QuotaExceededError");
      write.call(this, key, value);
    };
  });
  await sheet.getByRole("button", { name: "Salvar 1 questão" }).click();
  await expect(sheet.getByRole("alert")).toContainText("não guardou");
  await expect(sheet.getByRole("link", { name: /Questão 1, marquei B/ })).toBeVisible();
});

test("o foco volta da folha aos PDFs abaixo do cabeçalho mesmo depois de ampliar o texto", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ORIGIN + "/enade/computacao/2095-bacharelado");
  const toggle = page.getByRole("button", { name: "Resolvi no papel" });
  await toggle.click();
  const sheet = page.locator("app-paper-sheet");
  await sheet.getByRole("button", { name: "B", exact: true }).first().click();
  await sheet.getByRole("button", { name: /Conferir/ }).click();
  const save = sheet.getByRole("button", { name: "Salvar 1 questão" });
  const sources = page.locator(".pe-sources a, .pe-sources button");
  for (const [width, size] of [[390, 100], [320, 200], [390, 100]]) {
    await page.setViewportSize({ width, height: 700 });
    await page.locator("html").evaluate((html, percent) => html.style.fontSize = percent + "%", size);
    await sheet.locator("h2").evaluate(el => el.scrollIntoView({ block: "start" }));
    await save.focus();
    const bottom = await page.locator("header").first().evaluate(el => el.getBoundingClientRect().bottom);
    for (const index of [2, 1, 0]) {
      await page.keyboard.press("Shift+Tab");
      const target = sources.nth(index);
      await expect(target).toBeFocused();
      await expect.poll(() => target.evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(bottom);
    }
  }
});

test("folha indisponível mantém o mapa e permite tentar de novo", async ({ page }) => {
  await page.goto(ORIGIN + "/enade/computacao/2095-bacharelado");
  await page.route("**/answer-sheet", route => route.fulfill({ status: 503 }), { times: 1 });
  await page.getByRole("button", { name: "Resolvi no papel" }).click();
  await expect(page.locator("app-paper-sheet [role=alert]")).toBeVisible();
  await page.getByRole("button", { name: "Tentar de novo" }).click();
  await expect(page.locator("app-paper-sheet .row")).toHaveCount(3);
  await page.getByRole("button", { name: "Voltar ao mapa" }).click();
  await expect(page.locator(".pe-map")).toBeVisible();
});

test("ajustes de leitura sem conta respeitam Esc, preferências locais e a redução do sistema", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ORIGIN + "/");
  const open = page.getByRole("button", { name: "Leitura e acessibilidade" });
  await open.focus();
  await open.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Leitura" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "125%" }).click();
  await dialog.getByLabel("Mais contraste").check();
  await dialog.getByLabel("Reduzir movimento").check();
  await expect(page.locator("html")).toHaveCSS("font-size", "20px");
  await expect(page.locator(".vt-book.is-aloft")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await page.reload();
  await expect(open).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-still", "");
  await expect(page.locator("html")).toHaveAttribute("data-contrast", "");
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.keyboard.press("Alt+0");
  await dialog.getByRole("button", { name: "Restaurar padrão" }).click();
  await dialog.getByRole("button", { name: "Concluir" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator("html")).toHaveCSS("font-size", "16px");
  await expect(page.locator(".vt-book.is-aloft")).toHaveCount(0);
});

test("a primeira visita, a busca e a edição não baixam a coleção completa", async ({ page }) => {
  const paths: URL[] = [];
  page.on("request", request => paths.push(new URL(request.url())));
  await page.goto(ORIGIN + "/");
  await expect(book(page, 2095)).toBeAttached();
  await search(page).fill(TERM);
  const rows = page.locator(".in-results a");
  await expect(rows.first()).toBeVisible();
  expect(paths.some(u => u.pathname === "/api/collection/index")).toBe(true);
  expect(paths.some(u => u.pathname === "/api/search" && u.searchParams.get("page") === "1" && u.searchParams.get("q") === TERM)).toBe(true);
  const map = page.waitForResponse(response => new URL(response.url()).pathname === "/api/collection/edition");
  await page.goto(ORIGIN + "/enade/computacao/2095-bacharelado");
  const response = await map;
  expect(response.status()).toBe(200);
  expect(new URL(response.url()).searchParams.get("path")).toBe("/enade/computacao/2095-bacharelado");
  expect(paths.filter(u => u.pathname === "/api/collection")).toHaveLength(0);
});

test("a continuação preserva as linhas já lidas e põe o foco no primeiro link novo", async ({ page }) => {
  // A API define o tamanho da página. Encurte a primeira para usar só os dois itens reais da fixture.
  let stale = true;
  await page.route(url => url.pathname === "/api/search" && url.searchParams.get("q") === TERM, async route => {
    const params = new URL(route.request().url()).searchParams;
    if (params.has("after")) {
      if (stale) return route.fulfill({ status: 409, json: { message: "A lista mudou." } });
      return route.continue();
    }
    const response = await route.fetch();
    const result = await response.json();
    result.page.items = result.page.items.slice(0, 1);
    result.page.next = result.page.items[0].question.versionId;
    await route.fulfill({ response, json: result });
  });
  await page.goto(ORIGIN + "/");
  await search(page).fill(TERM);
  const more = page.getByRole("button", { name: "Ver mais questões" });
  const links = page.locator(".in-results a");
  await expect(links).toHaveCount(1);
  const first = await links.first().getAttribute("href");
  await more.click();
  await expect(page.getByRole("alert")).toContainText("Não foi possível continuar");
  await expect(links.first()).toHaveAttribute("href", first!);
  stale = false;
  await page.getByRole("button", { name: "Atualizar busca" }).click();
  await more.click();
  await expect(links).toHaveCount(2);
  await expect(links.nth(1)).toBeFocused();
  await expect(links.first()).toHaveAttribute("href", first!);
  await expect(links.nth(1)).not.toHaveAttribute("href", first!);
  await expect(more).toHaveCount(0);
});

test("sem questões salvas, buscar mantém a página e leva o foco ao campo", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/", "/enade/computacao", "/questoes"]) {
    await page.goto(ORIGIN + path);
    await page.getByRole("button", { name: /Questões salvas/ }).press("Enter");
    const list = page.getByRole("dialog", { name: "Questões salvas" });
    await list.getByRole("button", { name: "Buscar questões" }).press("Enter");
    await expect(list).toBeHidden();
    await expect(page.getByRole("searchbox")).toBeFocused();
    expect(new URL(page.url()).pathname).toBe(path);
  }
});

test("sem discursivas, a alternativa abre as provas da trilha ativa", async ({ page }) => {
  await page.goto(ORIGIN + "/discursivas");
  const browse = page.getByRole("link", { name: /Abrir ENADE Computação/ });
  await expect(browse).toHaveAttribute("href", "/enade/computacao");
  await browse.press("Enter");
  await expect(search(page)).toBeVisible();
});

test("Salvas mantém a ordem, identifica cada edição uma vez e permite desfazer sem perder o foco", async ({ page }) => {
  const path = "/enade/computacao/2095-bacharelado";
  const map = await (await page.request.get(ORIGIN + "/api/collection/edition?path=" + path)).json();
  const other = await (await page.request.get(ORIGIN + "/api/collection/edition?path=" + path.replace("2095", "2094"))).json();
  const ids = [other.questions[0].versionId, map.questions[0].versionId, map.questions[1].versionId];
  const key = "caderno:saved:v1:guest";
  await page.goto(ORIGIN + "/");
  await page.evaluate(({ key, ids }) => localStorage.setItem(key, JSON.stringify(ids)), { key, ids });
  const trigger = page.getByRole("button", { name: /Questões salvas/ });
  await trigger.click();
  const list = page.getByRole("dialog", { name: "Questões salvas" });
  const links = list.getByRole("link");
  await expect(links).toHaveCount(3);
  await expect(list.locator("h3")).toHaveCount(2);
  await expect(links.nth(0)).toHaveAttribute("href", path + "/q2");
  await expect(links.nth(1)).toHaveAttribute("href", path + "/q1");
  await expect(links.nth(2)).toHaveAttribute("href", path.replace("2095", "2094") + "/q1");
  await page.setViewportSize({ width: 390, height: 280 });
  const scroll = list.locator(".entries");
  const heading = list.locator("h3").first();
  const top = await heading.evaluate(el => el.getBoundingClientRect().top);
  await scroll.evaluate(el => el.scrollTop = 40);
  expect(await scroll.evaluate(el => el.scrollTop)).toBe(40);
  expect(await heading.evaluate(el => el.getBoundingClientRect().top)).toBeCloseTo(top);
  await expect(list.getByRole("button", { name: "Fechar" })).toBeInViewport();
  await scroll.evaluate(el => el.scrollTop = 0);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.evaluate(() => document.documentElement.style.fontSize = "200%");
  expect(await list.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  // Os dois dígitos da referência devem continuar juntos com o texto a 200%.
  for (const number of await links.locator("b").all()) {
    expect(await number.evaluate(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getClientRects().length;
    })).toBe(1);
  }
  const remove = list.getByRole("button", { name: /Remover das salvas/ });
  await remove.nth(1).press("Enter");
  const undo = list.getByRole("button", { name: "Desfazer" });
  await expect(undo).toBeFocused();
  await expect(undo).toBeInViewport();
  await expect(links).toHaveCount(2);
  const extra = other.questions[1].versionId;
  // Outra aba acrescentou uma marcação entre remover e desfazer.
  await page.evaluate(({ key, extra }) => localStorage.setItem(key, JSON.stringify([...JSON.parse(localStorage.getItem(key)!), extra])), { key, extra });
  await undo.press("Enter");
  await expect(links).toHaveCount(4);
  await expect(remove.nth(2)).toBeFocused();
  await expect(remove.nth(2)).toBeInViewport();
  await expect(links.nth(2)).toHaveAttribute("href", path + "/q1");
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), key)).toEqual([...ids, extra]);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

test("a primeira marcação de outra aba chega à lista aberta e uma falha de gravação permite nova tentativa", async ({ page, context }) => {
  const path = "/enade/computacao/2095-bacharelado/q1";
  const requests: string[] = [];
  await page.route("**/api/collection", async route => {
    requests.push(route.request().url());
    if (requests.length === 1) return route.fulfill({ status: 503, json: {} });
    return route.continue();
  });
  await page.goto(ORIGIN + "/");
  await page.getByRole("button", { name: /Questões salvas/ }).click();
  const list = page.getByRole("dialog", { name: "Questões salvas" });
  await expect(list.getByText(/Use o marcador/)).toBeVisible();
  expect(requests).toEqual([]);

  const other = await context.newPage();
  await other.goto(ORIGIN + path);
  const mark = other.getByRole("button", { name: "Salvar questão", exact: true });
  await mark.click();
  await expect(list.getByRole("alert")).toContainText("Não foi possível consultar");
  await list.getByRole("button", { name: "Tentar novamente" }).click();
  const link = list.getByRole("link");
  await expect(link).toHaveAttribute("href", path);

  // Só uma gravação falha. A lista preserva a questão e a próxima tentativa funciona.
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith("caderno:saved:")) {
        Storage.prototype.setItem = write;
        throw new DOMException("quota", "QuotaExceededError");
      }
      write.call(this, key, value);
    };
  });
  const remove = list.getByRole("button", { name: /Remover das salvas/ });
  await remove.click();
  await expect(list.getByRole("alert")).toContainText("não guardou");
  await expect(link).toBeVisible();
  await remove.click();
  const undo = list.getByRole("button", { name: "Desfazer" });
  await expect(undo).toBeFocused();
  await expect(mark).toHaveAttribute("aria-pressed", "false");

  await mark.click();
  await expect(link).toHaveAttribute("href", path);
  await expect(undo).toHaveCount(0);
  await remove.click();
  await undo.click();
  await expect(link).toHaveAttribute("href", path);
  await expect(list.getByRole("alert")).toHaveCount(0);
  expect(requests).toHaveLength(2);
  await other.close();
});

test("o índice grande usa a mesma busca por banca e mostra todas as trilhas encontradas", async ({ page }) => {
  const tracks = (await (await page.request.get(ORIGIN + "/api/tracks")).json()).tracks;
  const source = tracks.find((track: { id: string }) => track.id === "enade-computacao");
  const index = await (await page.request.get(ORIGIN + "/api/collection/index")).json();
  const books = index.tracks.find((track: { id: string }) => track.id === source.id).editions;
  const catalog = Array.from({ length: 10 }, (_, n) => ({
    ...source, id: "curso-" + n, name: "Teste " + n, path: "/enade/curso-" + n,
    course: { slug: "curso-" + n, name: "Curso " + n },
  }));
  await page.route("**/api/tracks", route => route.fulfill({ json: { tracks: catalog } }));
  await page.route("**/api/collection/index", route => route.fulfill({ json: {
    tracks: catalog.map(track => ({ id: track.id, editions: [{ ...books[0], path: track.path + "/2095-bacharelado" }] })),
  } }));
  await page.goto(ORIGIN + "/");
  await expect(page.getByRole("searchbox")).toHaveCount(1);
  await page.getByRole("button", { name: "Buscar curso ou banca" }).press("Enter");
  await expect(search(page)).toBeFocused();
  await search(page).fill("inep");
  const matches = page.getByRole("navigation", { name: "Provas encontradas" });
  await expect(matches.getByRole("link")).toHaveCount(6);
  await matches.getByRole("button", { name: "Ver mais provas" }).press("Enter");
  await expect(matches.getByRole("link")).toHaveCount(10);
  await expect(matches.getByRole("link").nth(6)).toBeFocused();
});

test("swiping the covers changes the edition without following its link or locking vertical scroll", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    await page.goto(ORIGIN + "/");
    const front = page.locator(".in-pile");
    await expect(page.locator(".in-card.is-front.has-cover")).toBeVisible();
    const first = await front.getAttribute("href");
    const cdp = await page.context().newCDPSession(page);
    const swipe = async (dx: number, dy: number) => {
      const box = (await page.locator(".in-sheets").boundingBox())!;
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + dx, y: y + dy }] });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
    await swipe(-110, 8);
    await expect(front).not.toHaveAttribute("href", first!);
    await swipe(110, 0);
    await expect(front).toHaveAttribute("href", first!);
    await swipe(5, -110);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await expect(front).toHaveAttribute("href", first!);
    await expect(page).toHaveURL(ORIGIN + "/");
  } finally {
    await page.close();
  }
});

test("a busca no celular deixa a única questão à vista e Enter abre o resultado atual", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto(ORIGIN);
  const field = search(page);
  await field.click();
  await field.fill("árvore AVL");
  const link = page.locator(".in-results a");
  await expect(link).toHaveCount(1);
  await expect(link).toBeInViewport({ ratio: 1 });
  await field.press("Enter");
  await expect(page).toHaveURL(ORIGIN + "/enade/computacao/2095-bacharelado/q2");
  await page.goBack();
  await expect(field).toHaveValue("árvore AVL");
  await field.fill("outro assunto");
  await field.press("Enter");
  await expect(page.locator("#in-count")).toContainText("Nada sobre");
});

test("a primeira capa abre uma prova mesmo sem JavaScript", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  try {
    await page.goto(ORIGIN);
    const preview = page.locator("#page-preview");
    await expect(preview.locator("h1")).toHaveText("Qual prova você vai fazer?");
    await expect(preview.getByRole("navigation")).toHaveCount(0);
    await preview.getByRole("link", { name: "Ver provas" }).click();
    await expect(preview.getByRole("navigation").getByRole("link")).toHaveCount(YEARS.length);
    const front = preview.locator("a.in-stage");
    await expect(front.locator("img")).toHaveAttribute("fetchpriority", "high");
    await front.click();
    await expect(page).toHaveURL(ORIGIN + "/enade/computacao/2095-bacharelado");
    await expect(preview.locator("h1")).toContainText("2095");
  } finally {
    await page.close();
  }
});

test("o leque conserva a capa em foco quando a sessão chega", async ({ page }) => {
  let release!: () => void;
  const lock = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/session", async route => { await lock; await route.continue(); });
  await page.goto(ORIGIN, { waitUntil: "domcontentloaded" });
  const cover = page.locator("#page-preview .in-stage");
  try {
    await expect(cover).toBeInViewport();
    await cover.focus();
  } finally {
    release();
  }
  await expect(page.locator("#page-preview")).toHaveCount(0);
  await expect(page.locator("a.in-pile")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(ORIGIN + "/enade/computacao/2095-bacharelado");
});

test("se a sessão falhar, os links públicos da entrada continuam disponíveis", async ({ page }) => {
  await page.route("**/api/session", route => route.abort());
  await page.goto(ORIGIN);
  await expect(page.locator("app-root .notice")).toBeAttached();
  const front = page.locator("#page-preview a.in-stage");
  await expect(front).toBeVisible();
  await front.click();
  await expect(page.locator("#page-preview h1")).toContainText("2095");
});

for (const account of [false, true]) {
  test(`retorno com cookie em Path=/: ${account ? "a conta reserva o menu" : "o visitante mantém a prévia sem menu"}`, async ({ page, context }) => {
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.request.post(ORIGIN + "/api/session", { data: {} });
    if (account) {
      const response = await page.request.post(ORIGIN + "/api/auth/register", {
        data: { email: `landing-${randomUUID()}@example.invalid`, name: "Pessoa Teste", password: randomUUID() + "!Az" },
      });
      expect(response.status()).toBe(201);
    }
    // No ambiente de teste o cookie nasce em /api. Movê-lo, sem manter duas cópias.
    const cookie = (await context.cookies()).find(c => c.name === "enade_session")!;
    await context.clearCookies();
    await context.addCookies([{ ...cookie, path: "/" }, { name: "tema", value: "claro", url: ORIGIN }]);
    let release!: () => void;
    const lock = new Promise<void>(resolve => { release = resolve; });
    await page.route("**/api/session", async route => { await lock; await route.continue(); });
    const preview = page.locator("#page-preview");
    const main = page.locator("app-root main");
    let startX: number;
    try {
      const response = await page.goto(ORIGIN, { waitUntil: "domcontentloaded" });
      expect(response!.headers()["cache-control"]).toBe("no-store");
      await expect(main).toBeAttached();
      await expect(page.locator(".opening-home")).toHaveCount(account ? 1 : 0);
      if (account) await expect(preview).toHaveCount(0);
      else await expect(preview.locator(".in-stage")).toBeVisible();
      startX = await (account ? main : preview.locator("main")).evaluate(el => el.getBoundingClientRect().x);
    } finally {
      release();
    }
    await expect(page.locator(account ? "app-study-navigation" : "a.in-pile")).toBeVisible();
    const endX = await main.evaluate(el => el.getBoundingClientRect().x);
    expect(Math.abs(endX - startX)).toBeLessThanOrEqual(1);
  });
}

// A prévia já responde ao teclado. A versão da última questão chega no mapa,
// separadamente do índice que desenha a estante.
for (const width of [390, 1440]) {
  test(`a retomada não desloca a busca quando o índice chega antes do mapa a ${width} px`, async ({ page, context }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 960 });
    const path = "/enade/computacao/2095-bacharelado/q3";
    await page.goto(ORIGIN + path);
    await expect(page.getByRole("radio").first()).toBeVisible();
    const cookie = (await context.cookies()).find(c => c.name === "enade_session")!;
    await context.clearCookies();
    await context.addCookies([{ ...cookie, path: "/" }]);
    let release!: () => void;
    const lock = new Promise<void>(resolve => { release = resolve; });
    await page.route("**/api/collection/edition?*", async route => {
      const response = await route.fetch();
      await lock;
      await route.fulfill({ response });
    }, { times: 1 });
    try {
      await page.goto(ORIGIN, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => !!document.querySelector("app-landing .vt-book"));
      // Duas pinturas com o índice pronto e o mapa pendente.
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const cover = page.locator("#page-preview .in-stage");
      await expect(cover).toBeVisible();
      await cover.focus();
    } finally {
      release();
    }
    await expect(page.locator(".continue-title")).toHaveText("Algoritmos");
    await expect(page.locator(".continue-reference")).toContainText("Questão 3 · Última");
    await expect(page.locator(".in-flight .in-card")).toHaveCount(0);
    await expect(book(page, 2095)).toBeFocused();
    const shift = await page.evaluate(async () => {
      await document.fonts.ready;
      type Shift = PerformanceEntry & { value: number; hadRecentInput: boolean };
      let total = 0;
      const observer = new PerformanceObserver(list => {
        for (const entry of list.getEntries() as Shift[]) if (!entry.hadRecentInput) total += entry.value;
      });
      observer.observe({ type: "layout-shift", buffered: true });
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      observer.disconnect();
      return total;
    });
    expect(shift).toBeLessThanOrEqual(0.1);
    await page.getByRole("button", { name: "Continuar", exact: true }).press("Enter");
    await expect(page).toHaveURL(ORIGIN + path);
    await expect(page.locator("app-study-reader h1")).toBeFocused();
  });
}

test("um mapa travado não impede retomar a questão publicada no índice", async ({ page }) => {
  const path = "/enade/computacao/2095-bacharelado/q2";
  await page.goto(ORIGIN + path);
  await expect(page.getByRole("radio").first()).toBeVisible();
  let release!: () => void;
  const lock = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/collection/edition?*", async route => { await lock; await route.abort(); });
  try {
    await page.goto(ORIGIN, { waitUntil: "domcontentloaded" });
    await expect(book(page, 2095)).toBeAttached();
    const resume = page.getByRole("button", { name: "Continuar", exact: true });
    await expect(resume).toBeVisible({ timeout: 2500 });
    await expect(page.locator(".continue-reference")).toHaveText("ENADE 2095 · Questão 2");
    await resume.click();
    await expect(page).toHaveURL(ORIGIN + path);
    await expect(page.getByRole("radio").first()).toBeVisible();
  } finally {
    release();
  }
});

test("a retomada não oferece uma versão substituída nem uma questão ausente do índice", async ({ page }) => {
  const path = "/enade/computacao/2095-bacharelado";
  await page.goto(ORIGIN + path + "/q2");
  await expect(page.getByRole("radio").first()).toBeVisible();
  await page.evaluate(() => {
    const key = "enade:resume:guest";
    const place = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key, JSON.stringify({ ...place, id: "versao-antiga", completed: true }));
  });
  await page.goto(ORIGIN);
  await expect(page.locator(".in-card.is-front img")).toBeVisible();
  await expect(page.locator(".continue-study")).toHaveCount(0);

  await page.evaluate(path => {
    const key = "enade:resume:guest";
    const place = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key, JSON.stringify({ ...place, path: path + "/q4" }));
  }, path);
  await page.route("**/api/collection/edition?*", route => route.fulfill({ status: 503 }));
  await page.reload();
  await expect(page.locator(".in-card.is-front img")).toBeVisible();
  await expect(page.locator(".continue-study")).toHaveCount(0);
});

test("o modelo da prévia não é um documento público", async ({ request }) => {
  for (const folder of ["templates", ".templates"]) {
    const response = await request.get(ORIGIN + "/" + folder + "/landing-preview.html");
    expect(response.status()).toBe(404);
  }
});

test("a entrada permite tentar de novo sem perder as provas na falha de sessão", async ({ page }) => {
  await page.route("**/api/session", route => route.abort(), { times: 1 });
  await page.goto(ORIGIN);
  const retry = page.getByRole("button", { name: "Tentar novamente" });
  await expect(retry).toBeVisible();
  await expect(page.locator("#page-preview .in-stage")).toBeVisible();
  await retry.press("Enter");
  await expect(page.locator("#page-preview")).toHaveCount(0);
  await expect(page.locator("a.in-pile")).toBeVisible();
});
