// Gera um relatório de extração das questões de provas oficiais já baixadas
// (ver download-sources.mjs): ENADE e PND do Inep, POSCOMP da SBC. Não grava no
// banco e não publica nada: cada questão sai classificada para conferência
// humana. Ver docs/OFFICIAL-SOURCES.md.
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import {
  classify,
  cropBoxes,
  annotatePdfOptionFonts,
  completeness,
  detectGraphics,
  detectRules,
  parseAnswerKey,
  parseBboxHtml,
  pageBands,
  parsePgm,
  parseOcrTsv,
  selectAnswerKey,
  restorePdfOptionMarkers,
  segmentQuestions,
} from "./lib/question-extraction.mjs";
import { assertCalibriTextDocument, assertTextCopyGeometry,
  createDerivedQuestionText } from "./lib/derived-question-text.mjs";
import { poscompFormat } from "./lib/poscomp-extraction.mjs";
import { createAnswerFreeRenderCopy, hasAnswerMarks } from "./lib/answer-free-render-copy.mjs";
import { answerKeyFrom, loadKeyTranscription } from "./lib/answer-key-transcription.mjs";
import { allCatalogDocuments, loadCatalog } from "./lib/source-catalogs.mjs";

const run = promisify(execFile);
const RENDER_DPI = 100;
// Recortes para o estudante (CNT-C1): 200 dpi e WebP sem perda, segundo a
// medição de IMG-P1 em docs/QUESTION-IMAGES-AND-IMPORT.md.
const CROP_DPI = 200;
// Fontes de símbolos matemáticos/lógicos cujo texto extraído não é confiável.
// BundesbahnPi desenha as letras das alternativas; C39 é o código de barras.
const SYMBOL_FONT =
  /symbol|euclid|math|mt ?extra|cambria|wingding|dingbat|zapf/i;
const IGNORED_FONT = /bundesbahn|c39/i;

function options(argv) {
  let pythonSpecified = false;
  const out = {
    directory: "enade-pdfs",
    output: ".local/question-drafts",
    ids: [],
    ocr: false,
    ocrDpi: 200,
    tessdata: null,
    repairCalibri: false,
    python: "python3",
    crops: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const [name, value] = [argv[i], argv[i + 1]];
    if (name === "--ocr") { out.ocr = true; continue; }
    if (name === "--repair-calibri") { out.repairCalibri = true; continue; }
    if (!value || value.startsWith("--")) throw new Error(`${name}: valor ausente.`);
    if (name === "--directory") out.directory = value;
    else if (name === "--output") out.output = value;
    else if (name === "--id") out.ids.push(...value.split(","));
    else if (name === "--tessdata-dir") out.tessdata = resolve(value);
    else if (name === "--ocr-dpi") out.ocrDpi = Number(value);
    else if (name === "--python") { out.python = value; pythonSpecified = true; }
    else if (name === "--crops") out.crops = resolve(value);
    else if (name === "--text-copy")
      throw new Error("--text-copy com recibo externo não é aceito. Use --repair-calibri para gerar uma cópia local a partir do original catalogado.");
    else throw new Error(`Opção desconhecida: ${name}`);
    i++;
  }
  if (!out.ids.length)
    throw new Error(
      "Uso: node scripts/extract-questions.mjs --id enade-2021-bacharelado-exam|poscomp-2024-exam [--directory enade-pdfs] [--output .local/question-drafts] [--crops .local/question-crops] [--repair-calibri --python python3]",
    );
  if (!Number.isInteger(out.ocrDpi) || out.ocrDpi < 150 || out.ocrDpi > 400)
    throw new Error("--ocr-dpi deve ser inteiro de 150 a 400.");
  if (out.ocr && out.repairCalibri)
    throw new Error("--repair-calibri não pode ser combinado com --ocr.");
  if (out.ocr && !out.tessdata)
    throw new Error("--ocr exige --tessdata-dir com por.traineddata local.");
  if (pythonSpecified && !out.repairCalibri && !out.crops)
    throw new Error("--python exige --repair-calibri ou --crops.");
  return out;
}

