import { navigateTo } from "./navigation-helpers";
import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";
import { test, expect } from "@playwright/test";

// Prova TEST ONLY de 2096: objetivas 1 a 21 sem a 5 e cinco discursivas. Como no
// formato do ENADE desde 2026, as objetivas 1 a 15 são de Formação Geral. Nada
// real é publicado ou alterado.
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prefix = `test-only-edition-${randomUUID()}`;
const numbers = Array.from({ length: 21 }, (_, i) => i + 1).filter((n) => n !== 5);
const [exam, key, standard] = [randomUUID(), randomUUID(), randomUUID()];
const reviewer = randomUUID();
const discursiveIds = Array.from({ length: 5 }, (_, i) => `discursive-${exam.replace(/-/g, "").slice(0, 12)}-d${i + 1}`);

test.beforeAll(async () => {
  const bytes = await readFile("tests/fixtures/test-only-question.webp");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const file = path.join(process.env.QUESTION_ASSET_DIR || path.resolve(".local/question-assets"), sha256.slice(0, 2), `${sha256}.webp`);
  if (!(await stat(file).catch(() => null))) { await mkdir(path.dirname(file), { recursive: true }); await writeFile(file, bytes); }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const [id, kind] of [[exam, "EXAM"], [key, "ANSWER_KEY"], [standard, "RESPONSE_STANDARD"]]) await client.query(
      `INSERT INTO source_document(id,title,official_url,kind,year,area,modality,sha256,byte_size,page_count,
         status,verification_origin,assisted_verifier,reviewed_at,is_final,key_finality)
       VALUES($1,$2,$3,$4,2096,'TEST ONLY Computação','BACHARELADO',$5,64,2,'VERIFIED','ASSISTED','test-only-reviewer',now(),$6,$7)`,
      [id, `ENADE 2096 · TEST ONLY ${kind}`, `https://download.inep.gov.br/enade/test-fixtures/${id}.pdf`, kind,
        createHash("sha256").update(`TEST ONLY ${id}`).digest("hex"), kind === "ANSWER_KEY", kind === "ANSWER_KEY" ? "ONLY_PUBLISHED" : null],
    );
    for (const n of numbers) {
      const parent = `${prefix}-${n}`, version = `${parent}-v1`;
      await client.query("INSERT INTO editorial_question(id,origin,official_exam_id,official_question_number) VALUES($1,'OFFICIAL',$2,$3)", [parent, exam, n]);
      await client.query(
        `INSERT INTO question_version(id,question_id,title,topic,prompt,origin,editorial_status,explanation,correct_option_id,
           author_credit,explanation_credit,exam_source_id,key_source_id,source_page,source_question_number,key_page,
           presentation,review_origin,assisted_extractor,assisted_reviewer,reviewed_at)
         VALUES($1,$2,$3,$4,$5,'OFFICIAL','DRAFT','TEST ONLY explicação.','A','Inep','TEST ONLY',$6,$7,1,$8,1,'TEXT','ASSISTED',
           'test-only-extractor','test-only-reviewer',now())`,
        [version, parent, `ENADE 2096 · Questão ${n}`, n <= 15 ? "Formação Geral" : "Redes", `TEST ONLY enunciado ${n}.`, exam, key, n],
      );
      for (const [position, option] of ["A", "B", "C", "D", "E"].entries())
        await client.query("INSERT INTO question_option(question_id,id,text,position) VALUES($1,$2,$3,$4)", [version, option, `TEST ONLY ${option}`, position]);
      await client.query("UPDATE question_version SET editorial_status='PUBLISHED' WHERE id=$1", [version]);
      await client.query("UPDATE editorial_question SET current_version_id=$2 WHERE id=$1", [parent, version]);
    }
    await client.query("INSERT INTO study_identity(id) VALUES($1)", [reviewer]);
    await client.query("INSERT INTO account(identity_id,email,password_hash) VALUES($1,$2,$3)",
      [reviewer, `edition-${reviewer}@example.invalid`, `scrypt$131072$8$1$${"0".repeat(32)}$${"0".repeat(64)}`]);
    await client.query("INSERT INTO question_asset(sha256,media_type,byte_size,width,height) VALUES($1,'image/webp',$2,760,240) ON CONFLICT DO NOTHING", [sha256, bytes.length]);
    for (const [i, id] of discursiveIds.entries()) {
      await client.query(
        `INSERT INTO discursive_question(id,exam_source_id,standard_source_id,year,modality,number,area,criteria,reviewed_by)
         VALUES($1,$2,$3,2096,'BACHARELADO',$4,$5,'[{"label":null,"points":10}]',$6)`,
        [id, exam, standard, i + 1, i < 2 ? "Formação Geral" : "Redes", reviewer]);
      for (const part of ["PROMPT", "STANDARD"]) await client.query(
        "INSERT INTO discursive_image(question_id,part,position,asset_sha256,source_page,box,dpi) VALUES($1,$2,1,$3,1,'{30,60,410,186}',200)",
        [id, part, sha256]);
    }
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
});
test.afterAll(async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const owners = (await client.query("SELECT DISTINCT owner_id FROM practice_attempt WHERE exam_source_id=$1", [exam])).rows.map((r) => r.owner_id);
    await client.query("DELETE FROM practice_attempt WHERE exam_source_id=$1", [exam]);
    await client.query("DELETE FROM discursive_question WHERE id=ANY($1::text[])", [discursiveIds]);
    await client.query("DELETE FROM editorial_question WHERE official_exam_id=$1", [exam]);
    await client.query("DELETE FROM source_document WHERE id=ANY($1::uuid[])", [[exam, key, standard]]);
    await client.query("DELETE FROM account WHERE identity_id=$1", [reviewer]);
    await client.query("DELETE FROM browser_session WHERE identity_id=ANY($1::uuid[])", [[...owners, reviewer]]);
    await client.query("DELETE FROM study_identity WHERE id=ANY($1::uuid[]) AND NOT EXISTS(SELECT 1 FROM account a WHERE a.identity_id=study_identity.id)", [[...owners, reviewer]]);
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); await pool.end(); }
});

