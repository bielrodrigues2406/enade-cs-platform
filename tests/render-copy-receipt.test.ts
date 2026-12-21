import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { access, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { HttpException } from "@nestjs/common";
import {
  parseRenderCopyReceipt,
  RENDER_COPY_ALGORITHM,
  RENDER_COPY_GENERATOR_SHA256,
} from "../apps/api/src/render-copy-receipt.js";
import type { CatalogDocument } from "../apps/api/src/source-catalog.js";
import { ANSWER_MARKS_ALGORITHM } from "../scripts/lib/answer-free-render-copy.mjs";

// POS-PUB2: recibo `renderCopy` dos manifestos de recortes das provas com a
// resposta assinalada (POSCOMP 2011–2014), conferido na publicação assistida.
const run = promisify(execFile);
const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const MARKED = ["poscomp-2011-exam", "poscomp-2013-exam"];

async function catalogEntry(id: string): Promise<CatalogDocument> {
  const catalog = JSON.parse(await readFile("data/poscomp-sources.json", "utf8"));
  return catalog.documents.find((d: CatalogDocument) => d.id === id);
}

async function manifestReceipt(id: string) {
  const manifest = JSON.parse(await readFile(`data/question-crop-manifests/${id}.json`, "utf8"));
  return manifest.renderCopy;
}

/** Recusa com o status e a mensagem esperados. */
function rejects(fn: () => unknown, status: number, message: RegExp) {
  assert.throws(fn, (error: unknown) => {
    assert.ok(error instanceof HttpException);
    assert.equal(error.getStatus(), status);
    assert.match((error.getResponse() as { message: string }).message, message);
    return true;
  });
}

test("o gerador e o algoritmo fixados na API são os do script do extrator", async () => {
  assert.equal(sha256(await readFile("scripts/hide-answer-marks.py")), RENDER_COPY_GENERATOR_SHA256);
  assert.equal(ANSWER_MARKS_ALGORITHM, RENDER_COPY_ALGORITHM);
});

test("aceita os recibos commitados do POSCOMP 2011 e 2013 contra o catálogo", async () => {
  for (const id of MARKED) {
    const exam = await catalogEntry(id);
    const receipt = await manifestReceipt(id);
    const parsed = parseRenderCopyReceipt(receipt, exam);
    assert.equal(parsed?.outputSha256, receipt.output.sha256);
    assert.equal(parsed?.pages.length, 24);
  }
});

test("exige o recibo na prova marcada e o recusa na prova sem marcação", async () => {
  const marked = await catalogEntry("poscomp-2013-exam");
  rejects(() => parseRenderCopyReceipt(undefined, marked), 409, /resposta assinalada/);
  const plain = await catalogEntry("poscomp-2024-exam");
  assert.equal(parseRenderCopyReceipt(undefined, plain), null);
  const receipt = await manifestReceipt("poscomp-2013-exam");
  rejects(() => parseRenderCopyReceipt(receipt, plain), 400, /campo inesperado "renderCopy"/);
  rejects(() => parseRenderCopyReceipt(receipt, { ...marked, answerMarks: "CIRCLED" }), 409, /desconhecida/);
});

test("recusa recibo adulterado", async (t) => {
  const exam = await catalogEntry("poscomp-2013-exam");
  const valid = await manifestReceipt("poscomp-2013-exam");
  const tamper = (change: (r: typeof valid) => void) => {
    const copy = structuredClone(valid);
    change(copy);
    return copy;
  };
  const cases: [string, (r: typeof valid) => void, number, RegExp][] = [
    ["origem de outro PDF", (r) => { r.derivedFrom.sha256 = "0".repeat(64); }, 409, /não deriva do PDF catalogado/],
    ["origem com outro nome", (r) => { r.derivedFrom.file = "outro.pdf"; }, 409, /não deriva do PDF catalogado/],
    ["cópia igual ao original", (r) => { r.output.sha256 = exam.sha256; }, 409, /SHA-256 próprios/],
    ["cópia com outro nome", (r) => { r.output.file = "poscomp-2013-exam.pdf"; }, 409, /SHA-256 próprios/],
    ["gerador alterado", (r) => { r.generatorSha256 = "1".repeat(64); }, 409, /gerador/],
    ["algoritmo alterado", (r) => { r.algorithm = "NONE"; }, 409, /gerador/],
    ["pypdf de outra versão", (r) => { r.pypdfVersion = "6.11.0"; }, 409, /gerador/],
    ["campo a mais", (r) => { r.extra = true; }, 400, /campo inesperado "extra"/],
    ["sem páginas", (r) => { r.pages = []; }, 409, /lista de páginas vazia/],
    ["página fora da prova", (r) => { r.pages.at(-1).page = 27; }, 409, /página inválida/],
    ["páginas fora de ordem", (r) => { r.pages[1].page = r.pages[0].page; }, 409, /página inválida/],
    ["página sem troca de preenchimento", (r) => { r.pages[0].fill = 0; }, 409, /página inválida/],
  ];
  for (const [name, change, status, message] of cases)
    await t.test(name, () => rejects(() => parseRenderCopyReceipt(tamper(change), exam), status, message));
});

// Reproduz a cópia a partir do PDF original guardado no arquivo de fontes
// (`SOURCE_ARCHIVE_DIR`, padrão `.local/sources/<sha256>.pdf`) e compara com o
// recibo do manifesto. Sem o PDF ou sem pypdf 6.10.0, o teste é pulado.
const python = process.env.PDF_PYTHON || "python3";
const archive = process.env.SOURCE_ARCHIVE_DIR || path.resolve(".local/sources");

for (const id of MARKED) {
  test(`a cópia reproduzida do ${id} tem o recibo do manifesto`, async (t) => {
    const exam = await catalogEntry(id);
    const original = path.join(archive, `${exam.sha256}.pdf`);
    try {
      await access(original);
      await run(python, ["-I", "-c", "import pypdf, sys; sys.exit(pypdf.__version__ != '6.10.0')"]);
    } catch {
      t.skip("PDF original ou pypdf 6.10.0 indisponível");
      return;
    }
    const directory = await mkdtemp(path.join(tmpdir(), "enade-render-copy-"));
    try {
      const output = path.join(directory, `${id}.render.pdf`);
      // O gerador registra o nome do arquivo de entrada; a cópia leva o nome catalogado.
      const named = path.join(directory, `${id}.pdf`);
      await run("cp", [original, named]);
      await run(python, ["-I", "scripts/hide-answer-marks.py", named, output], { timeout: 60000 });
      const reproduced = JSON.parse(await readFile(`${output}.json`, "utf8"));
      assert.deepEqual(reproduced, await manifestReceipt(id));
      assert.equal(sha256(await readFile(output)), reproduced.output.sha256);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
}
