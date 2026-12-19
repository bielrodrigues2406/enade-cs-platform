// Segmentação de questões, recomposição de parágrafos e separação de
// alternativas a partir das páginas/linhas estruturadas em extraction-layout.mjs (CQ2-SCR1).
import {
  contentWords,
  fixSmallCapsLabels,
  groupLines,
  isOptionMarker,
  lineHeader,
  lineText,
  pageBands,
  splitColumns,
} from "./extraction-layout.mjs";

const NOISE = /^(área livre|rascunho|formação geral|componente específico)$/i;
// Depois das questões vem o questionário de percepção, com itens também
// chamados "QUESTÃO 1..9"; a extração termina ali.
const END_OF_EXAM = /^question[áa]rio de percep[çc][aã]o(?: (?:da|sobre a) prova)?$/i;

/** Marcador padrão: letra A–E isolada em fonte de símbolos (ENADE, PND). */
const symbolOptionMarker = (word) => (isOptionMarker(word) ? word.text : null);

/**
 * Fórmula em destaque na linha do cabeçalho (numerador de fração, limite de
 * integral) sobe acima dela e vira uma linha própria antes de "QUESTÃO NN"
 * (POSCOMP 2024, Q8 e Q9). Essa linha cruza a altura do cabeçalho e fica à
 * direita do rótulo, então pertence a ele e não à questão anterior.
 */
function attachRaisedHeaderParts(lines, labelOf = lineHeader) {
  const out = [];
  for (const line of lines) {
    const header = labelOf(line);
    const labelEnd = header ? line.words[header.size - 1].xMax : Infinity;
    const raised = (part) => part.xMin > labelEnd &&
      Math.min(part.yMax, line.yMax) - Math.max(part.yMin, line.yMin) >= 0.3 * (part.yMax - part.yMin);
    let merged = line;
    while (out.length && raised(out.at(-1))) {
      const part = out.pop();
      const words = [...merged.words, ...part.words].sort((a, b) => a.xMin - b.xMin);
      merged = { ...merged, words, joins: [...merged.joins, ...part.joins],
        yMin: Math.min(merged.yMin, part.yMin), yMax: Math.max(merged.yMax, part.yMax),
        xMax: Math.max(merged.xMax, part.xMax) };
    }
    out.push(merged);
  }
  return out;
}

/**
 * Linha que abre um enunciado comum a várias questões. O ENADE escreve
 * "Texto para as questões 9 e 10"; o POSCOMP 2011–2014 escreve
 * "Para responder às questões 21 e 22, considere…" ou
 * "Considere o algoritmo… e responda às questões 21 e 22."
 * O grupo 1 traz a lista ou o intervalo de números.
 */
const SHARED_CONTEXT_LABEL =
  /^(?:Texto para (?:as )?|Para responder (?:[àa]s )?|Considere\b.*\bresponda (?:[àa]s )?)quest[õo]es\s+(?:de\s+)?([\d\s,ea–-]+)/i;

/**
 * Percorre páginas → colunas → linhas e distribui as linhas pelas questões.
 * Cada questão guarda as regiões (página, coluna, faixa vertical) que ocupa,
 * usadas depois para atribuir figuras. `singleColumn` desliga a detecção de
 * colunas em cadernos de coluna única, onde uma figura centrada pode deixar o
 * meio da página sem palavras e parecer o vão entre duas colunas.
 * `questionHeader(line, previousNumber)` substitui o rótulo "QUESTÃO NN" nos
 * cadernos que numeram a questão de outro jeito; `questionLabel(line)`
 * reconhece esse rótulo sem conferir a sequência, para juntar a ele as partes
 * elevadas da mesma linha.
 */
