// Camada de layout e leitura de PDF da extração conservadora (CQ2-SCR1):
// `pdftotext -bbox`, XML de fontes de marcadores, TSV do Tesseract, faixas de
// página, ligaduras, linhas, cabeçalhos de questão e detecção de colunas.

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (text) =>
  text.replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (match, code) => {
    if (code[0] !== "#") return ENTITIES[code.toLowerCase()] ?? match;
    const value =
      code[1].toLowerCase() === "x"
        ? parseInt(code.slice(2), 16)
        : parseInt(code.slice(1), 10);
    return String.fromCodePoint(value);
  });

const LIGATURE_CHARS = {
  "\uFB00": "ff",
  "\uFB01": "fi",
  "\uFB02": "fl",
  "\uFB03": "ffi",
  "\uFB04": "ffl",
  "\uFB05": "st",
  "\uFB06": "st",
};
const expandLigatures = (text) =>
  text.replace(/[\uFB00-\uFB06]/g, (c) => LIGATURE_CHARS[c]);

// Versalete extraído com caixa trocada: "tEXtO ii" é "TEXTO II".
export const fixSmallCapsLabels = (text) =>
  text.replace(
    /\bt[eE][xX]t[oO]\s+(i{1,3}|iv|v)\b/g,
    (_, n) => `TEXTO ${n.toUpperCase()}`,
  );

/** Lê a saída de `pdftotext -bbox`: páginas com dimensões e palavras. */
export function parseBboxHtml(html) {
  const pages = [];
  const pageRe = /<page width="([\d.]+)" height="([\d.]+)">([\s\S]*?)<\/page>/g;
  const wordRe =
    /<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([\s\S]*?)<\/word>/g;
  for (const [, width, height, body] of html.matchAll(pageRe)) {
    const words = [];
    for (const [, x0, y0, x1, y1, text] of body.matchAll(wordRe))
      words.push({
        text: expandLigatures(decode(text)),
        xMin: +x0,
        yMin: +y0,
        xMax: +x1,
        yMax: +y1,
      });
    pages.push({ width: +width, height: +height, words });
  }
  return pages;
}

/** Confere fontes exclusivas dos marcadores a partir do XML do próprio PDF.
 * A forma da caixa não distingue todos os glifos circulares antigos de um A
 * de prosa. Não confiar no nome da fonte: exigir só letras, o alfabeto completo,
 * ocorrências repetidas e tamanho compatível com o texto do documento. */