const CC = "Ciência da Computação";
const EC = "Engenharia de Computação";
const SI = "Sistemas de Informação";
const LC = "Licenciatura em Computação";

// Intervalos impressos nas instruções dos próprios cadernos compartilhados.
function historicalFormat(doc) {
  if (doc.year === 2005) return {
    generalObjectiveThrough: 7, generalDiscursiveThrough: 10, sharedBooklet: true,
    expectedDiscursive: [8, 9, 10, 39, 40, 55, 70, 85].map((n) => `Q${n}`),
    courseScopeFor: (q) => q.number <= 10 ? [CC, EC, SI] :
      q.number <= 40 ? [SI] : q.number <= 55 ? [CC, EC] : q.number <= 70 ? [CC] : [EC],
  };
  if (doc.year === 2008) return {
    generalObjectiveThrough: 8, generalDiscursiveThrough: 10, sharedBooklet: true,
    expectedDiscursive: [9, 10, 20, 39, 40, 59, 60, 79, 80].map((n) => `Q${n}`),
    courseScopeFor: (q) => q.number <= 20 ? [CC, EC, SI] :
      q.number <= 40 ? [CC] : q.number <= 60 ? [EC] : [SI],
  };
  if (doc.year === 2011) return {
    sharedBooklet: true, expectedDiscursive: [1, 2, 3, 4, 5].map((n) => `D${n}`),
    courseScopeFor: (q) => q.kind === "DISCURSIVE" || q.number <= 30 ? [CC, EC, SI, LC] :
      q.number <= 35 ? [LC] : q.number <= 40 ? [CC] : q.number <= 45 ? [EC] : [SI],
  };
  if (doc.year >= 2014 && doc.year <= 2021) return {
    expectedDiscursive: [1, 2, 3, 4, 5].map((n) => `D${n}`),
  };
  if (doc.year === 2023 && doc.family === "ENADE") return {
    generalObjectiveThrough: 9, generalDiscursiveThrough: 1,
    lastObjective: 38, expectedDiscursive: ["D1", "D2"],
  };
  if (doc.id === "pnd-2025-computacao-pv-4" && doc.family === "PND") return {
    generalObjectiveThrough: 30, generalDiscursiveThrough: 1,
    expectedDiscursive: ["D1"], expectedOptionLetters: "ABCD",
    unnumberedDiscursive: true, courseScopeFor: () => [LC],
  };
  throw new Error(`${doc.id}: estrutura da edição ainda não definida; não usar o formato histórico por aproximação.`);
}

/** Formato de extração: o do POSCOMP vem das faixas conferidas; o do ENADE e da PND, dos cadernos. */
function extractionFormat(doc, poscompCatalog) {
  return doc.family === "POSCOMP" ? poscompFormat(doc, poscompCatalog) : historicalFormat(doc);
}

const BLOCK_NAMES = { FORMACAO_GERAL: "FG", COMPONENTE_ESPECIFICO: "Específico" };

async function ocrPages(path, nativePages, work, opts) {
  const model = await readFile(join(opts.tessdata, "por.traineddata"));
  const modelSha256 = createHash("sha256").update(model).digest("hex");
  const { stdout: version, stderr: versionErr } = await run("tesseract", ["--version"]);
  const engine = (version || versionErr).split("\n")[0];
  const pages = new Array(nativePages.length);
  let next = 0;
  // OCR é CPU-bound; limite explícito evita um processo/thread por página.
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (next < nativePages.length) {
      const index = next++, number = index + 1;
      const image = join(work, `ocr-${number}`);
      await run("pdftoppm", ["-png", "-r", String(opts.ocrDpi), "-f", String(number),
        "-l", String(number), "-singlefile", path, image], { maxBuffer: 1024 * 1024 });
      const { stdout: tsv } = await run("tesseract", [image + ".png", "stdout",
        "--tessdata-dir", opts.tessdata, "-l", "por", "--psm", "3", "-c", "tessedit_create_tsv=1"], {
        env: { ...process.env, OMP_THREAD_LIMIT: "1" }, maxBuffer: 16 * 1024 * 1024,
      });
      if (!tsv.startsWith("level\tpage_num\t"))
        throw new Error(`OCR da página ${number} não produziu TSV válido.`);
      const native = nativePages[index];
      pages[index] = restorePdfOptionMarkers(
        parseOcrTsv(tsv, native.width, native.height, opts.ocrDpi), native);
      await rm(image + ".png");
      if (number % 8 === 0 || number === nativePages.length)
        console.error(`OCR: ${number}/${nativePages.length} páginas processadas.`);
    }
  }));
  return { pages, extraction: { method: "OCR", dpi: opts.ocrDpi, engine,
    language: "por", modelSha256, optionMarkers: "PDF_TEXT" } };
}

