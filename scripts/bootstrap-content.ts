// Carrega num banco novo (produção) o conteúdo publicado que está no
// repositório (DEP-2): baixa a prova e o gabarito de cada conferência em
// data/agent-reviews, confere o SHA-256 dos catálogos (Inep, auxiliar e SBC,
// pelo mesmo leitor da API), importa as fontes e
// publica as conferências; depois, as discursivas de data/discursive-reviews
// (com o padrão de resposta), as questões geradas por IA de
// data/generated-questions e as leituras conferidas de
// data/question-reading-reviews (ADR-021). Pode rodar de novo: o que já
// existe é mantido.
//   node dist/admin/bootstrap-content.mjs        (na imagem)
//   npm run bootstrap:content                    (local)
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { db } from "../apps/api/src/database.js";
import { importDocument, validateMirrorUrl, validateOfficialUrl, type Modality, type Source } from "../apps/api/src/source-store.js";
import { familyOfCatalog } from "../apps/api/src/exam-families.js";
import { sourceCatalog, type CatalogDocument } from "../apps/api/src/source-catalog.js";
import { courseOf } from "../apps/api/src/exam-courses.js";
import { downloadPdf } from "./lib/source-download.mjs";
import { publishedReviewFiles } from "./lib/published-reviews.mjs";
import { describe, publishReview, reviewDocument } from "./lib/publish-review.js";
import { describeDiscursive, discursiveReviewFiles, publishDiscursiveFile, readDiscursiveReview } from "./lib/publish-discursive.js";
import { describeGenerated, generatedFiles, publishGeneratedFile } from "../apps/api/src/generated-publication.js";
import { describeReadings, publishReadingReview, readingReviewFiles } from "./lib/publish-reading.js";

const run = promisify(execFile);

/** Prova e gabarito de cada conferência, e o padrão de resposta das discursivas, como estão no catálogo. */
async function neededDocuments(files: string[], discursiveFiles: string[]) {
  const catalog = await sourceCatalog(true);
  const byId = new Map(catalog.map((doc) => [doc.id, doc]));
  const ids = new Set<string>();
  for (const file of files) {
    const exam = await reviewDocument(file);
    ids.add(exam).add(exam.replace(/-exam$/, "-answer-key"));
  }
  for (const file of discursiveFiles) {
    const review = await readDiscursiveReview(file);
    ids.add(review.document).add(review.standardDocument);
  }
  return [...ids].map((id) => byId.get(id) ?? (() => { throw new Error(`Documento fora do catálogo: ${id}`); })());
}

async function alreadyImported(sha256: string) {
  return Boolean((await db.query("SELECT 1 FROM source_document WHERE sha256=$1", [sha256])).rowCount);
}

/**
 * Baixa da organizadora; se falhar, da cópia catalogada. Documento que a
 * organizadora não publicou (URL oficial = página do exame) vem só da cópia.
 * Só aceita os bytes do SHA-256 do catálogo.
 */