export function annotatePdfOptionFonts(pages, xml, expectedLetters = "ABCDE") {
  const attrs = (text) => Object.fromEntries(
    [...text.matchAll(/([A-Za-z]+)="([^"]*)"/g)].map((m) => [m[1], decode(m[2])]),
  );
  const fonts = new Map();
  for (const [, raw] of xml.matchAll(/<fontspec\s+([^>]+)\/>/g)) {
    const item = attrs(raw), size = Number(item.size);
    if (!item.id || !item.family || !Number.isFinite(size) || size <= 0) continue;
    const old = fonts.get(item.id);
    if (old && (old.family !== item.family || old.size !== size))
      throw new Error("Identificador de fonte PDF contraditório.");
    fonts.set(item.id, { id: item.id, family: item.family, size, texts: [] });
  }
  const xmlPages = [];
  const weightedSizes = new Map();
  for (const [, rawAttrs, body] of xml.matchAll(/<page\s+([^>]+)>([\s\S]*?)<\/page>/g)) {
    const item = attrs(rawAttrs), number = Number(item.number);
    const width = Number(item.width), height = Number(item.height);
    if (!Number.isInteger(number) || number < 1 || !pages[number - 1] ||
      !(width > 0 && height > 0)) throw new Error("Página XML incompatível com o PDF.");
    const texts = [];
    for (const [, raw, bodyText] of body.matchAll(/<text\s+([^>]+)>([\s\S]*?)<\/text>/g)) {
      const a = attrs(raw), font = fonts.get(a.font);
      const text = decode(bodyText.replace(/<[^>]+>/g, "")).trim();
      if (!text || !font) continue;
      font.texts.push(text);
      weightedSizes.set(font.size, (weightedSizes.get(font.size) ?? 0) + text.length);
      const [left, top, w, h] = [a.left, a.top, a.width, a.height].map(Number);
      if (![left, top, w, h].every(Number.isFinite) || left < 0 || top < 0 || w <= 0 || h <= 0)
        continue;
      texts.push({ text, font: a.font, xMin: left * pages[number - 1].width / width,
        yMin: top * pages[number - 1].height / height,
        xMax: (left + w) * pages[number - 1].width / width,
        yMax: (top + h) * pages[number - 1].height / height });
    }
    xmlPages.push({ number, texts });
  }
  if (xmlPages.length !== pages.length || new Set(xmlPages.map((p) => p.number)).size !== pages.length)
    throw new Error("A cobertura de páginas XML não corresponde ao PDF.");
  const weights = [...weightedSizes].sort((a, b) => a[0] - b[0]);
  const totalWeight = weights.reduce((sum, [, count]) => sum + count, 0);
  let accumulated = 0, bodySize = weights[0]?.[0] ?? 0;
  for (const [size, weight] of weights) {
    accumulated += weight;
    if (accumulated >= totalWeight / 2) { bodySize = size; break; }
  }
  const onlyLetters = [...fonts.values()].filter((font) => font.size >= bodySize * 0.8 && font.texts.length &&
    font.texts.every((text) => text.length === 1 && expectedLetters.includes(text)));
  const proven = onlyLetters.filter((font) =>
    [...expectedLetters].every((letter) => font.texts.filter((text) => text === letter).length >= 3));
  // O XML separa a mesma fonte embutida por tamanho; um tamanho usado em uma ou duas questões não se prova sozinho.
  const dedicated = onlyLetters.filter(({ family }) => proven.some((font) => font.family === family));
  const fontIds = new Set(dedicated.map((font) => font.id));
  if (!fontIds.size) return { pages: pages.map((page) => ({ ...page,
    words: page.words.map((word) => ({ ...word, pdfOptionFontChecked: true, pdfOptionFontMarker: false })),
  })), fonts: [], markers: 0, unmatched: 0 };
  const xmlByPage = new Map(xmlPages.map((p) => [p.number, p.texts.filter((t) => fontIds.has(t.font))]));
  let markers = 0, unmatched = 0;
  const annotated = pages.map((page, index) => {
    const candidates = xmlByPage.get(index + 1) ?? [], used = new Set();
    const words = page.words.map((word) => {
      const matches = candidates.map((candidate, i) => ({ candidate, i })).filter(({ candidate }) =>
        candidate.text === word.text && Math.abs(candidate.xMin - word.xMin) <= 1.5 &&
        Math.abs(candidate.yMin - word.yMin) <= 2 && candidate.xMax >= word.xMax - 1.5,
      );
      const verified = matches.length === 1;
      if (verified) { markers++; used.add(matches[0].i); }
      return { ...word, pdfOptionFontChecked: true, pdfOptionFontMarker: verified };
    });
    unmatched += candidates.length - used.size;
    return { ...page, words };
  });
  if (!markers) throw new Error("Fonte de alternativas identificada, mas nenhuma posição foi confirmada.");
  return { pages: annotated, fonts: dedicated.map(({ id, family, size, texts }) =>
    ({ id, family, size, occurrences: texts.length })), markers, unmatched };
}

// As letras das alternativas usam uma fonte de símbolos com caixa quase
// quadrada; um "A" de texto comum (como em "A partir") é bem mais estreito.
export const isOptionMarker = (word) =>
  /^[A-E]$/.test(word.text) &&
  (word.ocrConfidence !== undefined ? word.pdfOptionMarker === true :
    word.pdfOptionFontChecked ? word.pdfOptionFontMarker === true :
      word.xMax - word.xMin >= 0.7 * (word.yMax - word.yMin));

/** Preserva A–E da camada PDF quando OCR lê os marcadores circulares como O.
 * Não infere letras pela ordem: usa somente glifos A–E e coordenadas do PDF. */
export function restorePdfOptionMarkers(ocrPage, nativePage) {
  const markers = nativePage.words.filter(isOptionMarker);
  const words = ocrPage.words.filter((word) => !markers.some((marker) => {
    const x = (word.xMin + word.xMax) / 2, y = (word.yMin + word.yMax) / 2;
    return word.xMin >= marker.xMin - 1 && word.xMax <= marker.xMax + 1 &&
      x >= marker.xMin - 1 && x <= marker.xMax + 1 &&
      y >= marker.yMin - 1 && y <= marker.yMax + 1;
  }));
  for (const marker of markers)
    words.push({ ...marker, ocrConfidence: 0, pdfOptionMarker: true });
  return { ...ocrPage, words };
}