async function verified(doc, directory) {
  const path = resolve(directory, String(doc.year), `${doc.id}.pdf`);
  const bytes = await readFile(path);
  const sha = createHash("sha256").update(bytes).digest("hex");
  if (sha !== doc.sha256)
    throw new Error(`${doc.id}: SHA-256 diferente do catálogo; nada extraído.`);
  return path;
}

async function symbolPages(path, pageCount) {
  const pages = new Set();
  for (let p = 1; p <= pageCount; p++) {
    const { stdout } = await run("pdffonts", ["-f", p, "-l", p, path]);
    const fonts = stdout
      .split("\n")
      .slice(2)
      .map((l) => l.split(/\s+/)[0]);
    if (fonts.some((f) => SYMBOL_FONT.test(f) && !IGNORED_FONT.test(f)))
      pages.add(p);
  }
  return pages;
}

/** Figuras (detectGraphics) e fios separadores (detectRules) de cada página. */
async function graphics(path, pages, work) {
  const figures = new Map(), rules = new Map();
  const scale = RENDER_DPI / 72;
  for (let p = 1; p <= pages.length; p++) {
    const prefix = join(work, `page-${p}`);
    await run("pdftoppm", [
      "-gray",
      "-r",
      String(RENDER_DPI),
      "-f",
      String(p),
      "-l",
      String(p),
      "-singlefile",
      path,
      prefix,
    ]);
    const image = parsePgm(await readFile(prefix + ".pgm"));
    const page = pages[p - 1];
    figures.set(p, detectGraphics({ ...image, scale }, page.words, pageBands(page)));
    rules.set(p, detectRules({ ...image, scale }));
  }
  return { figures, rules };
}

function markdown(doc, items, check) {
  const count = (fn) => items.filter(fn).length;
  const statuses = [
    "rascunho",
    "revisao-manual",
    "discursiva",
    "anulada",
    "sem-gabarito-definitivo",
  ];
  const lines = [
    `# ${doc.title}`,
    "",
    `Fonte: ${doc.officialUrl ?? `cópia de espelho ${doc.mirrorUrl} (sem URL oficial no catálogo)`} · SHA-256 ${doc.sha256}`,
    "",
    "Extração automática para conferência. Nada foi publicado. Compare cada item com a página original antes de criar o rascunho.",
    "",
    check.missing.length || check.unexpected.length
      ? `**Extração incompleta.** Ausentes em relação ao gabarito: ${check.missing.join(", ") || "nenhum"}. Inesperados ou repetidos: ${check.unexpected.join(", ") || "nenhum"}. Nenhum item desta prova deve virar rascunho até a conferência da numeração.`
      : "Numeração completa segundo a distribuição do caderno e o gabarito disponível.",
    "",
    "| Situação | Questões |",
    "| --- | ---: |",
    ...statuses.map((s) => `| ${s} | ${count((i) => i.status === s)} |`),
    "",
    "| Questão | Bloco | Páginas | Situação | Gabarito | Alertas |",
    "| --- | --- | --- | --- | --- | --- |",
    ...items.map(
      (i) =>
        `| ${i.key} | ${BLOCK_NAMES[i.block] ?? i.block ?? "—"} | ${i.pages.join(", ")} | ${i.status} | ${i.answer ?? "—"} | ${i.flags.join(", ") || "—"} |`,
    ),
    "",
  ];
  return lines.join("\n");
}

