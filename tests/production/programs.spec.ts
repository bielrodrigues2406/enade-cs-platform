import "dotenv/config";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { expect, test, type Page } from "@playwright/test";
import { catalogRowLabel } from "../../apps/web/src/catalog-row";
import { insertExam, insertOfficial, removeTestExams } from "../fixtures/official-questions";
import { startApiServer, type ApiServer } from "./api-server";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const track = "enade-computacao";
const path = "/enade/computacao";
const years = [2087, 2088];
let api: ApiServer;
const ids = new Map<string, string[]>();

async function clean() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`DELETE FROM practice_attempt WHERE id IN (
      SELECT i.attempt_id FROM practice_item i JOIN question_version v ON i.version_id=v.id
      JOIN source_document d ON v.exam_source_id=d.id
      WHERE d.title='TEST ONLY prova' AND d.exam_family_id='ENADE' AND d.year=ANY($1::int[])
    )`, [years]);
    for (const year of years) await removeTestExams(client, "ENADE", year);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/** Cria a conta pela API, a partir da visita aberta, como faz o formulário. */
async function register(page: Page) {
  const response = await page.request.post(api.origin + "/api/auth/register", {
    headers: { Origin: api.origin },
    data: { email: `curso-${randomUUID()}@example.invalid`, name: "Pessoa Teste", password: randomUUID() + "!Az" },
  });
  expect(response.status()).toBe(201);
}

test.beforeAll(async () => {
  await clean();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const modality of ["BACHARELADO", "LICENCIATURA"]) {
      const sources = [];
      for (const year of years) {
        const exam = await insertExam(client, "ENADE", year, "computacao", modality);
        sources.push(exam.id);
        for (let n = 1; n <= 3; n++) {
          await insertOfficial(client, exam, n, "Algoritmos", `TEST ONLY ${modality} ${year} ${n} percursos`);
        }
      }
      ids.set(modality.toLowerCase(), sources);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  api = await startApiServer(4354, { EXAM_FAMILIES: "ENADE,POSCOMP" });
});

test.afterAll(async () => {
  await api?.stop();
  await clean();
  await pool.end();
});

test("a busca só amplia o curso a pedido e o Banco mantém a escolha", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(api.origin + path);
  const row = page.getByRole("button", { name: /Bacharelado.*provas/ });
  await row.press("Enter");
  await expect(page.locator(".books a")).toHaveCount(2);
  await expect(page.locator('.books a[href*="licenciatura"]')).toHaveCount(0);
  await page.goBack();
  await expect(row).toBeVisible();
  await page.getByRole("button", { name: /Licenciatura.*provas/ }).click();
  const input = page.getByRole("searchbox");
  await input.fill("percursos");
  await expect(page.locator("#in-count")).toContainText("6 questões");
  await page.getByRole("button", { name: /Ampliar para toda/ }).click();
  await expect(page.locator("#in-count")).toContainText("12 questões");
  await page.getByRole("button", { name: "Voltar ao meu curso" }).click();
  await expect(page.locator("#in-count")).toContainText("6 questões");
  const catalog = page.waitForResponse(r => r.url().includes("/api/catalog?"));
  await page.getByRole("button", { name: /Banco de questões deste curso/ }).click();
  const { items, total } = await (await catalog).json();
  expect(total).toBe(6);
  expect(items.every((item: { editionId: string }) => ids.get("licenciatura")!.includes(item.editionId))).toBe(true);
  await page.reload();
  await expect(page.locator("app-catalog-scope button").first()).toContainText("Licenciatura");
});

test("a busca leva ao curso pelo nome e o vazio oferece os outros cursos", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(api.origin + "/");
  const input = page.getByRole("searchbox");
  const found = page.getByRole("navigation", { name: "Provas encontradas" }).getByRole("link");
  const count = page.locator("#in-count");
  // A palavra também está nas questões: o curso aparece acima delas e o Enter não escolhe pela pessoa.
  await input.fill("licenciatura");
  await expect(count).toContainText("6 questões");
  await expect(found).toHaveCount(1);
  await input.press("Enter");
  await expect(page).toHaveURL(api.origin + "/");
  const searched = page.waitForResponse(r => r.url().includes("/api/search?q=enade"));
  await input.fill("enade licenciatura");
  await searched;
  await expect(count).toHaveAttribute("aria-busy", "false");
  await expect(count).toContainText("Um curso encontrado");
  await input.press("Enter");
  await expect(page).toHaveURL(api.origin + path + "?curso=licenciatura");
  await expect(page.locator(".books a")).toHaveCount(2);
  await page.goBack();
  await expect(input).toHaveValue("enade licenciatura");

  await page.goto(api.origin + path + "?curso=licenciatura");
  await input.fill("BACHARELADO percursos");
  await expect(page.locator("#in-count")).toContainText("neste curso");
  await page.getByRole("button", { name: "Buscar em toda a Computação" }).click();
  await expect(page.locator("#in-count")).toContainText("6 questões");
  // O próprio curso não aparece como destino dentro dele.
  await input.fill("licenciatura");
  await expect(found).toHaveCount(0);
});

test("a retomada guarda uma posição por habilitação", async ({ page }) => {
  for (const id of ids.keys()) {
    await page.goto(api.origin + path + "?curso=" + id);
    await page.locator(".books a").first().click();
    await page.getByRole("link", { name: "Começar na questão 01" }).click();
    await expect(page.getByRole("radio").first()).toBeVisible();
  }
  for (const id of ids.keys()) {
    await page.goto(api.origin + path + "?curso=" + id);
    await expect(page.locator("app-program-shelf .resume")).toHaveAttribute("href", path + "/2088-" + id + "/q1");
  }
  // Na entrada, só o curso distingue duas provas do mesmo ano.
  await page.goto(api.origin + "/");
  await expect(page.locator(".continue-reference")).toHaveText(/^ENADE 2088 · .*Licenciatura · Questão 1$/);
});

