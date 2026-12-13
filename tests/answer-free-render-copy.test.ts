import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { createAnswerFreeRenderCopy, hasAnswerMarks, validateRenderCopyReceipt } from "../scripts/lib/answer-free-render-copy.mjs";

// Cópia de renderização sem a marcação de gabarito (POSCOMP 2011–2014). PDF
// sintético TEST ONLY: uma página com uma alternativa em vermelho puro, como
// as cópias marcadas da SBC, e o texto restante em preto.
const run = promisify(execFile);
const python = process.env.PDF_PYTHON || "python3";
const script = fileURLToPath(new URL("../scripts/hide-answer-marks.py", import.meta.url));
const limits = { timeout: 20000, maxBuffer: 512 * 1024 };
const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

/** PDF mínimo com xref correto; `content` é o content stream da única página. */
function pdf(content: string): Buffer {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 100] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let body = "%PDF-1.4\n";
  const offsets = objects.map((object, i) => {
    const offset = Buffer.byteLength(body);
    body += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = Buffer.byteLength(body);
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n` +
    offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("") +
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(body, "latin1");
}

const marked = "BT /F1 10 Tf 0 g 10 70 Td (a certo) Tj ET\nBT /F1 10 Tf 1 0 0 rg 1 0 0 RG 10 50 Td (b marcado) Tj ET\n" +
  "1 0.5 0 rg 10 10 5 5 re f";

test("the render copy turns only pure red into black and keeps the text", async () => {
  const directory = await mkdtemp(join(tmpdir(), "enade-answer-marks-test-"));
  try {
    const input = join(directory, "test-only-marked.pdf"), output = join(directory, "copy.pdf");
    await writeFile(input, pdf(marked));
    const before = await readFile(input);
    await run(python, ["-I", script, input, output], limits);
    assert.deepEqual(await readFile(input), before, "o original não muda");
    const receipt = JSON.parse(await readFile(`${output}.json`, "utf8"));
    assert.deepEqual(receipt.pages, [{ page: 1, fill: 1, stroke: 1 }]);
    assert.equal(receipt.derivedFrom.sha256, sha256(before));
    assert.equal(receipt.output.sha256, sha256(await readFile(output)));
    const { stdout } = await run(python, ["-I", "-c",
      "import sys; from pypdf import PdfReader; p = PdfReader(sys.argv[1]).pages[0]; " +
      "print(p.get_contents().get_data().decode('latin1')); print('TEXT', p.extract_text())", output], limits);
    assert.doesNotMatch(stdout, /1 0 0 rg|1 0 0 RG/);
    assert.match(stdout, /0 g 0 G 10 50 Td/);
    // Outra cor com componente vermelho (laranja de figura) fica como está.
    assert.match(stdout, /1 0\.5 0 rg/);
    assert.match(stdout, /TEXT .*a certo/s);
    // Não sobrescreve a saída e recusa PDF sem marcação.
    await assert.rejects(run(python, ["-I", script, input, output], limits), (e: { stderr: string }) => /já existe/.test(e.stderr));
    const plain = join(directory, "test-only-plain.pdf");
    await writeFile(plain, pdf("BT /F1 10 Tf 0 g 10 70 Td (a certo) Tj ET"));
    await assert.rejects(run(python, ["-I", script, plain, join(directory, "plain-copy.pdf")], limits),
      (e: { stderr: string }) => /Nenhuma marcação vermelha/.test(e.stderr));
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("the extractor takes the render copy only for catalog entries that flag answer marks", async () => {
  assert.equal(hasAnswerMarks({ id: "test-only", answerMarks: undefined }), false);
  assert.equal(hasAnswerMarks({ id: "test-only", answerMarks: "RED_FILL" }), true);
  assert.throws(() => hasAnswerMarks({ id: "test-only", answerMarks: "CIRCLED" }), /answerMarks desconhecido/);
  const catalog = JSON.parse(await readFile("data/poscomp-sources.json", "utf8"));
  const flagged = catalog.documents.filter((d: { answerMarks?: string }) => d.answerMarks).map((d: { id: string }) => d.id);
  assert.deepEqual(flagged.sort(), ["poscomp-2011-exam", "poscomp-2012-exam", "poscomp-2013-exam", "poscomp-2014-exam"]);
  // O espelho aponta para a cópia marcada, que tem o mesmo SHA-256 da SBC.
  for (const id of flagged)
    assert.match(catalog.documents.find((d: { id: string }) => d.id === id).mirrorUrl, /caderno_\d{4}_marcado\.pdf$/);
});

test("the wrapper checks the original hash and the receipt against the files", async () => {
  const directory = await mkdtemp(join(tmpdir(), "enade-answer-marks-wrapper-"));
  try {
    const originalPath = join(directory, "test-only-marked.pdf");
    await writeFile(originalPath, pdf(marked));
    const document = { id: "test-only-poscomp", sha256: sha256(await readFile(originalPath)) };
    const copy = await createAnswerFreeRenderCopy({ document, originalPath, workDirectory: directory, python });
    assert.equal(copy.receipt.algorithm, "RED_ANSWER_MARKS_TO_BLACK_V1");
    await assert.rejects(createAnswerFreeRenderCopy({ document: { ...document, sha256: "0".repeat(64) },
      originalPath, workDirectory: directory, python }), /não corresponde ao catálogo/);
    assert.throws(() => validateRenderCopyReceipt({ ...copy.receipt, pages: [] }, {
      originalSha256: document.sha256, outputFileName: copy.receipt.output.file,
      outputSha256: copy.receipt.output.sha256, generatorSha256: copy.receipt.generatorSha256,
    }), /não corresponde aos arquivos/);
  } finally { await rm(directory, { recursive: true, force: true }); }
});
