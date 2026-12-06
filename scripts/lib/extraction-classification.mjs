// Sinais de qualidade de texto, leitura/seleção de gabaritos, completude e
// classificação conservadora das questões extraídas (CQ2-SCR1).
import { overlaps } from "./extraction-graphics.mjs";
import { joinParagraphs, splitOptions } from "./extraction-segmentation.mjs";

const SYMBOL_MOJIBAKE = /[®©±ÙÚØÞßÐ¾¼½¹²³¬¤¦¨¯´¸×÷µ¶\uF000-\uF8FF\uFFFD]/;
const CODE_LIKE =
  /[{}]|==|!=|\+\+|->|#include|\b(int|void|return|printf|public|static|def|elif|struct)\s+[\w(*]|\bwhile\s*\(|\w\[\w*\]/;
const ILLEGIBLE =
  /[\u0100-\u024F\u0250-\u02FF\u0370-\u03FF\u0000-\u0008\u000B-\u001F]/;
const COMBINING_NOTATION = /[\u0304\u0305\u0332\u20D0-\u20FF]/;
const MIXED_CASE = /\b[a-zà-ú]+[A-ZÀ-Ú][A-Za-zÀ-ú]*\b/;
const MENTIONS_FIGURE =
  /\b(figuras?|imagem|imagens|gráficos?|diagramas?|tabelas?|mapas?|charges?|esquemas?|ilustra(?:da|do|ção)?|tirinhas?|infográficos?)\b/i;