/** TSV do Tesseract, convertido de pixels para pontos PDF, sem corrigir texto. */
export function parseOcrTsv(tsv, width, height, dpi) {
  if (!(width > 0 && height > 0 && dpi >= 72 && dpi <= 600))
    throw new Error("Dimensões de OCR inválidas.");
  const scale = 72 / dpi;
  const words = [];
  for (const line of tsv.split(/\r?\n/).slice(1)) {
    const cells = line.split("\t");
    if (cells.length < 12 || cells[0] !== "5") continue;
    const [left, top, w, h, confidence] = cells.slice(6, 11).map(Number);
    const text = cells.slice(11).join("\t").trim();
    if (!text || ![left, top, w, h, confidence].every(Number.isFinite) ||
      left < 0 || top < 0 || w <= 0 || h <= 0 || confidence < 0 || confidence > 100)
      continue;
    words.push({ text, xMin: left * scale, yMin: top * scale,
      xMax: (left + w) * scale, yMax: (top + h) * scale,
      ocrConfidence: confidence });
  }
  return { width, height, words };
}

// Cabeçalho e rodapé variam entre edições; são localizados pelos elementos que
// sempre os compõem: código de barras "*R03201412*", título do curso no rodapé,
// marcas "enade" e texto com caracteres de controle (logotipos em fonte própria).
const BAND = 0.16;
const BARCODE = /^\*[A-Z]?\d+\*$/i;
const isHeaderNoise = (w) =>
  BARCODE.test(w.text) || /^enade\d{4}$/i.test(w.text) || /^VALIDINEP\d{4}/i.test(w.text);
const isFooterNoise = (w, words) =>
  BARCODE.test(w.text) ||
  /^VALIDINEP\d{4}/i.test(w.text) ||
  (w.text === "COMPUTAÇÃO" && words.some((o) => /^Área:$/i.test(o.text) && Math.abs(o.yMin - w.yMin) < 2)) ||
  (w.text === "CIÊNCIA" &&
    words.some(
      (o) => o.text === "COMPUTAÇÃO" && Math.abs(o.yMin - w.yMin) < 2,
    )) ||
  (w.text === "Engenharia" &&
    words.some(
      (o) => o.text === "Computação" && Math.abs(o.yMin - w.yMin) < 2,
    )) ||
  (w.text === "SISTEMAS" &&
    words.some(
      (o) => o.text === "INFORMAÇÃO" && Math.abs(o.yMin - w.yMin) < 2,
    )) ||
  (w.text === "ANÁLISE" &&
    words.some(
      (o) => o.text === "DESENVOLVIMENTO" && Math.abs(o.yMin - w.yMin) < 2,
    )) ||
  (w.text === "REDES" &&
    words.some(
      (o) => o.text === "COMPUTADORES" && Math.abs(o.yMin - w.yMin) < 2,
    )) ||
  (w.text === "GESTÃO" &&
    words.some(
      (o) => o.text === "INFORMAÇÃO" && Math.abs(o.yMin - w.yMin) < 2,
    ));

export function pageBands(page) {
  const H = page.height;
  const top = page.words.filter((w) => w.yMax <= H * BAND && isHeaderNoise(w));
  const bottom = page.words.filter(
    (w) => w.yMin >= H * (1 - BAND) &&
      (isFooterNoise(w, page.words) ||
        (w.text === "COMPUTAÇÃO" && w.yMin > H * 0.94)),
  );
  let footer = bottom.length ? Math.min(...bottom.map((w) => w.yMin)) : H;
  for (const w of page.words)
    if (
      /^\d{1,2}$/.test(w.text) &&
      bottom.some((b) => Math.abs(b.yMin - w.yMin) < H * 0.02)
    )
      footer = Math.min(footer, w.yMin);
  let header = top.length ? Math.max(...top.map((w) => w.yMax)) : 0;
  for (const line of groupLines(page.words.filter((w) => w.yMax <= H * BAND)))
    if (/^EXAME NACIONAL DE DESEMPENHO DOS ESTUDANTES$/i.test(lineText(line.words)))
      header = Math.max(header, line.yMax);
  return { top: header + 0.5, bottom: footer - 0.5 };
}