export function segmentQuestions(pages, {
  unnumberedDiscursive = false,
  optionMarker = symbolOptionMarker,
  singleColumn = false,
  questionHeader = null,
  questionLabel = null,
} = {}) {
  const questions = [];
  let current = null;
  let ended = false;
  let shared = null;
  const contexts = new Map();
  pages.forEach((page, pageIndex) => {
    if (ended) return;
    const bands = pageBands(page);
    const words = contentWords(page, bands);
    const columns = singleColumn ? [{ x0: 0, x1: page.width, words }] : splitColumns(page, words);
    for (const column of columns) {
      if (ended) break;
      let region = null;
      const openRegion = (y) => {
        if (!current) return;
        region = {
          page: pageIndex + 1,
          x0: column.x0,
          x1: column.x1,
          y0: y,
          y1: y,
          lines: 0,
        };
        current.regions.push(region);
      };
      openRegion(bands.top);
      const lines = attachRaisedHeaderParts(groupLines(column.words).flatMap((line) => {
        const start = line.words.findIndex((w, i) => i > 0 &&
          /^QUEST[ÃA]O$/.test(w.text) && lineHeader({ words: line.words.slice(i) }));
        if (start < 0) return [line];
        return [line.words.slice(0, start), line.words.slice(start)].map((ws) => ({
          ...line, words: ws, xMin: ws[0].xMin,
          xMax: Math.max(...ws.map((w) => w.xMax)),
        }));
      }), questionLabel ?? lineHeader);
      for (const line of lines) {
        const rawText = lineText(line.words);
        const sharedLabel = SHARED_CONTEXT_LABEL.exec(rawText);
        if (sharedLabel) {
          const numbers = sharedLabel[1].match(/\d+/g)?.map(Number) ?? [];
          const targets = /\s+a\s+|[–-]/.test(sharedLabel[1]) && numbers.length === 2 ?
            Array.from({ length: Math.min(1000, numbers[1] - numbers[0] + 1) }, (_, i) => numbers[0] + i) : numbers;
          shared = { lines: [], regions: [], joins: [] };
          for (const number of targets) contexts.set(number, shared);
          if (region) region.y1 = line.yMin;
          current = null;
          region = null;
        }
        if (
          questions.length >= 10 &&
          END_OF_EXAM.test(line.words.map((w) => w.text).join(" "))
        ) {
          ended = true;
          break;
        }
        // Formato com rótulo próprio (POSCOMP 2010–2014) recebe o número da questão anterior.
        const header = (questionHeader ? questionHeader(line, questions.at(-1)?.number) : lineHeader(line)) ??
          (unnumberedDiscursive &&
          /^QUEST[ÃA]O DISCURSIVA\s*$/i.test(rawText) ?
          { kind: "D", number: 1, size: line.words.length, unnumbered: true } : null);
        if (shared && !header) {
          shared.lines.push({ text: rawText, yMin: line.yMin, yMax: line.yMax,
            xMax: line.xMax, marker: null, page: pageIndex + 1,
            ...(line.words.some((w) => w.ocrConfidence !== undefined) ? { ocr: true } : {}) });
          shared.regions.push({ page: pageIndex + 1, x0: column.x0, x1: column.x1,
            y0: line.yMin, y1: line.yMax, lines: 1 });
          shared.joins.push(...line.joins);
          continue;
        }
        const lastObjective = [...questions]
          .reverse()
          .find((q) => q.kind === "OBJECTIVE");
        if (
          header?.kind === "Q" &&
          lastObjective &&
          header.number < lastObjective.number - 5 &&
          questions.length >= 10
        ) {
          ended = true;
          break;
        }
        if (header) {
          shared = null;
          if (region) region.y1 = line.yMin;
          const context = header.kind === "Q" ? contexts.get(header.number) : null;
          current = {
            key: `${header.kind}${header.number}`,
            kind: header.kind === "D" || header.discursive ? "DISCURSIVE" : "OBJECTIVE",
            number: header.number,
            lines: context ? [...context.lines] : [],
            regions: context ? [...context.regions] : [],
            joins: context ? [...context.joins] : [],
            ...(context ? { sharedContext: true } : {}),
            ...(header.unnumbered ? { unnumbered: true } : {}),
          };
          questions.push(current);
          openRegion(line.yMin);
          const rest = line.words.slice(header.size);
          if (!rest.length) continue;
          line.words = rest;
        }
        if (!current) continue;
        const text = fixSmallCapsLabels(lineText(line.words));
        if (NOISE.test(text.trim())) continue;
        current.lines.push({
          text,
          yMin: line.yMin,
          yMax: line.yMax,
          xMax: line.xMax,
          marker: optionMarker(line.words[0]),
          page: pageIndex + 1,
          ...(line.words.some((w) => w.ocrConfidence !== undefined) ? { ocr: true } : {}),
          ...(line.words.some((w) => w.pdfOptionMarker) ? { pdfOptionMarker: true } : {}),
          ...(line.words.some((w) => w.pdfOptionFontChecked) ? {
            words: line.words,
            columnXMin: column.x0,
            columnXMax: column.x1,
            pdfOptionFontMarker: line.words.some((w) => w.pdfOptionFontMarker),
          } : {}),
          ...(column.adjusted ? { columnAdjusted: true } : {}),
        });
        current.joins.push(...line.joins);
        if (region) {
          region.y1 = line.yMax;
          region.lines++;
        }
      }
      if (region && !ended) region.y1 = bands.bottom;
    }
  });
  for (const q of questions)
    q.regions = q.regions.filter((r) => r.lines || r.y1 - r.y0 > 120);
  return questions;
}