export function textFlags(text) {
  const flags = [];
  if (MENTIONS_FIGURE.test(text)) flags.push("mencao-a-figura");
  if (MIXED_CASE.test(text)) flags.push("versalete");
  if (/^[A-ZÀ-Ú][A-ZÀ-Ú'-]+,\s+(?:[A-Z]\.\s*)+[a-zà-ú]/m.test(text))
    flags.push("referencia-versalete");
  if (ILLEGIBLE.test(text)) flags.push("texto-ilegivel");
  if (COMBINING_NOTATION.test(text)) flags.push("notacao-combinada");
  if (SYMBOL_MOJIBAKE.test(text)) flags.push("caracteres-suspeitos");
  if (CODE_LIKE.test(text)) flags.push("codigo");
  if (/[a-zà-ú]-$/m.test(text)) flags.push("hifenizacao");
  return flags;
}

/** Muitas linhas muito curtas seguidas indicam tabela ou fórmula desmontada. */
export function looksTabular(lines) {
  let run = 0;
  for (const line of lines) {
    run = !line.marker && line.text.trim().length <= 6 ? run + 1 : 0;
    if (run >= 5) return true;
  }
  return false;
}

/**
 * Gabarito: "QUESTÃO 12 B", "12 B", "12 - B", "13 ANULADA", discursivas "***".
 * Retorna mapa "Q12" → "B" | "ANULADA" e se o documento se declara definitivo.
 */
export function parseAnswerKey(text) {
  const answers = new Map();
  const re =
    /(?:QUEST[ÃA]O[^\S\r\n]+)?(DISCURSIVA[^\S\r\n]+)?\b(\d{1,3})[^\S\r\n]*-?[^\S\r\n]+([A-E]|ANULADA|DISCURSIVA|\*{3})(?=[^\S\r\n]|$)/gim;
  for (const [, discursive, number, value] of text.matchAll(re)) {
    const key = `${discursive ? "D" : "Q"}${Number(number)}`;
    const answer = value.toUpperCase();
    if (answers.has(key) && answers.get(key) !== answer)
      throw new Error(`Gabarito contraditório para ${key}.`);
    answers.set(key, answer);
  }
  return { answers, definitive: /DEFINITIV/i.test(text) };
}

/**
 * PND tem gabarito próprio por tipo; POSCOMP com variante (ex.: 2017 Tipo 1) casa
 * exatamente a variante; ENADE separa cursos da mesma modalidade pela área.
 */
export function selectAnswerKey(documents, exam) {
  let candidates = documents.filter((d) => d.kind === "ANSWER_KEY" &&
    d.year === exam.year && d.modality === exam.modality && d.family === exam.family &&
    (!exam.area || !d.area || d.area === exam.area));
  if (exam.family === "PND") {
    const variant = /tipo\s+(\d+)\s*$/i.exec(exam.variant ?? "")?.[1];
    if (!variant) return null;
    candidates = candidates.filter((d) => /tipo\s+(\d+)\s*$/i.exec(d.variant ?? "")?.[1] === variant);
  }
  if (exam.family === "POSCOMP" && exam.variant) {
    candidates = candidates.filter((d) => d.variant === exam.variant);
  }
  if (candidates.length > 1) throw new Error(`${exam.id}: mais de um gabarito compatível; conferir variante.`);
  return candidates[0] ?? null;
}

/** Confere a extração contra o gabarito: itens ausentes ou repetidos. */
export function completeness(items, answers) {
  const keys = items.map((i) => i.key);
  return {
    missing: [...answers.keys()].filter(
      (k) => k.startsWith("Q") && !keys.includes(k),
    ),
    unexpected: keys.filter(
      (k, i) => keys.indexOf(k) !== i ||
        (k.startsWith("Q") && items[i].kind !== "DISCURSIVE" && !answers.has(k)),
    ),
  };
}

/**
 * Classifica cada questão. Só vira "rascunho" a objetiva sem nenhuma suspeita,
 * com gabarito definitivo e não anulada; o resto vai para filas próprias.
 */
export function classify(
  questions,
  { answers, definitive, graphicsByPage, symbolPages, generalObjectiveThrough = 8,
    generalDiscursiveThrough = 2, sharedBooklet = false, courseScopeFor,
    expectedOptionLetters = "ABCDE", keyAvailable = true, blockFor },
) {
  const seen = new Map();
  for (const q of questions) seen.set(q.key, (seen.get(q.key) ?? 0) + 1);
  return questions.map((q) => {
    const flags = new Set();
    if (!keyAvailable) flags.add("gabarito-ausente");
    if (q.sharedContext) flags.add("texto-compartilhado");
    if (q.unnumbered) flags.add("discursiva-sem-numero");
    if (sharedBooklet) flags.add("caderno-compartilhado");
    const courseScope = courseScopeFor?.(q) ?? [];
    if (courseScope.length && !courseScope.includes("Ciência da Computação"))
      flags.add("fora-escopo-ciencia-computacao");
    if (seen.get(q.key) > 1) flags.add("numero-repetido");
    const pages = [...new Set(q.lines.map((l) => l.page))];
    if (q.lines.some((l) => l.ocr)) flags.add("revisao-ocr");
    if (q.lines.some((l) => l.pdfOptionMarker)) flags.add("marcador-recuperado-pdf");
    if (q.lines.some((l) => l.pdfOptionFontMarker)) flags.add("marcador-fonte-pdf");
    if (q.lines.some((l) => l.columnAdjusted)) flags.add("revisao-colunas-pdf");
    for (const region of q.regions)
      if ((graphicsByPage.get(region.page) ?? []).some((b) => overlaps(b, region)))
        flags.add("figura");
    if (pages.some((p) => symbolPages.has(p))) flags.add("fonte-de-simbolos");
    const block = blockFor ? blockFor(q) :
      (q.kind === "DISCURSIVE" && q.number <= generalDiscursiveThrough) ||
      (q.kind === "OBJECTIVE" && q.number <= generalObjectiveThrough)
        ? "FORMACAO_GERAL"
        : "COMPONENTE_ESPECIFICO";
    const base = {
      key: q.key,
      kind: q.kind,
      number: q.number,
      block,
      pages,
      ligatureJoins: q.joins ?? [],
      ...(courseScope.length ? { courseScope } : {}),
    };
    if (q.kind === "DISCURSIVE") {
      for (const f of textFlags(q.lines.map((l) => l.text).join("\n")))
        flags.add(f);
      return {
        ...base,
        status: "discursiva",
        flags: [...flags],
        prompt: joinParagraphs(q.lines),
      };
    }
    const answer = answers.get(q.key) ?? null;
    const { prompt, options, letters, reconstructed } = splitOptions(q.lines, expectedOptionLetters);
    if (reconstructed) flags.add("alternativas-reconstruidas-layout");
    if (!options) flags.add("alternativas");
    if (looksTabular(q.lines)) flags.add("tabela");
    const promptText = joinParagraphs(prompt);
    const optionTexts = (options ?? []).map((o) => ({
      letter: o.letter,
      text: joinParagraphs(o.lines),
    }));
    if (!promptText.trim()) flags.add("enunciado-ausente");
    if (options && optionTexts.some((option) => !option.text.trim()))
      flags.add("alternativa-vazia");
    for (const f of textFlags([promptText, ...optionTexts.map((o) => o.text)].join("\n")))
      flags.add(f);
    let status = "rascunho";
    if (answer === "ANULADA") status = "anulada";
    else if (!answer || !/^[A-E]$/.test(answer) || !definitive)
      status = "sem-gabarito-definitivo";
    else if (flags.size) status = "revisao-manual";
    return {
      ...base,
      status,
      flags: [...flags],
      answer,
      prompt: promptText,
      options: optionTexts,
      ...(options ? {} : { optionLetters: letters }),
    };
  });
}
