import { test, expect } from "@playwright/test";
import { signUp } from "./session-helpers";

// O início segue a prova aberta (docs/DESIGN-CADERNO.md §5.2): título, formato
// e extras do ENADE Computação mudam com a trilha. Trilhas e dossiês simulados,
// porque o banco de teste não tem prova oficial publicada.

const family = (id: string, name: string, fullName: string, authorCredit: string) => ({ id, slug: id.toLowerCase(), name, fullName, authorCredit });
const counts = (official: number, discursive: number) => ({ official, authored: 0, generated: 0, discursive, editions: 4, fullExams: 4 });
const TRACKS = [
  {
    id: "enade-computacao", path: "/enade/computacao", name: "ENADE Computação", description: "",
    family: family("ENADE", "ENADE", "Exame Nacional de Desempenho dos Estudantes", "Inep"),
    course: { slug: "computacao", name: "Computação" }, counts: counts(246, 39), available: true,
  },
  {
    id: "poscomp", path: "/poscomp", name: "POSCOMP", description: "",
    family: family("POSCOMP", "POSCOMP", "Exame Nacional para Ingresso na Pós-Graduação em Computação", "SBC"),
    course: { slug: "computacao", name: "Computação" }, counts: counts(274, 0), available: true,
  },
];
const FORMATS: Record<string, object[]> = {
  "enade-computacao": [
    { id: "enade-2026", yearFrom: 2026, yearTo: 2100, modality: null, minutes: 240, questionCount: 45, optionCount: 4,
      blocks: [{ label: "Formação Geral", first: 1, last: 15 }, { label: "Componente específico", first: 16, last: 45 }] },
    { id: "enade-2004", yearFrom: 2004, yearTo: 2025, modality: null, minutes: 240, questionCount: null, optionCount: 5, blocks: [] },
  ],
  poscomp: [
    { id: "poscomp-2026", yearFrom: 2026, yearTo: 2100, modality: null, minutes: 240, questionCount: 70, optionCount: 4,
      blocks: [{ label: "Matemática", first: 1, last: 20 }, { label: "Fundamentos da Computação", first: 21, last: 50 }, { label: "Tecnologia de Computação", first: 51, last: 70 }] },
  ],
};

test("the home follows the open exam and keeps ENADE extras out of POSCOMP", async ({ page, context }) => {
  await signUp(context);
  // Cinco dias depois do ENADE 2026: sem contagem regressiva e sem anúncio permanente.
  // Avançar o relógio normalmente durante o carregamento mínimo da lição.
  await page.clock.install({ time: new Date(2026, 11, 4, 20, 0) });
  await page.route("**/api/tracks", (route) => route.fulfill({ json: { tracks: TRACKS } }));
  await page.route("**/api/tracks/*", (route) => {
    const id = new URL(route.request().url()).pathname.split("/").pop()!;
    const track = TRACKS.find((item) => item.id === id);
    return track
      ? route.fulfill({ json: { track, pageTitle: track.name, areas: [], formats: FORMATS[id], editions: [], years: null } })
      : route.fulfill({ status: 404, json: { message: "Trilha não encontrada." } });
  });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");

  const title = page.getByRole("heading", { level: 1 });
  const promo = page.getByRole("link", { name: /Gabarito do ENADE 2026 disponível/ });
  await expect(page.locator(".cover-date")).toContainText("ENADE");
  await expect(title).not.toBeEmpty();
  await expect(promo).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Formato da prova" })).toBeVisible();
  await expect(page.getByText("45 questões · 4 h · 4 alternativas")).toBeVisible();
  await expect(page.getByRole("img", { name: "Mapa da prova: 15 questões de Formação Geral e 30 questões de Componente específico." })).toBeVisible();

  const change = page.getByRole("button", { name: "Escolher outra prova", exact: true });
  await change.click();
  await expect(page.getByRole("dialog", { name: "Escolha a prova" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator("header").getByRole("button", { name: /^Prova aberta: ENADE Computação\./ }).click();
  await page.getByRole("dialog", { name: "Escolha a prova" }).getByRole("button", { name: /^Estudar POSCOMP,/ }).click();

  await expect(page.locator(".cover-date")).toContainText("POSCOMP");
  await expect(title).not.toBeEmpty();
  await expect(page.getByText("70 questões · 4 h · 4 alternativas")).toBeVisible();
  await expect(page.getByRole("img", { name: "Mapa da prova: 20 questões de Matemática, 30 questões de Fundamentos da Computação e 20 questões de Tecnologia de Computação." })).toBeVisible();
  await expect(promo).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Estudar na Biblioteca" })).toHaveCount(0);
  // As novidades são do produto inteiro; o resto do início vem da prova aberta.
  const enadeOutsideNews = await page.locator("app-home").evaluate((home) => {
    const copy = home.cloneNode(true) as HTMLElement;
    copy.querySelector(".home-news")?.remove();
    return copy.textContent?.match(/ENADE/g)?.length ?? 0;
  });
  expect(enadeOutsideNews).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.goto("/biblioteca");
  const map = page.locator("app-core-map");
  await expect(map.getByRole("list", { name: "Áreas em ordem alfabética" })).toBeVisible();
  await expect(map.locator(".core-row-weight, .core-first, .core-general")).toHaveCount(0);
  await expect(map).not.toContainText(/ENADE|2005|2021/);
  await map.getByRole("button", { name: /^Algoritmos, 13 lições/ }).first().click();
  await expect(page.locator(".core-lesson-link").first()).toBeVisible();
  await expect(page.locator(".core-history, .core-confidence, .core-hits")).toHaveCount(0);
  await page.locator(".core-lesson-link").first().click();
  await expect(page.locator("#lesson-enade-title")).toContainText("Questões relacionadas");
  await page.goto("/discursivas");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("POSCOMP");
  await expect(page.locator("app-discursive")).toHaveCount(0);
  await page.getByRole("button", { name: "Ver questões objetivas" }).click();
  await expect(page).toHaveURL(/\/questoes/);
});