test("o curso limita dados, sugestões e treinos e não aceita alargamento por erro", async ({ page }) => {
  await page.goto(api.origin + path);
  await expect(page.locator("app-program-shelf")).toBeVisible();
  const get = (route: string) => page.request.get(api.origin + "/api/" + route);
  for (const id of ids.keys()) {
    const scope = "?track=" + track + "&program=" + id;
    const result = await (await get("search" + scope + "&q=percursos&page=1")).json();
    expect(result.total).toBe(6);
    expect(result.editions.every((e: { path: string }) => e.path.endsWith("-" + id))).toBe(true);
    const practice = await (await get("practice" + scope)).json();
    expect(practice.total).toBe(6);
    const progress = await (await get("me/progress" + scope)).json();
    expect(progress.areas.find((a: { area: string }) => a.area === "Algoritmos").published).toBe(6);
    const dossier = await (await get("tracks/" + track + "?program=" + id)).json();
    expect(dossier.editions.map((e: { id: string }) => e.id)).toEqual(ids.get(id)!.slice().reverse());
    for (const route of ["review", "editions", "discursive"]) expect((await get(route + scope)).ok()).toBe(true);
  }
  for (const bad of ["search?program=bacharelado", "practice?track=poscomp&program=licenciatura",
    "catalog?track=" + track + "&program=desconhecido", "search?track=" + track + "&program=a&program=b"]) {
    expect((await get(bad)).status()).toBe(400);
  }
});

test("o treino exclui o outro curso inclusive quando a pessoa repete uma solicitação", async ({ page }) => {
  await page.goto(api.origin + path);
  await expect(page.locator("app-program-shelf")).toBeVisible();
  const requestId = randomUUID();
  const practice = (program: string) => page.request.post(api.origin + "/api/practice", {
    headers: { Origin: api.origin }, data: { track, program, area: null, size: 3, requestId },
  });
  const response = await practice("licenciatura");
  expect(response.ok()).toBe(true);
  const data = await response.json();
  expect(data.items).toHaveLength(3);
  for (const item of data.items) expect(item.question.prompt).toContain("LICENCIATURA");
  expect((await (await practice("licenciatura")).json()).id).toBe(data.id);
  expect((await practice("bacharelado")).status()).toBe(409);
});

test("sem curso, o início pergunta qual é antes de sugerir uma questão", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const home = page.locator("app-home");
  await page.goto(api.origin + path + "?curso=todos");
  await register(page);
  await page.goto(api.origin + "/");
  await expect(home.getByRole("heading", { level: 1 })).toHaveText("Qual é o seu curso?");
  await expect(home.getByRole("button", { name: /Começar a resolver|^Resolver/ })).toHaveCount(0);
  await home.getByRole("button", { name: "Escolher o curso" }).click();
  await page.getByRole("button", { name: /Licenciatura.*provas/ }).click();
  await expect(page.locator(".books a")).toHaveCount(2);
  const catalog = page.waitForResponse(r => r.url().includes("/api/catalog?") && r.url().includes("program=licenciatura"));
  await page.goto(api.origin + "/");
  const { suggestions } = await (await catalog).json();
  await expect(home.getByRole("heading", { level: 1 })).toHaveText(catalogRowLabel(suggestions[0]).heading);
});

test("a conta nova leva o curso do visitante e cada conta guarda o seu", async ({ page }) => {
  const chosen = page.locator("app-catalog-scope button").first();
  await page.goto(api.origin + path + "?curso=licenciatura");
  await expect(page.locator(".books a")).toHaveCount(2);
  await register(page);
  await page.goto(api.origin + "/questoes");
  await expect(chosen).toContainText("Licenciatura");
  await page.goto(api.origin + path + "?curso=bacharelado");
  await expect(page.locator(".books a")).toHaveCount(2);

  // Outra conta no mesmo navegador parte do que o visitante escolheu, não do curso da conta anterior.
  await page.context().clearCookies();
  await page.goto(api.origin + "/");
  await register(page);
  await page.goto(api.origin + "/questoes");
  await expect(chosen).toContainText("Licenciatura");

  // Quem prefere todos os cursos não recebe de volta a escolha do visitante.
  await page.goto(api.origin + path + "?curso=todos");
  await expect(page.locator("app-program-shelf")).toBeVisible();
  await page.goto(api.origin + "/questoes");
  await expect(chosen).not.toContainText("Licenciatura");
});

test("o treino aberto em outro curso continua na frente", async ({ page }) => {
  await page.goto(api.origin + path + "?curso=licenciatura");
  await register(page);
  const started = await page.request.post(api.origin + "/api/practice", {
    headers: { Origin: api.origin }, data: { track, program: "licenciatura", area: null, size: 3, requestId: randomUUID() },
  });
  expect(started.ok()).toBe(true);
  await page.goto(api.origin + path + "?curso=bacharelado");
  await expect(page.locator(".books a")).toHaveCount(2);
  await page.goto(api.origin + "/");
  await page.locator("app-home").getByRole("button", { name: /^Retomar:/ }).click();
  await expect(page.locator("app-exam")).toContainText("LICENCIATURA");
});