const LIST_ITEM = /^(?:[IVX]{1,4}[.)]|•|\d{1,2}[.)]|[a-e]\))\s/;
const OWN_LINE = /^(PORQUE|TEXTO [IVX]+)$/;
const CITATION = /^(Disponível em:|[A-ZÀ-Ú][A-ZÀ-Ú'-]+,\s+[A-ZÀ-Ú]\.)/;

/**
 * Junta linhas quebradas em parágrafos. Novo parágrafo em itens de lista,
 * "PORQUE", "TEXTO I", referências, espaço vertical maior ou quando a linha
 * anterior termina uma frase antes da margem direita.
 */
export function joinParagraphs(lines) {
  const right = new Map();
  for (const l of lines)
    right.set(l.page, Math.max(right.get(l.page) ?? 0, l.xMax ?? 0));
  const out = [];
  let previous = null;
  for (const line of lines) {
    const height = line.yMax - line.yMin;
    const samePage = previous && line.page === previous.page;
    const gap = samePage ? line.yMin - previous.yMax : 0;
    const prevShort =
      previous &&
      previous.xMax !== undefined &&
      /[.:!?)]$/.test(previous.text) &&
      previous.xMax < (right.get(previous.page) ?? 0) - 40;
    const afterListItem =
      out.length &&
      LIST_ITEM.test(out[out.length - 1]) &&
      /\.$/.test(previous.text) &&
      /^[A-ZÀ-Ú]/.test(line.text) &&
      !LIST_ITEM.test(line.text);
    if (
      !out.length ||
      afterListItem ||
      LIST_ITEM.test(line.text) ||
      OWN_LINE.test(line.text) ||
      OWN_LINE.test(previous.text) ||
      CITATION.test(line.text) ||
      (samePage && gap > 0.45 * height) ||
      prevShort
    )
      out.push(line.text);
    else out[out.length - 1] += " " + line.text;
    previous = line;
  }
  return out.join("\n");
}

function splitGeometricOptions(lines, expectedLetters) {
  const markers = [];
  lines.forEach((line, index) => (line.words ?? []).forEach((word, wordIndex) => {
    if (word.pdfOptionFontMarker && word.ocrConfidence === undefined && expectedLetters.includes(word.text))
      markers.push({ word, line, index, wordIndex, letter: word.text });
  }));
  if (markers.length !== expectedLetters.length ||
    new Set(markers.map((m) => m.letter)).size !== expectedLetters.length ||
    [...expectedLetters].some((letter) => !markers.some((m) => m.letter === letter))) return null;
  const first = markers[0];
  const region = (line) => `${line.page}/${line.columnXMin}/${line.columnXMax}`;
  if (new Set(markers.map((m) => region(m.line))).size !== 1 ||
    lines.slice(first.index).some((line) => !line.words || line.ocr || region(line) !== region(first.line)))
    return null;
  const columns = [];
  for (const marker of [...markers].sort((a, b) => a.word.xMin - b.word.xMin || a.index - b.index)) {
    let column = columns.find((c) => Math.abs(c.x - marker.word.xMin) <= 1.5);
    if (!column) { column = { x: marker.word.xMin, markers: [] }; columns.push(column); }
    column.markers.push(marker);
  }
  columns.sort((a, b) => a.x - b.x);
  for (const column of columns) column.markers.sort((a, b) => a.index - b.index || a.wordIndex - b.wordIndex);
  if (columns.flatMap((c) => c.markers).map((m) => m.letter).join("") !== expectedLetters &&
    markers.map((m) => m.letter).join("") !== expectedLetters)
    return null;
  const byLetter = new Map(markers.map((marker) => [marker.letter, new Map()]));
  let invalid = false;
  for (let index = first.index; index < lines.length; index++) {
    const line = lines[index];
    line.words.forEach((word, wordIndex) => {
      if (index === first.index && wordIndex < first.wordIndex) return;
      const columnIndex = columns.findLastIndex((column) => word.xMin >= column.x - 1.5);
      if (columnIndex < 0 || (columns[columnIndex + 1] && word.xMax > columns[columnIndex + 1].x - 0.5)) {
        invalid = true; return;
      }
      const column = columns[columnIndex];
      const marker = column.markers.findLast((candidate) => candidate.index < index ||
        (candidate.index === index && candidate.wordIndex <= wordIndex));
      if (!marker) { invalid = true; return; }
      if (word === marker.word) return;
      const own = byLetter.get(marker.letter);
      if (!own.has(index)) own.set(index, []);
      own.get(index).push(word);
    });
  }
  if (invalid) return null;
  const prompt = lines.slice(0, first.index);
  const prefix = first.line.words.slice(0, first.wordIndex);
  const fromWords = (line, words) => ({ ...line, words, marker: null,
    text: fixSmallCapsLabels(lineText(words)), xMax: Math.max(...words.map((w) => w.xMax)),
    yMin: Math.min(...words.map((w) => w.yMin)), yMax: Math.max(...words.map((w) => w.yMax)) });
  if (prefix.length) prompt.push(fromWords(first.line, prefix));
  return { prompt, options: [...expectedLetters].map((letter) => ({ letter,
    lines: [...byLetter.get(letter)].map(([index, words]) => fromWords(lines[index], words)),
  })), letters: expectedLetters, reconstructed: true };
}

/** Separa enunciado e alternativas; exige o alfabeto explícito da edição. */
export function splitOptions(lines, expectedLetters = "ABCDE") {
  const markers = lines
    .map((line, index) => ({ letter: line.marker, index }))
    .filter((m) => m.letter);
  const letters = markers.map((m) => m.letter).join("");
  const fontMarkers = lines.flatMap((line) => (line.words ?? []).filter((word) => word.pdfOptionFontMarker));
  if (fontMarkers.length && (fontMarkers.length !== expectedLetters.length ||
    new Set(fontMarkers.map((word) => word.text)).size !== expectedLetters.length))
    return { prompt: lines, options: null, letters: fontMarkers.map((word) => word.text).join("") };
  if (letters !== expectedLetters)
    return splitGeometricOptions(lines, expectedLetters) ?? { prompt: lines, options: null, letters };
  const options = markers.map((m, i) => {
    const end = i + 1 < markers.length ? markers[i + 1].index : lines.length;
    const own = lines
      .slice(m.index, end)
      .map((line, j) =>
        j === 0 ? { ...line, text: line.text.replace(/^[A-E]\)?\s*/, "") } : line,
      );
    return { letter: m.letter, lines: own };
  });
  return { prompt: lines.slice(0, markers[0].index), options, letters };
}