/** Palavras do conteúdo: dentro das faixas e sem as marcadas como ruído (`noise`). */
export function contentWords(page, bands = pageBands(page)) {
  return page.words.filter(
    (w) => w.yMin >= bands.top && w.yMax <= bands.bottom && !w.noise &&
      !(/^(?:PND|PMD)\d{4}/.test(w.text) && w.text.length > 30),
  );
}

// Ligaduras (fi, ti, fl...) são extraídas como palavras separadas: "afi rma".
const LIGATURE_END = /(fi|fl|ti|tt|ff|ft|ffi|ffl)$/;
export function mergeLigatures(words) {
  const out = [];
  const joins = [];
  for (const word of words) {
    const prev = out[out.length - 1];
    const height = word.yMax - word.yMin;
    if (
      prev &&
      LIGATURE_END.test(prev.text) &&
      /^[a-zà-ú]/.test(word.text) &&
      word.xMin - prev.xMax < 0.2 * height
    ) {
      joins.push(`${prev.text}|${word.text}`);
      out[out.length - 1] = {
        ...prev,
        text: prev.text + word.text,
        xMax: word.xMax,
      };
    } else out.push(word);
  }
  return { words: out, joins };
}

/** Agrupa palavras em linhas (mesma altura) e ordena da esquerda para a direita. */
export function groupLines(words) {
  const sorted = [...words].sort((a, b) => a.yMin - b.yMin || a.xMin - b.xMin);
  const lines = [];
  for (const word of sorted) {
    const mid = (word.yMin + word.yMax) / 2;
    const line = lines.find(
      (l) => Math.abs(l.mid - mid) < 0.45 * (word.yMax - word.yMin),
    );
    if (line) line.words.push(word);
    else lines.push({ mid, words: [word] });
  }
  return lines
    .map((line) => {
      const { words: ws, joins } = mergeLigatures(
        line.words.sort((a, b) => a.xMin - b.xMin),
      );
      return {
        words: ws,
        joins,
        yMin: Math.min(...ws.map((w) => w.yMin)),
        yMax: Math.max(...ws.map((w) => w.yMax)),
        xMin: ws[0].xMin,
        xMax: Math.max(...ws.map((w) => w.xMax)),
      };
    })
    .sort((a, b) => a.yMin - b.yMin);
}

/**
 * Texto da linha. Trocas de fonte no meio da frase (itálico, negrito) geram
 * palavras coladas sem espaço real entre elas: "Project" + ",".
 */
export function lineText(words) {
  let text = "";
  words.forEach((w, i) => {
    const prev = words[i - 1];
    const tight = prev && w.xMin - prev.xMax < 0.06 * (w.yMax - w.yMin);
    text += (i === 0 || tight ? "" : " ") + w.text;
  });
  return text;
}

/** Cabeçalho "QUESTÃO 12" ou "QUESTÃO DISCURSIVA 03" no início da linha. */
export function lineHeader(line) {
  const ws = line.words;
  let joined = "", i = 0;
  while (i < ws.length && joined.length < 7) joined += ws[i++].text;
  if (!/^quest[ãa]o$/i.test(joined)) return null;
  if (/^discursiva$/i.test(ws[i]?.text ?? "") && /^\d{1,3}$/.test(ws[i + 1]?.text ?? ""))
    return { kind: "D", number: Number(ws[i + 1].text), size: i + 2 };
  if (!/^\d{1,3}$/.test(ws[i]?.text ?? "")) return null;
  let number = ws[i++].text;
  while (number.length < 3 && /^\d$/.test(ws[i]?.text ?? "") &&
    ws[i].xMin - ws[i - 1].xMax < (ws[i].yMax - ws[i].yMin) * 0.4)
    number += ws[i++].text;
  const tail = ws.slice(i).map((w) => w.text).join("").replace(/^[–—-]/, "");
  const discursive = /^discursiva/i.test(tail);
  if (/^[–—-]$/.test(ws[i]?.text ?? "")) i++;
  if (discursive) {
    let label = "";
    while (i < ws.length && label.length < 10) label += ws[i++].text;
  }
  return { kind: "Q", number: Number(number), size: i, discursive };
}

