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
  test(`image question: transcribed options, zoom and layered correction at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/questoes");
    await page.getByLabel("Buscar questão").fill(fixture.title);
    await page.getByRole("button", { name: "Filtrar", exact: true }).click();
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

    // Todas as alternativas têm transcrição: aparecem em texto, com a ressalva do ADR-010.
    await expect(
      page.getByRole("group", { name: "Selecione uma alternativa" }),
    ).toBeVisible();
    await expect(page.getByRole("radio")).toHaveCount(5);
    await expect(page.getByText("Em caso de diferença, vale o recorte original.", { exact: false })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Alternativa C: TEST ONLY C", exact: true })).toBeVisible();

    // Ampliar abre o diálogo e Esc devolve o foco ao botão.
    const enlarge = page.getByRole("button", { name: "Ampliar" });
    await enlarge.click();
    const dialog = page.getByRole("dialog", { name: "Questão ampliada" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(enlarge).toBeFocused();

    await page.getByRole("radio", { name: "Alternativa C: TEST ONLY C", exact: true }).check();
    await page.getByRole("button", { name: "Confirmar resposta" }).click();
    const feedback = page.getByRole("status");
    // Correção em camadas: resultado, as letras com a marcada e o gabarito, a comparação dos textos e a resolução (aqui ausente).
    await expect(feedback.locator(".feedback-result")).toHaveText("Você errou");
    await expect(feedback.getByRole("button", { name: "Alternativa C, sua escolha" })).toHaveAttribute("aria-pressed", "true");
    await expect(feedback.getByRole("button", { name: "Alternativa B, gabarito" })).toBeVisible();
    await expect(feedback.locator(".compare-row.is-choice")).toContainText("Sua escolha C");
    await expect(feedback.locator(".compare-row.is-choice")).toContainText("TEST ONLY C");
    await expect(feedback.locator(".compare-row.is-key")).toContainText("Gabarito B");
    await feedback.getByRole("button", { name: "Alternativa D" }).click();
    await expect(feedback.locator(".compare-row").first()).toContainText("Alternativa D");
    await expect(feedback).toContainText(
      "Ainda não há resolução comentada desta questão.",
    );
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

test("image question whose alternatives are figures keeps the letter sheet", async ({ page }) => {
  // Uma alternativa sem transcrição (figura) faz a folha voltar a ser só de letras. Alternativas
  // publicadas são imutáveis: a figura entra numa versão 2, que vira a atual durante o teste.
  const figureVersion = `${fixture.question}-v2`;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO question_version SELECT (jsonb_populate_record(NULL::question_version, to_jsonb(v)
         || jsonb_build_object('id', $2::text, 'version_number', 2, 'editorial_status', 'DRAFT', 'reviewed_at', NULL))).*
       FROM question_version v WHERE id=$1`,
      [version, figureVersion],
    );
    await client.query(
      "INSERT INTO question_option(question_id,id,text,position) SELECT $2,id,CASE WHEN id='E' THEN '' ELSE text END,position FROM question_option WHERE question_id=$1",
      [version, figureVersion],
    );
    await client.query(
      "INSERT INTO question_version_image(version_id,position,asset_sha256,source_page,box,dpi) SELECT $2,position,asset_sha256,source_page,box,dpi FROM question_version_image WHERE version_id=$1",
      [version, figureVersion],
    );
    await client.query("UPDATE question_version SET editorial_status='PUBLISHED',reviewed_at=now() WHERE id=$1", [figureVersion]);
    await client.query("UPDATE editorial_question SET current_version_id=$2 WHERE id=$1", [fixture.question, figureVersion]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  try {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto("/questoes");
    await page.getByLabel("Buscar questão").fill(fixture.title);
    await page.getByRole("button", { name: "Filtrar", exact: true }).click();
    await page.getByRole("button", { name: `Resolver: ${fixture.title}` }).click();
    await expect(page.getByRole("group", { name: "Marque a alternativa da imagem" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Alternativa C", exact: true })).toBeVisible();
    await expect(page.getByText("TEST ONLY C", { exact: true })).toBeHidden();
  } finally {
    await pool.query("UPDATE editorial_question SET current_version_id=$2 WHERE id=$1", [fixture.question, version]);
  }
});
