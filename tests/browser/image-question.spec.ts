import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";
import { test, expect } from "@playwright/test";

// Questão em imagem publicada pelo caminho ASSISTED (CT-1b). Fontes, imagem e
// questão são fixtures sintéticos marcados TEST ONLY; nada aqui reproduz
// conteúdo do Inep.
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const assetDirectory =
  process.env.QUESTION_ASSET_DIR || path.resolve(".local/question-assets");
const fixture = {
  exam: randomUUID(),
  key: randomUUID(),
  question: `test-only-image-${randomUUID()}`,
  title: `TEST ONLY · Questão em imagem ${randomUUID().slice(0, 8)}`,
};
const version = `${fixture.question}-v1`;
let asset = { sha256: "", file: "", created: false };

test.beforeAll(async () => {
  const bytes = await readFile("tests/fixtures/test-only-question.webp");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const file = path.join(assetDirectory, sha256.slice(0, 2), `${sha256}.webp`);
  const created = !(await stat(file).catch(() => null));
  if (created) {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, bytes);
  }
  asset = { sha256, file, created };
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const [id, kind] of [
      [fixture.exam, "EXAM"],
      [fixture.key, "ANSWER_KEY"],
    ]) {
      const digest = createHash("sha256").update(`TEST ONLY ${id}`).digest("hex");
      await client.query(
        `INSERT INTO source_document(id,title,official_url,kind,year,area,modality,sha256,byte_size,page_count,
           status,verification_origin,assisted_verifier,reviewed_at,is_final,key_finality)
         VALUES($1,$2,$3,$4,2026,'Ciência da Computação (fixture)','BACHARELADO',$5,64,2,
           'VERIFIED','ASSISTED','test-only-reviewer',now(),$6,$7)`,
        [
          id,
          `TEST ONLY ${kind} ${id.slice(0, 8)}`,
          `https://download.inep.gov.br/enade/test-fixtures/${id}.pdf`,
          kind,
          digest,
          kind === "ANSWER_KEY",
          kind === "ANSWER_KEY" ? "ONLY_PUBLISHED" : null,
        ],
      );
    }
    await client.query(
      "INSERT INTO question_asset(sha256,media_type,byte_size,width,height) VALUES($1,'image/webp',$2,760,240) ON CONFLICT DO NOTHING",
      [sha256, bytes.length],
    );
    await client.query(
      "INSERT INTO editorial_question(id,origin,official_exam_id,official_question_number) VALUES($1,'OFFICIAL',$2,7)",
      [fixture.question, fixture.exam],
    );
    await client.query(
      `INSERT INTO question_version(id,question_id,version_number,title,topic,prompt,origin,editorial_status,explanation,
         correct_option_id,author_credit,explanation_credit,exam_source_id,key_source_id,source_page,source_question_number,
         key_page,presentation,review_origin,assisted_extractor,assisted_reviewer)
       VALUES($1,$2,1,$3,'Redes','TEST ONLY: transcrição sintética.','OFFICIAL','DRAFT','','B','Inep','Sem explicação ainda',
         $4,$5,1,7,1,'IMAGE','ASSISTED','test-only-extractor','test-only-reviewer')`,
      [version, fixture.question, fixture.title, fixture.exam, fixture.key],
    );
    for (const [position, id] of ["A", "B", "C", "D", "E"].entries())
      await client.query(
        "INSERT INTO question_option(question_id,id,text,position) VALUES($1,$2,$3,$4)",
        [version, id, `TEST ONLY ${id}`, position],
      );
    await client.query(
      "INSERT INTO question_version_image(version_id,position,asset_sha256,source_page,box,dpi) VALUES($1,1,$2,1,'{30,60,410,186}',200)",
      [version, sha256],
    );
    await client.query(
      "UPDATE question_version SET editorial_status='PUBLISHED',reviewed_at=now() WHERE id=$1",
      [version],
    );
    await client.query(
      "UPDATE editorial_question SET current_version_id=$2 WHERE id=$1",
      [fixture.question, version],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

test.afterAll(async () => {
  try {
    await pool.query("DELETE FROM answer WHERE question_id=$1", [version]);
    await pool.query("DELETE FROM editorial_question WHERE id=$1", [
      fixture.question,
    ]);
    await pool.query("DELETE FROM source_document WHERE id=ANY($1::uuid[])", [
      [fixture.exam, fixture.key],
    ]);
    if (asset.created) {
      await pool.query(
        "DELETE FROM question_asset a WHERE sha256=$1 AND NOT EXISTS(SELECT 1 FROM question_version_image i WHERE i.asset_sha256=a.sha256)",
        [asset.sha256],
      );
      await rm(asset.file, { force: true });
    }
  } finally {
    await pool.end();
  }
});

for (const width of [390, 1440]) {
  test(`image question: answer by letter, zoom and notices at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/questoes");
    await page.getByLabel("Buscar questão").fill(fixture.title);
    await page.getByRole("button", { name: "Buscar", exact: true }).click();
    await page
      .getByRole("button", { name: `Resolver: ${fixture.title}` })
      .click();

    const image = page.getByRole("img", {
      name: "Questão 7 da prova ENADE 2026. O texto está em “Ler em texto”.",
    });
    await expect(image).toBeVisible();
    expect(
      await image.evaluate((img: HTMLImageElement) => img.naturalWidth),
    ).toBe(760);
    // A transcrição fica recolhida em "Ler em texto", com o aviso de conferência por agentes.
    const reading = page.getByRole("button", { name: "Ler em texto" });
    await expect(reading).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByText("TEST ONLY: transcrição sintética.")).toBeHidden();
    await reading.click();
    await expect(reading).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByText(/conferida por agentes, sem revisão humana/)).toBeVisible();
    await expect(page.getByText("TEST ONLY: transcrição sintética.")).toBeVisible();
    await reading.click();
    await expect(page.getByText("TEST ONLY: transcrição sintética.")).toBeHidden();

    // Nem o rótulo acessível nem o texto visível repetem uma transcrição não conferida.
    await expect(page.locator("#respond label")).toHaveText(["A", "B", "C", "D", "E"]);
    await expect(page.getByText(/Alternativas transcritas/)).toHaveCount(0);
    await expect(
      page.getByRole("group", { name: "Marque a alternativa da imagem" }),
    ).toBeVisible();
    await expect(page.getByRole("radio")).toHaveCount(5);

    // Ampliar abre o diálogo e Esc devolve o foco ao botão.
    const enlarge = page.getByRole("button", { name: "Ampliar" });
    await enlarge.click();
    const dialog = page.getByRole("dialog", { name: "Questão ampliada" });
    await expect(dialog).toBeVisible();
    const original = dialog.locator("img").first();
    const initialWidth = await original.evaluate(el => el.clientWidth);
    await dialog.getByRole("button", {name: "Aumentar original"}).click();
    await expect.poll(() => original.evaluate(el => el.clientWidth)).toBeGreaterThan(initialWidth);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(enlarge).toBeFocused();

    await page.getByRole("radio", { name: "Alternativa C", exact: true }).check();
    await page.getByRole("button", { name: "Confirmar resposta" }).click();
    const feedback = page.getByRole("region", { name: "Resultado da resposta" });
    await expect(feedback.getByRole("button", { name: "Por quê?" })).toHaveCount(0);
    const verdict = feedback.locator(".verdict");
    await expect(verdict).toBeFocused();
    await expect(verdict).toHaveAccessibleName("Você errou.");
    await expect(verdict).toHaveText("✕ Você errou.");
    await expect(feedback.locator(".letters .wrong")).toHaveText(/C\s*Marquei/);
    await expect(feedback.locator(".letters .right")).toHaveText(/B\s*Gabarito/);
    await expect(feedback.locator(".comparison, .letters button")).toHaveCount(0);
    const spoken = feedback.locator(".letters .visually-hidden");
    await expect(spoken).toHaveText("Você marcou C. O gabarito é B.");
    await expect(spoken).toHaveCSS("clip-path", "inset(50%)");
    // innerText também inclui o resumo recortado que o leitor de tela anuncia.
    const visible = (await page.locator("body").innerText()).replace(await spoken.innerText(), "");
    expect(visible.match(/Você errou\./g)).toHaveLength(1);
    expect(visible).not.toMatch(/antes,|agora,|marcou|gabarito[ \t]+[A-E]\b|TEST ONLY [A-E]\b/i);
    expect(visible.match(/\bMarquei\b/gi)).toHaveLength(1);
    expect(visible.match(/^Gabarito$/gim)).toHaveLength(1);
    await expect(feedback).toContainText(
      "Ainda não há explicação para esta questão.",
    );
    await expect(page.getByText("Gabarito", { exact: true })).toBeVisible();
    await expect(page.getByText("Marquei", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("link", { name: /^Gabarito publicado:/ }),
    ).toBeVisible();
    await expect(feedback).toContainText(
      "Este gabarito não foi indicado como definitivo",
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    // Desfaz a resposta para a próxima largura começar sem histórico.
    await pool.query("DELETE FROM answer WHERE question_id=$1", [version]);
  });
}

test("a pinça amplia apenas o original e Esc devolve o foco", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    await page.goto("http://localhost:4200/questoes");
    await page.getByLabel("Buscar questão").fill(fixture.title);
    await page.getByRole("button", { name: "Buscar", exact: true }).click();
    await page.getByRole("button", { name: "Resolver: " + fixture.title }).click();
    // Mesmo abaixo de 35% da largura do recorte, o texto não foi solicitado.
    await page.setViewportSize({ width: 280, height: 844 });
    await expect(page.locator(".question-images img")).toBeVisible();
    await expect(page.getByRole("button", { name: "Ler em texto" })).toHaveAttribute("aria-expanded", "false");
    await page.setViewportSize({ width: 390, height: 844 });
    const open = page.getByRole("button", { name: "Ampliar original" });
    const original = page.locator(".question-images img").first();
    const bounds = await original.boundingBox();
    await original.click({ position: { x: bounds!.width * .9, y: bounds!.height / 2 } });
    await expect.poll(() => page.locator(".zoom-body").evaluate(body => body.scrollLeft)).toBeGreaterThan(0);
    await page.keyboard.press("Escape");
    await expect(original).toBeFocused();
    await open.click();
    await expect.poll(() => page.locator(".zoom-body").evaluate(body => body.scrollLeft)).toBe(0);
    const image = page.locator("dialog.zoom img").first();
    const guide = page.getByRole("button", { name: "Régua" });
    const top = (await image.boundingBox())!.y;
    await guide.click();
    await expect(guide).toHaveAttribute("aria-pressed", "true");
    expect(Math.abs((await image.boundingBox())!.y - top)).toBeLessThan(2);
    const width = await image.evaluate(el => el.clientWidth);
    const cdp = await page.context().newCDPSession(page);
    const pinch = (type: "touchStart" | "touchMove" | "touchEnd", dx = 0) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints: dx ? [{ x: 180 - dx, y: 150 }, { x: 180 + dx, y: 150 }] : [] });
    await pinch("touchStart", 40);
    for (const dx of [45, 55, 65, 75]) await pinch("touchMove", dx);
    await pinch("touchEnd");
    await expect.poll(() => image.evaluate(el => el.clientWidth)).toBeGreaterThan(width);
    expect(await page.evaluate(() => visualViewport?.scale)).toBe(1);
    await page.keyboard.press("Escape");
    await expect(open).toBeFocused();
  } finally {
    await page.close();
  }
});

test("uma falha no recorte oferece a transcrição e a fonte sem reservar espaço para a imagem", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/**", route => route.request().resourceType() === "image" ? route.abort() : route.continue());
  await page.goto("/questoes");
  await page.getByLabel("Buscar questão").fill(fixture.title);
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await page.getByRole("button", { name: "Resolver: " + fixture.title }).click();
  await expect(page.locator(".question-images .missing")).toBeVisible();
  await expect(page.locator(".question-images img")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^Prova oficial:/ })).toBeVisible();
  await expect(page.locator(".question-reading-prompt")).toBeHidden();
  await page.getByRole("button", { name: "Ler em texto" }).click();
  await expect(page.locator(".question-reading-prompt")).toBeVisible();
});

test("o original ampliado permite escolher, consultar a transcrição e só depois confirmar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/questoes");
  await page.getByLabel("Buscar questão").fill(fixture.title);
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await page.getByRole("button", { name: "Resolver: " + fixture.title }).click();
  const enlarge = page.getByRole("button", { name: "Ampliar original" });
  const zoom = page.getByRole("dialog", { name: "Questão ampliada" });
  const answers = zoom.getByRole("button", { name: "Alternativas" });
  const text = zoom.getByRole("button", { name: "Texto" });
  const confirm = zoom.getByRole("button", { name: "Confirmar resposta" });
  const chosen = zoom.getByRole("radio", { name: "Alternativa C", exact: true });
  const writes: string[] = [];
  page.on("request", request => {
    if (request.method() === "PUT" && request.url().endsWith("/answer")) writes.push(request.url());
  });
  await enlarge.click();
  await answers.click();
  await expect(confirm).toHaveAttribute("aria-disabled", "true");
  await confirm.press("Enter");
  await expect(zoom).toBeVisible();
  await chosen.check();
  await expect(confirm).toContainText("C");
  await text.click();
  await expect(zoom.getByText(/Transcrição automática/)).toBeVisible();
  await expect(zoom.getByText("TEST ONLY: transcrição sintética.")).toBeVisible();
  await expect(zoom.locator("img").first()).toBeVisible();
  await expect(chosen).toHaveCount(0);
  await answers.click();
  await expect(chosen).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(enlarge).toBeFocused();
  await expect(page.locator("#respond input").nth(2)).toBeChecked();
  expect(writes).toEqual([]);

  await enlarge.press("Enter");
  await expect(answers).toHaveAttribute("aria-expanded", "false");
  await answers.click();
  await expect(chosen).toBeChecked();
  await confirm.press("Enter");
  await expect(zoom).toBeHidden();
  await expect(page.locator(".verdict")).toBeFocused();
  expect(writes).toHaveLength(1);
  await enlarge.click();
  await zoom.getByRole("button", { name: "Resposta" }).click();
  await expect(zoom.locator(".letters small")).toHaveText(["Gabarito", "Marquei"]);
  await expect(zoom.locator(".comparison")).toHaveCount(0);
  await expect(zoom.getByRole("radio")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Refazer" })).toHaveCount(0);
});

test("as ferramentas do original deixam imagem e alternativas acessíveis em cada orientação", async ({ page }) => {
  await page.goto("/questoes");
  await page.getByLabel("Buscar questão").fill(fixture.title);
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await page.getByRole("button", { name: "Resolver: " + fixture.title }).click();
  const zoom = page.locator("dialog.zoom");
  for (const [width, height, size] of [[320, 568, 200], [390, 844, 100], [768, 1024, 100], [844, 390, 200], [1440, 900, 100]]) {
    await page.setViewportSize({ width, height });
    await page.locator("html").evaluate((html, value) => html.style.fontSize = value + "%", size);
    await page.getByRole("button", { name: "Ampliar original" }).click();
    await zoom.getByRole("button", { name: "Alternativas" }).click();
    await expect(zoom.locator(".companion")).toBeVisible();
    const layout = await zoom.evaluate(dialog => {
      const rect = (selector: string) => dialog.querySelector(selector)!.getBoundingClientRect();
      const frame = rect(".zoom-body");
      const side = rect(".companion");
      const close = rect("button[autofocus]");
      const tools = rect(".switches");
      return {
        separate: frame.bottom <= side.top + 1 || frame.right <= side.left + 1,
        unobstructed: close.bottom <= tools.top + 1 || tools.right <= close.left + 1,
        fits: dialog.scrollWidth <= dialog.clientWidth && dialog.scrollHeight <= dialog.clientHeight,
        usable: Math.min(frame.height, side.height) >= 90,
      };
    });
    expect(layout, width + "px").toEqual({ separate: true, unobstructed: true, fits: true, usable: true });
    await zoom.getByRole("radio").last().focus();
    await expect(zoom.getByRole("radio").last()).toBeInViewport();
    if (width === 320) {
      const panel = zoom.locator(".companion");
      const scroll = () => panel.evaluate(el => el.scrollTop);
      // As cinco letras podem caber. Reduza a altura e role explicitamente para testar a restauração.
      await page.setViewportSize({ width, height: 390 });
      await panel.evaluate(el => el.scrollTop = el.scrollHeight);
      const previous = await scroll();
      expect(previous).toBeGreaterThan(0);
      await zoom.getByRole("button", { name: "Texto", exact: true }).click();
      expect(await scroll()).toBe(0);
      await zoom.getByRole("button", { name: "Alternativas" }).click();
      expect(await scroll()).toBe(previous);
    }
    await page.keyboard.press("Escape");
  }
});