/**
 * Página em duas colunas: há palavras dos dois lados e nenhuma linha de texto
 * atravessa o meio da página.
 */
export function splitColumns(page, words) {
  let middle = page.width / 2;
  const anchors = words.filter((word) => {
    if (!/^(?:QUEST[ÃA]O|Q)$/.test(word.text) || word.xMin < page.width * 0.43)
      return false;
    const line = { words: words.filter((w) => w.xMin >= word.xMin &&
      Math.abs((w.yMin + w.yMax - word.yMin - word.yMax) / 2) < (word.yMax - word.yMin) * 0.45)
      .sort((a, b) => a.xMin - b.xMin) };
    return !!lineHeader(line);
  });
  if (anchors.length) middle = Math.min(middle, ...anchors.map((w) => w.xMin - 1));
  const left = words.filter((w) => w.xMax <= middle);
  const right = words.filter((w) => w.xMin >= middle);
  const crossing = words.length - left.length - right.length;
  const rightHeader = groupLines(right).some((line) => lineHeader(line));
  let columns = left.length && right.length && (crossing === 0 || rightHeader);
  const initialColumns = !!columns;
  const initialMiddle = middle;
  if (words.some((word) => word.pdfOptionFontChecked)) {
    const headerTops = words.filter((w) => /^(?:QUEST[ÃA]O|Q)$/.test(w.text)).filter((w) =>
      lineHeader({ words: words.filter((o) => o.xMin >= w.xMin &&
        Math.abs((o.yMin + o.yMax - w.yMin - w.yMax) / 2) < (w.yMax - w.yMin) * 0.45)
        .sort((a, b) => a.xMin - b.xMin) }),
    ).map((w) => w.yMin);
    const floor = headerTops.length ? Math.min(...headerTops) - 1 : -Infinity;
    const body = words.filter((w) => w.yMin >= floor);
    const low = page.width * 0.43;
    const high = anchors.length ? Math.min(page.width * 0.57, ...anchors.map((w) => w.xMin)) : page.width * 0.57;
    const edges = [...new Set([low, high, ...body.flatMap((w) => [w.xMin, w.xMax])
      .filter((x) => x > low && x < high)])].sort((a, b) => a - b);
    const intervals = edges.slice(1).map((end, index) => {
      const start = edges[index], x = (start + end) / 2;
      return { start, end, crossing: body.filter((w) => w.xMin < x && w.xMax > x).length };
    });
    const least = Math.min(...intervals.map((i) => i.crossing));
    const gaps = [];
    for (const interval of intervals.filter((i) => i.crossing === least)) {
      const last = gaps.at(-1);
      if (last && Math.abs(last.end - interval.start) < 0.01) last.end = interval.end;
      else gaps.push({ ...interval });
    }
    gaps.sort((a, b) => (b.end - b.start) - (a.end - a.start) ||
      Math.abs((a.start + a.end) / 2 - middle) - Math.abs((b.start + b.end) / 2 - middle));
    const gap = gaps[0];
    const vertical = new Map();
    for (const w of words.filter((w) => w.pdfOptionFontMarker && w.xMin >= low && w.xMin <= high)) {
      const key = [...vertical.keys()].find((x) => Math.abs(x - w.xMin) <= 1.5) ?? w.xMin;
      if (!vertical.has(key)) vertical.set(key, new Set());
      vertical.get(key).add(w.text);
    }
    const rightMarkers = [...vertical.values()].some((letters) => letters.has("A") && letters.size >= 3);
    if (gap && (columns || (gap.crossing === 0 && gap.end - gap.start >= 6 && rightMarkers))) {
      middle = (gap.start + gap.end) / 2;
      columns = words.filter((w) => w.xMax <= middle).length >= 2 &&
        words.filter((w) => w.xMin >= middle).length >= 2;
    }
  }
  if (columns)
    return [
      { x0: 0, x1: middle, words: words.filter((w) => w.xMin < middle), adjusted: !initialColumns || Math.abs(middle - initialMiddle) > 0.1 },
      { x0: middle, x1: page.width, words: words.filter((w) => w.xMin >= middle), adjusted: !initialColumns || Math.abs(middle - initialMiddle) > 0.1 },
    ];
  return [{ x0: 0, x1: page.width, words }];
}