async function fetchVerified(doc: CatalogDocument, work: string) {
  const file = path.join(work, `${doc.id}.pdf`);
  const family = familyOfCatalog(doc.family);
  const official = (url: string) => validateOfficialUrl(url, family.id);
  const attempts: [string, (url: string) => string, "DIRECT" | "MIRROR"][] = [];
  if (doc.officialUrl !== family.officialPageUrl) attempts.push([doc.officialUrl, official, "DIRECT"]);
  if (doc.mirrorUrl) attempts.push([doc.mirrorUrl, validateMirrorUrl, "MIRROR"]);
  const errors: string[] = [];
  for (const [url, validate, method] of attempts) {
    try {
      const retrievalUrl = await downloadPdf(url, file, validate);
      const bytes = await readFile(file);
      if (createHash("sha256").update(bytes).digest("hex") !== doc.sha256) throw new Error("SHA-256 diferente do catálogo");
      return { bytes, file, method, retrievalUrl };
    } catch (error) {
      errors.push(`${method}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  throw new Error(`${doc.id} não foi baixado (${errors.join("; ")}).`);
}

async function importSource(doc: CatalogDocument, work: string) {
  if (!doc.sha256) throw new Error(`${doc.id}: o catálogo não registra o SHA-256.`);
  if (await alreadyImported(doc.sha256)) return `${doc.id}: já importado.`;
  const { bytes, file, method, retrievalUrl } = await fetchVerified(doc, work);
  const { stdout } = await run("pdfinfo", [file], { timeout: 10000 });
  const pageCount = Number(/^Pages:\s+(\d+)/m.exec(stdout)?.[1] ?? 0);
  await importDocument({
    title: doc.title ?? doc.id, officialUrl: doc.officialUrl, kind: doc.kind as Source["kind"], year: doc.year, area: doc.area,
    modality: doc.modality as Modality, family: familyOfCatalog(doc.family).id, course: courseOf(doc.course), pageCount, bytes, acquisitionMethod: method,
    ...(method === "MIRROR" ? { retrievalUrl } : {}),
  });
  return `${doc.id}: importado (${method === "DIRECT" ? "endereço oficial" : "cópia catalogada"}).`;
}

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * Importa cada documento e devolve os que falharam. Uma fonte fora do ar (a
 * SBC, um espelho) tira do ar só as conferências que dependem dela.
 */
async function importSources(docs: CatalogDocument[], work: string) {
  const failed = new Set<string>();
  for (const doc of docs) {
    try {
      console.log(await importSource(doc, work));
    } catch (error) {
      failed.add(doc.id);
      console.error(`${doc.id}: ${errorMessage(error)}`);
    }
  }
  return failed;
}

/** Documentos de que a conferência depende e que não foram importados. */
function missingSources(needed: string[], failed: Set<string>) {
  return needed.filter((id) => failed.has(id));
}

async function main() {
  const files = await publishedReviewFiles();
  const discursiveFiles = await discursiveReviewFiles();
  const work = await mkdtemp(path.join(tmpdir(), "enade-bootstrap-"));
  let failed: Set<string>;
  try {
    failed = await importSources(await neededDocuments(files, discursiveFiles), work);
  } finally {
    await rm(work, { recursive: true, force: true });
  }
  let problems = failed.size;
  for (const file of files) {
    const exam = await reviewDocument(file);
    const missing = missingSources([exam, exam.replace(/-exam$/, "-answer-key")], failed);
    if (missing.length) {
      console.error(`${file}: não publicada; faltam ${missing.join(", ")}.`);
      continue;
    }
    const summary = await publishReview(file);
    problems += summary.rejected.length;
    console.log(describe(summary));
  }
  for (const file of discursiveFiles) {
    const review = await readDiscursiveReview(file);
    const missing = missingSources([review.document, review.standardDocument], failed);
    if (missing.length) {
      console.error(`${file}: não publicada; faltam ${missing.join(", ")}.`);
      continue;
    }
    console.log(describeDiscursive(await publishDiscursiveFile(file)));
  }
  for (const file of await generatedFiles()) console.log(describeGenerated(await publishGeneratedFile(file)));
  problems += await publishReadingReviews();
  if (problems) process.exitCode = 1;
}

/** Leituras conferidas (ADR-021); a de uma prova sem questões publicadas falha sozinha. */
async function publishReadingReviews() {
  let problems = 0;
  for (const file of await readingReviewFiles()) {
    try {
      const summary = await publishReadingReview(file);
      problems += summary.rejected.length;
      console.log(describeReadings(summary));
    } catch (error) {
      problems++;
      console.error(`${file}: leitura não publicada (${errorMessage(error)}).`);
    }
  }
  return problems;
}

try {
  await main();
} catch (error) {
  console.error(errorMessage(error));
  process.exitCode = 1;
} finally {
  await db.end();
}
