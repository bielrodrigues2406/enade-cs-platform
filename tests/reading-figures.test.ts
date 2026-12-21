import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { cropReadingFigures, replaceOutputs, type ReadingFigurePaths } from "../scripts/lib/reading-figures.js";
import { minimalPdf } from "./minimal-pdf.js";

// Recorte das figuras da leitura (ADR-021) sobre PDF sintético TEST ONLY: uma
// página de 100 × 100 pontos com uma faixa preta vertical em x = 41. Precisa de
// pdftoppm e ImageMagick, como o CI.
const DOCUMENT = "test-only-reading-figures";
const PDF = minimalPdf("0 g 41 0 2 100 re f", { width: 100, height: 100 });
const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

/** Pastas de leitura, manifesto, figuras e fontes num diretório temporário. */
async function workspace(): Promise<{ root: string; paths: ReadingFigurePaths }> {
  const root = await mkdtemp(path.join(tmpdir(), "enade-reading-figures-"));
  const paths = {
    reading: path.join(root, "readings", `${DOCUMENT}.json`),
    manifest: path.join(root, "manifests", `${DOCUMENT}.json`),
    figures: path.join(root, "figures", DOCUMENT),
    sources: path.join(root, "sources"),
  };
  for (const folder of ["readings", "manifests", "figures", "sources"]) await mkdir(path.join(root, folder));
  await writeFile(path.join(paths.sources, `${sha256(PDF)}.pdf`), PDF);
  await writeFile(paths.manifest, JSON.stringify({
    document: DOCUMENT, examSha256: sha256(PDF), items: [],
    renderer: { dpi: 200, format: "image/webp", lossless: true, pages: [{ page: 1, width: 100, height: 100 }] },
  }));
  return { root, paths };
}

/** Leitura com uma figura cuja caixa tem mais casas do que o registro grava. */
const reading = (key = "Q1") => ({
  document: DOCUMENT, examSha256: sha256(PDF), extractor: "claude", harness: "claude-code",
  items: [{
    key,
    blocks: [{ kind: "figure", image: 0, alt: "TEST ONLY: faixa vertical." }],
    options: ["A", "B"].map((letter) => ({ letter, blocks: [{ kind: "paragraph", text: `TEST ONLY ${letter}` }] })),
    figures: [{ page: 1, box: { x0: 36.117, y0: 24, x1: 60.117, y1: 48 } }],
  }],
});

test("duas execuções seguidas gravam a mesma caixa e os mesmos bytes", async () => {
  const { root, paths } = await workspace();
  try {
    await writeFile(paths.reading, JSON.stringify(reading()));
    await cropReadingFigures(DOCUMENT, paths);
    const figure = path.join(paths.figures, "Q1-f1.webp");
    const first = { reading: await readFile(paths.reading, "utf8"), figure: await readFile(figure) };
    assert.deepEqual(JSON.parse(first.reading).items[0].figures[0].box, { x0: 36.12, y0: 24, x1: 60.12, y1: 48 });

    // Sem editar nada, a segunda execução lê a caixa gravada e recorta os mesmos pixels.
    await cropReadingFigures(DOCUMENT, paths);
    assert.equal(await readFile(paths.reading, "utf8"), first.reading);
    assert.deepEqual(await readFile(figure), first.figure);
    assert.deepEqual(await readdir(path.dirname(paths.figures)), [DOCUMENT]);
    assert.deepEqual(await readdir(path.dirname(paths.reading)), [`${DOCUMENT}.json`]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("um erro deixa as figuras e o arquivo de leitura anteriores como estavam", async () => {
  const { root, paths } = await workspace();
  try {
    await writeFile(paths.reading, JSON.stringify(reading()));
    await cropReadingFigures(DOCUMENT, paths);
    const figure = path.join(paths.figures, "Q1-f1.webp");
    const previous = await readFile(figure);

    // A chave inválida falha antes do primeiro recorte.
    await writeFile(paths.reading, JSON.stringify(reading("Q0")));
    await assert.rejects(cropReadingFigures(DOCUMENT, paths), /Chave inválida na leitura: Q0/);
    // A figura que nenhum bloco usa falha na validação, depois de recortar tudo.
    const unused = reading();
    unused.items[0].figures.push({ page: 1, box: { x0: 10, y0: 10, x1: 20, y1: 20 } });
    await writeFile(paths.reading, JSON.stringify(unused));
    await assert.rejects(cropReadingFigures(DOCUMENT, paths), /toda figura recortada precisa aparecer num bloco/);

    assert.deepEqual(await readdir(paths.figures), ["Q1-f1.webp"]);
    assert.deepEqual(await readFile(figure), previous);
    assert.equal(await readFile(paths.reading, "utf8"), JSON.stringify(unused));
    assert.deepEqual(await readdir(path.dirname(paths.figures)), [DOCUMENT]);
    assert.deepEqual(await readdir(path.dirname(paths.reading)), [`${DOCUMENT}.json`]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("se a troca do arquivo de leitura falhar, as figuras anteriores voltam", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "enade-reading-swap-"));
  const target = { figures: path.join(root, "figures", DOCUMENT), reading: path.join(root, "readings", `${DOCUMENT}.json`) };
  const staged = { figures: `${target.figures}.staging-test`, reading: `${target.reading}.test.tmp` };
  // A falha vem da função de troca, e não de permissão: o teste vale também para quem roda como root.
  const failOnReading = async (from: string, to: string) => {
    if (to === target.reading) throw Object.assign(new Error("TEST ONLY: falha ao trocar o arquivo de leitura"), { code: "EACCES" });
    await rename(from, to);
  };
  const prepare = async () => {
    await mkdir(staged.figures, { recursive: true });
    await writeFile(path.join(staged.figures, "Q1-f1.webp"), "TEST ONLY figura nova");
    await mkdir(path.dirname(target.reading), { recursive: true });
    await writeFile(staged.reading, "TEST ONLY leitura nova");
  };
  try {
    // Sem saídas anteriores, a pasta nova não fica no lugar sem o arquivo de leitura.
    await prepare();
    await assert.rejects(replaceOutputs(staged, target, failOnReading), /TEST ONLY: falha ao trocar/);
    assert.deepEqual(await readdir(path.dirname(target.figures)), []);

    // Com saídas anteriores, as figuras voltam e o arquivo de leitura fica como estava.
    await mkdir(target.figures);
    await writeFile(path.join(target.figures, "Q1-f1.webp"), "TEST ONLY figura anterior");
    await writeFile(target.reading, "TEST ONLY leitura anterior");
    await prepare();
    await assert.rejects(replaceOutputs(staged, target, failOnReading), /TEST ONLY: falha ao trocar/);
    assert.equal(await readFile(path.join(target.figures, "Q1-f1.webp"), "utf8"), "TEST ONLY figura anterior");
    assert.equal(await readFile(target.reading, "utf8"), "TEST ONLY leitura anterior");
    assert.deepEqual(await readdir(path.dirname(target.figures)), [DOCUMENT]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