test("a student takes the full edition exam with a countdown, pauses, leaves safely, writes the discursive and sees results by block", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/provas");
  await expect(page.getByRole("heading", { name: "Provas completas", level: 1 })).toBeVisible();
  const editions = page.getByRole("region", { name: "Edições disponíveis" });
  const row = editions.getByRole("listitem").filter({ hasText: "ENADE 2096" });
  await expect(row).toContainText("20 objetivas · 5 discursivas");
  await expect(row).toContainText("Questão 5 indisponível nesta edição.");
  // A edição de teste não tem folha de rosto. A primeira questão não pode virar capa.
  await expect(row.locator("img")).toHaveCount(0);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({ path: "test-results/edition-setup-1280.png", fullPage: true });
  await row.getByRole("button", { name: "Fazer esta prova ENADE 2096 · TEST ONLY Computação", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Começar a prova de 2096?" })).toContainText(/você pode pausar/i);
  await page.getByRole("button", { name: "Começar agora" }).click();

  await expect(page.getByRole("heading", { name: "Questão 1 de 20", level: 1 })).toBeVisible();
  await expect(page.locator(".practice-clock time")).toHaveText(/^3:59:\d\d$/);
  // Sala de prova: com o cronômetro correndo, o índice recolhe para o Menu e a questão não mostra o assunto.
  await expect(page.getByRole("navigation", { name: "Estudo", exact: true })).toBeHidden();
  await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeVisible();
  await expect(page.locator("app-question-content .question-subject")).toHaveCount(0);
  const saved = page.waitForResponse((r) => r.url().includes("/items/1") && r.request().method() === "PUT");
  await page.getByRole("radio").first().check();
  expect((await saved).status()).toBe(200);

  // Pausar esconde as questões e para o tempo.
  await page.getByRole("button", { name: "Pausar prova" }).click();
  await expect(page.getByRole("heading", { name: "Prova pausada" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Prova pausada" })).toBeFocused();
  await expect(page.getByRole("navigation", { name: "Estudo", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Continuar prova" }).click();
  // O título também aparece na pausa; só o botão de pausar mostra que o servidor retomou a prova.
  await expect(page.getByRole("button", { name: "Pausar prova" })).toBeVisible();
  // Recarregar (ou fechar) a página pede confirmação, pausa e não perde nada.
  page.on("dialog", (dialog) => void dialog.accept());
  await page.reload();
  await expect(page.getByRole("heading", { name: "Prova pausada" })).toBeVisible();
  await page.getByRole("button", { name: "Continuar prova" }).click();
  await expect(page.getByRole("radio").first()).toBeChecked();
  // Sair pelo menu pede confirmação e pausa; a prova volta por Provas completas.
  await navigateTo(page, "Discursivas");
  await page.getByRole("dialog", { name: "Sair agora?" }).getByRole("button", { name: "Pausar e sair" }).click();
  await expect(page.getByRole("heading", { name: "Discursivas", level: 1 })).toBeVisible();
  await navigateTo(page, "Provas completas");
  const offer = page.getByRole("region", { name: "Simulado no formato ENADE 2026" });
  const blockedStart = offer.getByRole("button", { name: "Começar simulado no formato 2026" });
  await expect(blockedStart).toBeDisabled();
  await expect(blockedStart).toHaveAccessibleDescription(/Você já tem uma prova em andamento/);
  await expect(offer.getByText(/Retome ou cancele para começar outro/)).toBeVisible();
  await expect(row.getByRole("button", { name: "Fazer esta prova ENADE 2096 · TEST ONLY Computação", exact: true })).toHaveAccessibleDescription(/retome ou cancele/);
  await offer.getByRole("button", { name: "Retomar agora" }).click();
  await expect(page.getByRole("heading", { name: "Prova pausada" })).toBeVisible();
  await page.getByRole("button", { name: "Continuar prova" }).click();
  await expect(page.getByRole("button", { name: "Pausar prova" })).toBeVisible();

  // Pelo mapa, cada D deve carregar seu próprio conteúdo, não reaproveitar D1.
  for (let number = 1; number <= 5; number++) {
    await page.getByRole("button", { name: `Discursiva ${number}`, exact: true }).click();
    await expect(page.getByRole("heading", { name: `ENADE 2096 · Discursiva ${number}` })).toBeVisible();
  }
  await page.getByRole("button", { name: /^Questão 20,/ }).click();
  await page.getByRole("button", { name: "Ir para as discursivas" }).click();
  await expect(page.getByRole("heading", { name: "ENADE 2096 · Discursiva 1" })).toBeVisible();

  // O rodapé salva antes de navegar e mantém o texto se a gravação falhar.
  await page.setViewportSize({ width: 390, height: 844 });
  const footer = page.getByRole("navigation", { name: "Navegação das discursivas" });
  const body = page.getByLabel(/Sua resposta para/);
  await expect(page.getByRole("button", { name: "Enviar e ver o padrão de resposta" })).toHaveCount(0);
  await page.route("**/api/discursive/*/response", route => route.fulfill({ status: 503, json: { message: "TEST ONLY falha ao salvar" } }));
  await body.fill("TEST ONLY resposta da discursiva 1.");
  await footer.getByRole("button", { name: "Próxima questão" }).click();
  await expect(page.getByRole("alert")).toContainText("O Caderno está temporariamente indisponível.");
  await expect(footer.getByRole("status")).toContainText("Sua resposta continua aqui");
  await expect(page.getByRole("heading", { name: "ENADE 2096 · Discursiva 1" })).toBeVisible();
  await expect(body).toHaveValue("TEST ONLY resposta da discursiva 1.");
  await page.unroute("**/api/discursive/*/response");
  await footer.getByRole("button", { name: "Próxima questão" }).click();
  await expect(page.getByRole("heading", { name: "ENADE 2096 · Discursiva 2" })).toBeVisible();
  await expect(footer.getByRole("status")).toHaveCount(0);
  await expect(body).toHaveValue("");
  await footer.getByRole("button", { name: "Anterior" }).focus();
  await page.keyboard.press("Enter");
  await expect(body).toHaveValue("TEST ONLY resposta da discursiva 1.");
  await expect(page.locator("#practice-position")).toBeFocused();
  await footer.getByRole("button", { name: "Anterior" }).click();
  await expect(page.getByText("Questão 20 de 20")).toBeVisible();
  await page.getByRole("button", { name: "Ir para as discursivas" }).click();
  await footer.getByRole("button", { name: "Próxima questão" }).click();
  for (let number = 2; number <= 5; number++) {
    await expect(page.getByRole("heading", { name: `ENADE 2096 · Discursiva ${number}` })).toBeVisible();
    await body.fill(`TEST ONLY resposta da discursiva ${number}.`);
    if (number < 5) await footer.getByRole("button", { name: "Próxima questão" }).click();
  }
  // O último item abre revisão; não finaliza automaticamente.
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(footer).toContainText("Discursiva 5 de 5");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await footer.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `test-results/edition-discursive-footer-${width}.png` });
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: "test-results/edition-discursive-390.png", fullPage: true });

  await page.getByRole("button", { name: "Revisar e finalizar" }).click();
  await expect(page.getByRole("dialog")).toContainText("As discursivas com texto serão enviadas.");
  await expect(page.getByRole("dialog")).toContainText("Objetivas: 1 de 20 respondidas · 19 em branco");
  await page.getByRole("button", { name: "Continuar respondendo" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(body).toHaveValue("TEST ONLY resposta da discursiva 5.");
  await footer.getByRole("button", { name: "Revisar e finalizar" }).click();
  await page.getByRole("button", { name: "Finalizar prova" }).click();
  await expect(page.getByRole("heading", { name: "Resultado da prova" })).toBeVisible();
  // Blocos do formato da edição, pelo número da questão (ENADE 2026+: FG de 1 a 15).
  await expect(page.locator(".practice-blocks")).toContainText("Formação Geral (Q1–Q15)1 de 14");
  await expect(page.locator(".practice-blocks")).toContainText("Componente específico (Q16–Q45)0 de 6");
  await page.screenshot({ path: "test-results/edition-result-390.png", fullPage: true });
  await page.getByRole("button", { name: "Abrir as discursivas" }).click();
  for (let number = 1; number <= 5; number++) {
    await expect(page.getByRole("button", { name: `ENADE 2096 · Discursiva ${number}`, exact: false })).toContainText("Enviada");
  }

  // De volta às provas, o cartão mostra a última nota e oferece refazer.
  await navigateTo(page, "Provas completas");
  const done = page.getByRole("region", { name: "Edições disponíveis" }).getByRole("listitem").filter({ hasText: "ENADE 2096" });
  await expect(done).toContainText("Sua última: 1 de 20");
  await expect(done.getByRole("button", { name: "Refazer esta prova ENADE 2096 · TEST ONLY Computação", exact: true })).toBeEnabled();
  await done.getByRole("button", { name: "Ver resultado ENADE 2096 · TEST ONLY Computação", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resultado da prova" })).toBeVisible();
});