async function extract({ documents, poscompCatalog }, id, opts) {
  const doc = documents.find((d) => d.id === id);
  if (!doc || doc.kind !== "EXAM")
    throw new Error(`${id}: prova não encontrada no catálogo.`);
  const format = extractionFormat(doc, poscompCatalog);
  if (opts.repairCalibri) assertCalibriTextDocument(doc);
  const keyDoc = selectAnswerKey(documents, doc);
  const examPath = await verified(doc, opts.directory);
  const keyAvailable = !!keyDoc?.sha256;
  const keyPath = keyAvailable ? await verified(keyDoc, opts.directory) : null;
  const work = await mkdtemp(join(tmpdir(), "enade-extract-"));
  try {
    const { stdout: html } = await run("pdftotext", ["-bbox", examPath, "-"], {
      maxBuffer: 64 * 1024 * 1024,
    });
    let nativePages = parseBboxHtml(html);
    let textPages = nativePages;
    let textCopy = null;
    if (opts.repairCalibri) {
      const derived = await createDerivedQuestionText({ document: doc, originalPath: examPath,
        workDirectory: work, python: opts.python });
      const { stdout: textHtml } = await run("pdftotext", ["-bbox", derived.path, "-"], {
        timeout: 30000, maxBuffer: 64 * 1024 * 1024,
      });
      textPages = parseBboxHtml(textHtml);
      assertTextCopyGeometry(nativePages, textPages);
      textCopy = derived.receipt;
    }
    // Provas com a resposta assinalada (POSCOMP 2011–2014): figuras e recortes
    // saem de uma cópia sem a marcação; o texto continua vindo do original.
    const renderCopy = hasAnswerMarks(doc) ? await createAnswerFreeRenderCopy({
      document: doc, originalPath: examPath, workDirectory: work, python: opts.python }) : null;
    const renderPath = renderCopy?.path ?? examPath;
    let optionFonts = null;
    if (doc.year <= 2011 && !opts.ocr) {
      const { stdout: xml } = await run("pdftohtml", ["-xml", "-i", "-hidden", "-stdout", examPath], {
        timeout: 30000, maxBuffer: 64 * 1024 * 1024,
      });
      const annotated = annotatePdfOptionFonts(nativePages, xml, format.expectedOptionLetters ?? "ABCDE");
      nativePages = annotated.pages;
      textPages = nativePages;
      optionFonts = { fonts: annotated.fonts, markers: annotated.markers, unmatched: annotated.unmatched };
    }
    const { pages, extraction } = opts.ocr ? await ocrPages(examPath, nativePages, work, opts) :
      { pages: textPages, extraction: { method: "PDF_TEXT", ...(optionFonts ? { optionFonts } : {}),
        ...(textCopy ? { textCopy } : {}) } };
    // Texto impresso em duplicata (POSCOMP 2009, p. 17) volta a uma palavra antes da segmentação.
    if (format.repairWords) for (const set of new Set([nativePages, pages])) format.repairWords(set);
    // Ruído próprio do formato (cabeçalho e títulos de bloco do POSCOMP) sai da transcrição e dos recortes.
    if (format.markNoise) for (const set of new Set([nativePages, pages])) format.markNoise(set);
    const readKey = format.parseAnswerKey ?? parseAnswerKey;
    const keyText = keyPath ? (await run("pdftotext", ["-layout", keyPath, "-"])).stdout : "";
    const keyWithoutText = keyPath !== null && !keyText.replace(/\f/g, "").trim();
    // Gabarito só em imagem usa a transcrição visual versionada, se houver (POSCOMP 2025).
    const transcription = keyAvailable ? await loadKeyTranscription(keyDoc) : null;
    const key = answerKeyFrom({ keyDoc, keyText, transcription, readKey });
    const { answers, definitive, pages: keyPages } = key;
    const questions = segmentQuestions(pages, format);
    // Gabaritos de 2008 explicitam "Discursiva" na mesma numeração Qn.
    for (const question of questions)
      if (answers.get(question.key) === "DISCURSIVA") question.kind = "DISCURSIVE";
    const pageGraphics = await graphics(renderPath, nativePages, work);
    const items = classify(questions, {
      answers,
      definitive,
      graphicsByPage: pageGraphics.figures,
      symbolPages: await symbolPages(examPath, pages.length),
      keyAvailable,
      ...format,
    }).map((item) => ({
      ...item,
      ...(textCopy ? { flags: [...item.flags, "texto-derivado-calibri"],
        status: item.status === "rascunho" ? "revisao-manual" : item.status } : {}),
      source: {
        examId: doc.id,
        examSha256: doc.sha256,
        answerKeyId: keyAvailable ? keyDoc.id : null,
        answerKeySha256: keyAvailable ? keyDoc.sha256 : null,
        answerKeyDefinitive: definitive,
        ...(keyPages.has(item.key) ? { answerKeyPage: keyPages.get(item.key) } : {}),
      },
    }));
    const lastObjective = format.lastObjective ?? (doc.year === 2005 ? 85 : doc.year === 2008 ? 80 :
      doc.year === 2011 ? 50 : doc.family === "PND" ? 80 : 35);
    const coverage = new Map(answers);
    for (let number = 1; number <= lastObjective; number++)
      if (!format.expectedDiscursive.includes(`Q${number}`) && !coverage.has(`Q${number}`))
        coverage.set(`Q${number}`, null);
    const check = completeness(items, coverage);
    // O gabarito de múltipla escolha omite discursivas: conferir também a
    // distribuição declarada pelo caderno, sem criar itens vazios ausentes.
    for (const key of format.expectedDiscursive)
      if (!items.some((i) => i.key === key) && !check.missing.includes(key)) check.missing.push(key);
    for (const item of items)
      if (item.kind === "DISCURSIVE" && !format.expectedDiscursive.includes(item.key) &&
        !check.unexpected.includes(item.key)) check.unexpected.push(item.key);
    const warnings = [
      ...(textCopy ? ["Texto extraído de cópia Unicode gerada localmente; imagem, páginas e procedência pertencem ao PDF original. A cópia e seu recibo não aprovam a fidelidade do item."] : []),
      ...(optionFonts ? ["Marcadores das edições antigas foram comparados ao XML de fontes do próprio PDF; alternativas e reconstruções de layout continuam exigindo conferência visual."] : []),
      ...(opts.ocr ? ["OCR exige confronto de cada item com a página renderizada, inclusive alternativas, símbolos e figuras."] : []),
      ...(doc.year < 2014 ? ["Caderno compartilhado: os blocos de outros cursos foram preservados com courseScope e não são automaticamente questões de Ciência da Computação."] : []),
      ...(!definitive ? ["O gabarito não se declara definitivo; confirmação documental pendente."] : []),
      ...(!keyAvailable ? ["Gabarito correspondente não disponível: nenhuma resposta inferida ou substituída por outro tipo de prova."] : []),
      ...(keyWithoutText && !key.transcription ? ["O gabarito não tem camada de texto (só imagem): leia as respostas na página renderizada; nenhuma foi inferida."] : []),
      ...(key.transcription ? [`O gabarito não tem camada de texto: as respostas vêm da transcrição visual ${key.transcription.file}, com ${key.transcription.readers.length} leituras concordantes. O extrator não leu nem inferiu respostas; a conferência confronta cada letra com a imagem do gabarito.`] : []),
      ...(format.unnumberedDiscursive ? ["D1 é identificador técnico da única discursiva sem número impresso (*** na capa), não uma numeração atribuída pelo Inep."] : []),
    ];
    // Numeração incompleta compromete a segmentação de todas as questões.
    if (check.missing.length || check.unexpected.length)
      for (const item of items)
        if (item.status === "rascunho") {
          item.status = "revisao-manual";
          item.flags.push("prova-incompleta");
        }
    await mkdir(opts.output, { recursive: true });
    await writeFile(
      join(opts.output, `${id}.questions.json`),
      JSON.stringify(
        { document: doc.id, completeness: check,
          extraction: key.transcription ? { ...extraction, answerKey: key.transcription } : extraction,
          warnings, items },
        null,
        2,
      ) + "\n",
    );
    await writeFile(
      join(opts.output, `${id}.report.md`),
      markdown(doc, items, check),
    );
    if (opts.crops)
      await renderCrops(doc, renderPath, questions, items, nativePages, pageGraphics, opts.crops, work,
        renderCopy?.receipt, format.cropLayout ?? {});
    return { items, check };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

const escapeHtml = (value) => String(value).replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/**
 * Recortes de cada questão a partir do PDF original (CNT-C1): WebP sem perda,
 * sem metadados, com manifesto (página, caixa em pontos, SHA-256, dimensões) e
 * uma folha de conferência para o agente revisor (CNT-V1).
 */
async function renderCrops(doc, examPath, questions, items, pages, pageGraphics, root, work,
  renderCopy = null, cropLayout = {}) {
  const directory = join(root, doc.id);
  await rm(directory, { recursive: true, force: true });
  await mkdir(directory, { recursive: true });
  const scale = CROP_DPI / 72;
  const tool = async (cmd, args) => {
    const { stdout, stderr } = await run(cmd, args);
    return (stdout || stderr).split("\n")[0].trim();
  };
  const renderer = {
    dpi: CROP_DPI,
    format: "image/webp",
    lossless: true,
    pages: pages.map((page, index) => ({ page: index + 1, width: page.width, height: page.height })),
    pdftoppm: await tool("pdftoppm", ["-v"]),
    imagemagick: await tool("convert", ["-version"]),
  };
  const byKey = new Map(items.map((item) => [item.key, item]));
  const overrides = JSON.parse(await readFile(new URL("../data/question-crop-overrides.json",
    import.meta.url), "utf8")).documents[doc.id] ?? {};
  const entries = [];
  for (const question of questions) {
    const fragments = [];
    const override = overrides[question.key];
    for (const box of override?.boxes ??
      cropBoxes(question, pages, pageGraphics.figures, { rulesByPage: pageGraphics.rules, ...cropLayout })) {
      if (!pages[box.page - 1] || box.x0 < 0 || box.y0 < 0 || box.x1 <= box.x0 || box.y1 <= box.y0 ||
        box.x1 > pages[box.page - 1].width + 1 || box.y1 > pages[box.page - 1].height + 1)
        throw new Error(`${doc.id} ${question.key}: caixa de recorte manual fora da página.`);
      const name = `${question.key}-${fragments.length + 1}`;
      const png = join(work, name);
      const px = (v) => Math.round(v * scale);
      await run("pdftoppm", ["-r", String(CROP_DPI), "-f", String(box.page), "-l", String(box.page),
        "-x", String(px(box.x0)), "-y", String(px(box.y0)),
        "-W", String(px(box.x1) - px(box.x0)), "-H", String(px(box.y1) - px(box.y0)),
        "-png", "-singlefile", examPath, png]);
      const file = `${name}.webp`;
      await run("convert", [png + ".png", "-strip", "-define", "webp:lossless=true",
        "-define", "webp:method=6", join(directory, file)]);
      await rm(png + ".png");
      const bytes = await readFile(join(directory, file));
      const [width, height] = (await tool("identify", ["-format", "%w %h", join(directory, file)]))
        .split(" ").map(Number);
      fragments.push({
        file, page: box.page,
        box: Object.fromEntries(Object.entries(box).filter(([k]) => k !== "page")
          .map(([k, v]) => [k, Math.round(v * 100) / 100])),
        width, height, byteSize: bytes.length,
        sha256: createHash("sha256").update(bytes).digest("hex"),
      });
    }
    const item = byKey.get(question.key);
    // Linha atribuída à questão que não cabe em nenhum recorte: o agente
    // revisor confere o item com atenção (pode ser instrução de outro bloco).
    const outside = question.lines.filter((line) => !fragments.some((f) =>
      f.page === line.page && (line.yMin + line.yMax) / 2 >= f.box.y0 &&
      (line.yMin + line.yMax) / 2 <= f.box.y1 && (line.xMax ?? 0) <= f.box.x1 + 2)).length;
    entries.push({ key: question.key, number: question.number, kind: question.kind,
      status: item?.status ?? null, answer: item?.answer ?? null,
      ...(override ? { override: override.note } : {}),
      ...(outside ? { warnings: [`${outside} linha(s) da transcrição fora do recorte`] } : {}),
      ...(fragments.length ? {} : { warnings: ["sem recorte"] }),
      fragments });
  }
  const manifest = { document: doc.id, examSha256: doc.sha256, renderer,
    ...(renderCopy ? { renderCopy } : {}), items: entries };
  await writeFile(join(root, `${doc.id}.crops.json`), JSON.stringify(manifest, null, 1) + "\n");
  // Folha de conferência: recorte, número, gabarito e transcrição lado a lado.
  const sheet = entries.map((entry) => {
    const item = byKey.get(entry.key);
    const options = (item?.options ?? []).map((o) =>
      `<li><b>${o.letter}</b> ${escapeHtml(o.text)}</li>`).join("");
    return `<section id="${entry.key}"><h2>${entry.key} · páginas ${[...new Set(entry.fragments.map((f) => f.page))].join(", ")} · gabarito ${escapeHtml(entry.answer ?? "—")} · ${escapeHtml(entry.status ?? "")}</h2>
<div class="crops">${entry.fragments.map((f) => `<img src="${doc.id}/${f.file}" width="${f.width / 2}" alt="${entry.key}, fragmento da página ${f.page}">`).join("")}</div>
${entry.override ? `<p><b>Recorte manual:</b> ${escapeHtml(entry.override)}</p>` : ""}
${entry.warnings ? `<p class="flags"><b>${entry.warnings.map(escapeHtml).join(" · ")}</b></p>` : ""}
${item?.flags?.length ? `<p class="flags">${item.flags.map(escapeHtml).join(" · ")}</p>` : ""}
<details><summary>Transcrição automática</summary><p>${escapeHtml(item?.prompt ?? "")}</p><ol>${options}</ol></details></section>`;
  }).join("\n");
  await writeFile(join(root, `${doc.id}.review.html`), `<!doctype html><meta charset="utf-8"><title>${escapeHtml(doc.title)} · conferência dos recortes</title>
<style>body{font:15px system-ui;margin:24px;max-width:1100px}section{border-top:1px solid #ccc;padding:12px 0}h2{font-size:15px}.crops{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start}img{border:1px solid #ddd}.flags{color:#9a2d17}</style>
<h1>${escapeHtml(doc.title)}</h1><p>SHA-256 ${doc.sha256} · ${CROP_DPI} dpi · ${entries.length} itens. Conferir em cada item: a questão inteira está no recorte (enunciado, figuras, todas as alternativas), número e gabarito corretos.</p>
${sheet}\n`);
  const total = entries.reduce((sum, e) => sum + e.fragments.reduce((s, f) => s + f.byteSize, 0), 0);
  console.error(`${doc.id}: ${entries.length} questões, ${entries.reduce((n, e) => n + e.fragments.length, 0)} recortes, ${(total / 1e6).toFixed(1)} MB.`);
}

const opts = options(process.argv.slice(2));
const sources = { documents: await allCatalogDocuments(), poscompCatalog: await loadCatalog("poscomp") };
let failed = false;
for (const id of opts.ids) {
  try {
    const { items, check } = await extract(sources, id, opts);
    const by = (s) => items.filter((i) => i.status === s).length;
    if (check.missing.length || check.unexpected.length) failed = true;
    console.log(
      `${id}: ${items.length} questões${check.missing.length || check.unexpected.length ? ` (INCOMPLETA: faltam ${check.missing.join(",") || "—"}; inesperadas ${check.unexpected.join(",") || "—"})` : ""} · rascunho ${by("rascunho")} · revisão manual ${by("revisao-manual")} · discursivas ${by("discursiva")} · anuladas ${by("anulada")} · sem gabarito definitivo ${by("sem-gabarito-definitivo")}`,
    );
  } catch (err) {
    failed = true;
    console.error(err instanceof Error ? err.message : String(err));
  }
}
if (failed) process.exitCode = 1;
