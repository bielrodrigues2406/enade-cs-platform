import { test, expect } from "@playwright/test";
import { signUp } from "./session-helpers";

// Aulas/Turmas foram desativadas da interface pública (D21 / ADR-015) para
// manter o produto focado em estudo aberto e sem resíduo institucional do IFSP.
// As tabelas e contratos de API permanecem preservados no banco (tests/lessons.test.ts).

test("classes and attendance are hidden from navigation and /aulas falls back to the question bank", async ({ page, context }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Estude pelas provas que já caíram.", level: 1 })).toBeVisible();
  await expect(page.getByText("Aulas e presença")).toHaveCount(0);

  await signUp(context);
  await page.goto("/questoes");
  const nav = page.getByRole("navigation", { name: "Estudo", exact: true });
  await expect(nav).toBeVisible();
  // Conquistas fica em "Revisar", sem grupo recolhido.
  await expect(nav.getByRole("region", { name: "Revisar" }).getByRole("link", { name: "Conquistas", exact: true })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Aulas", exact: true })).toHaveCount(0);

  await page.goto("/aulas");
  await expect(page).toHaveURL(/\/questoes$/);
  await expect(page.locator("app-lessons")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Banco de questões", exact: true })).toBeVisible();
});
