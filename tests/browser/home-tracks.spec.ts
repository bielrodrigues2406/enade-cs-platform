import { test, expect } from "@playwright/test";
import { signUp } from "./session-helpers";

// O início segue a prova aberta (docs/DESIGN-CADERNO.md §5.2): título
// e extras do ENADE Computação mudam com a trilha. Trilhas simuladas,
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
test("the home follows the open exam and keeps ENADE extras out of POSCOMP", async ({ page, context }) => {
  await signUp(context);
  await page.route("**/api/tracks", (route) => route.fulfill({ json: { tracks: TRACKS } }));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");

  const title = page.getByRole("heading", { level: 1 });
  const promo = page.locator("app-home").getByText("Gabarito do ENADE 2026");
  await expect(page.locator(".cover-exam")).toContainText("ENADE");
  await expect(title).not.toBeEmpty();
  await expect(promo).toBeVisible();

  const change = page.getByRole("button", { name: "Escolher outra prova", exact: true });
  await change.click();
  await expect(page.getByRole("dialog", { name: "Escolha a prova" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator("header").getByRole("button", { name: /^Prova aberta: ENADE Computação\./ }).click();
  await page.getByRole("dialog", { name: "Escolha a prova" }).getByRole("button", { name: /^Estudar .*POSCOMP Computação/ }).click();

  await expect(page.locator(".cover-exam")).toContainText("POSCOMP");
  await expect(title).not.toBeEmpty();
  await expect(promo).toHaveCount(0);
  await expect(page.locator("app-home").getByRole("button", { name: /^Ler as/ })).toHaveCount(0);
  await expect(page.locator("app-home")).not.toContainText("ENADE");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.goto("/biblioteca");
  const map = page.locator("app-core-map");
  await expect(map.getByRole("list", { name: "Áreas em ordem alfabética" })).toBeVisible();
  await expect(map.locator(".core-row-weight, .core-first, .core-general")).toHaveCount(0);
  await expect(map).not.toContainText(/ENADE|2005|2021/);
  await map.getByRole("button", { name: /^Algoritmos: 13 lições/ }).first().click();
  await expect(page.locator(".core-lesson-link").first()).toBeVisible();
  await expect(page.locator(".core-history, .core-confidence")).toHaveCount(0);
});
