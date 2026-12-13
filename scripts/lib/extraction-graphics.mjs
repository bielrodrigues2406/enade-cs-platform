// Detecção de elementos gráficos, fios horizontais e cálculo das caixas de
// recorte de cada questão a partir dos PGMs renderizados (CQ2-SCR1).
import { contentWords, groupLines } from "./extraction-layout.mjs";

export const overlaps = (box, region) => {
  const cx = (box.x0 + box.x1) / 2;
  const cy = (box.y0 + box.y1) / 2;
  return (
    cx >= region.x0 && cx < region.x1 && cy >= region.y0 && cy <= region.y1
  );
};

/** Lê um PGM binário (P5) gerado por `pdftoppm -gray`. */
export function parsePgm(buffer) {
  const header = buffer.subarray(0, 64).toString("latin1");
  const match = /^P5\s+(\d+)\s+(\d+)\s+(\d+)\s/.exec(header);
  if (!match) throw new Error("PGM inválido.");
  const [whole, width, height, max] = match;
  if (Number(max) !== 255) throw new Error("PGM com profundidade inesperada.");
  return {
    width: Number(width),
    height: Number(height),
    pixels: buffer.subarray(whole.length),
  };
}

/**
 * Componentes gráficos (desenhos, tabelas com borda, imagens) em uma página
 * renderizada em tons de cinza: tinta escura fora das caixas de palavras.
 * Linhas finas isoladas (separadores, sublinhados) são ignoradas.
 */
export function detectGraphics(
  { width, height, pixels, scale },
  wordBoxes,
  { top, bottom, pad = 0.6, dark = 200, minSize = 12 },
) {
  const mask = new Uint8Array(width * height);
  const y0 = Math.floor(top * scale);
  const y1 = Math.min(height, Math.ceil(bottom * scale));
  for (let y = y0; y < y1; y++)
    for (let x = 0; x < width; x++)
      if (pixels[y * width + x] < dark) mask[y * width + x] = 1;
  for (const w of wordBoxes) {
    const ax = Math.max(0, Math.floor((w.xMin - pad) * scale));
    const bx = Math.min(width, Math.ceil((w.xMax + pad) * scale));
    const ay = Math.max(0, Math.floor((w.yMin - pad) * scale));
    const by = Math.min(height, Math.ceil((w.yMax + pad) * scale));
    for (let y = ay; y < by; y++) mask.fill(0, y * width + ax, y * width + bx);
  }
  const seen = new Uint8Array(width * height);
  const found = [];
  const stack = [];
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || seen[start]) continue;
    let minX = width,
      minY = height,
      maxX = 0,
      maxY = 0;
    stack.push(start);
    seen[start] = 1;
    while (stack.length) {
      const i = stack.pop();
      const x = i % width,
        y = (i - x) / width;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      for (const n of [i - 1, i + 1, i - width, i + width]) {
        if (n < 0 || n >= mask.length || seen[n] || !mask[n]) continue;
        if ((n === i - 1 || n === i + 1) && Math.floor(n / width) !== y)
          continue;
        seen[n] = 1;
        stack.push(n);
      }
    }
    const box = {
      x0: minX / scale,
      y0: minY / scale,
      x1: (maxX + 1) / scale,
      y1: (maxY + 1) / scale,
    };
    if (box.x1 - box.x0 >= minSize && box.y1 - box.y0 >= minSize)
      found.push(box);
  }
  const decoration = (box) => wordBoxes.some((w) => w.noise && box.y0 >= w.yMin - 4 && box.y1 <= w.yMax + 4);
  return found.filter((box) => !decoration(box));
}

/**
 * Fios horizontais longos e finos (o separador entre questões do POSCOMP, fios
 * de cabeçalho e rodapé) numa página renderizada em tons de cinza, em pontos
 * do PDF e com um pixel de folga para a borda suavizada.
 */
export function detectRules({ width, height, pixels, scale }, { dark = 200, minLength = 120, maxThickness = 2 } = {}) {
  const rules = [];
  for (let y = 0; y < height; y++) {
    let start = -1;
    for (let x = 0; x <= width; x++) {
      const ink = x < width && pixels[y * width + x] < dark;
      if (ink && start < 0) start = x;
      if (ink || start < 0) continue;
      if (x - start >= minLength * scale) {
        const rule = rules.find((r) => r.yEnd === y && start < r.xEnd && x > r.xStart);
        if (rule) Object.assign(rule, { yEnd: y + 1, xStart: Math.min(rule.xStart, start), xEnd: Math.max(rule.xEnd, x) });
        else rules.push({ yStart: y, yEnd: y + 1, xStart: start, xEnd: x });
      }
      start = -1;
    }
  }
  return rules
    .filter((r) => r.yEnd - r.yStart <= maxThickness * scale + 1)
    .map((r) => ({ x0: r.xStart / scale, y0: (r.yStart - 1) / scale, x1: r.xEnd / scale, y1: (r.yEnd + 1) / scale }));
}

const BLOCK_INTRO = /as quest[õo]es de \d+ a \d+|espec[íi]fic[ao]s? para os estudantes|^pare$|perfil do curso|n[úu]mero das quest[õo]es|quest[õo]es objetivas e discursivas distribu[íi]das/i;
function spanningBands(page, split, column) {
  const bands = [];
  for (const line of groupLines(contentWords(page))) {
    const text = line.words.map((w) => w.text).join(" ");
    const crosses = line.words.some((w) => w.xMin < split - 1 && w.xMax > split + 1);
    const intro = BLOCK_INTRO.test(text) && line.words.some((w) =>
      w.xMin >= column.x0 - 2 && w.xMax <= column.x1 + 2);
    if (!crosses && !intro) continue;
    const last = bands.at(-1);
    if (last && line.yMin - last.bottom < 20) {
      last.bottom = Math.max(last.bottom, line.yMax + 4);
      last.intro ||= BLOCK_INTRO.test(text);
    } else bands.push({ top: line.yMin - 4, bottom: line.yMax + 4, intro: BLOCK_INTRO.test(text) });
  }
  return bands;
}

/** Quanto a caixa preta do número da questão sobe acima do texto (SBC 2011–2014), em pontos. */
const NUMBER_BOX_RISE = 3;

/**
 * Caixas de recorte de uma questão (CNT-C1, ADR-010), em pontos do PDF.
 * Junta regiões vizinhas da mesma coluna e aperta cada uma à extensão das
 * palavras e figuras que ela contém, sem margens, códigos de barras, a coluna
 * ao lado ou instruções de bloco. Com `padStopsAtNeighbours`, a margem também
 * para antes de qualquer palavra que ficou fora do recorte (cadernos de pouco
 * espaço entre questões); fica restrito ao formato para não mudar recortes já
 * revisados de outras edições. Com `spanTextBlock`, a caixa vai pelo menos de
 * margem a margem do bloco de texto da página, para cadernos cujas fórmulas não
 * deixam texto extraível e por isso não entram na extensão das palavras.
 */
export function cropBoxes(question, pages, graphicsByPage = new Map(),
  { pad = 6, rulesByPage = new Map(), padStopsAtNeighbours = false, spanTextBlock = false } = {}) {
  const merged = [];
  for (const r of question.regions) {
    const last = merged.at(-1);
    if (last && last.page === r.page && last.x0 === r.x0 && last.x1 === r.x1 &&
      r.y0 - last.y1 < 24) {
      last.y1 = Math.max(last.y1, r.y1);
      continue;
    }
    merged.push({ page: r.page, x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1 });
  }
  return merged.flatMap((region) => {
    const page = pages[region.page - 1];
    const column = region.x1 - region.x0 < page.width * 0.75;
    const bands = column ? spanningBands(page, region.x0 > 0 ? region.x0 : region.x1, region) : [];
    const bandOf = (box) => bands.find((b) => (box.y0 + box.y1) / 2 >= b.top && (box.y0 + box.y1) / 2 <= b.bottom);
    const all = contentWords(page).map((w) => ({ x0: w.xMin, y0: w.yMin, x1: w.xMax, y1: w.yMax, text: w.text }));
    const inColumn = all.filter((w) => overlaps(w, region));
    const scratch = inColumn.filter((w) => /^rascunho$/i.test(w.text));
    const opensLine = (w) => w.x0 < region.x0 + (region.x1 - region.x0) * 0.4;
    let start = region.y0;
    let end = Math.min(region.y1, ...inColumn.filter((w) => opensLine(w) && (/^rascunho$/i.test(w.text) ||
      (/^área$/i.test(w.text) && inColumn.some((o) => /^livre$/i.test(o.text) &&
        Math.abs(o.y0 - w.y0) < 2)))).map((w) => w.y0 - 1));
    for (const band of bands.filter((b) => b.intro)) {
      if (band.bottom < start || band.top > end) continue;
      const after = inColumn.some((w) => w.y0 > band.bottom && (w.y0 + w.y1) / 2 <= end &&
        !bandOf(w) && !/^rascunho$/i.test(w.text));
      if (after) start = Math.max(start, band.bottom);
      else end = Math.min(end, band.top);
    }
    const vertical = (box) => (box.y0 + box.y1) / 2 >= start && (box.y0 + box.y1) / 2 <= end;
    const belongs = (box, figure) => {
      if (!vertical(box)) return false;
      if (figure && (box.y0 < start - 8 || box.y1 > end + 8)) return false;
      if (!column) return overlaps(box, { ...region, y0: start, y1: end });
      const band = bandOf(box);
      if (band) return !band.intro;
      return box.x0 >= region.x0 - 2 && box.x1 <= region.x1 + 2;
    };
    const words = all.filter((w) => belongs(w, false) && !scratch.includes(w));
    const parts = [...words, ...(graphicsByPage.get(region.page) ?? []).filter((g) => belongs(g, true) &&
      !scratch.some((w) => overlaps(w, g)))];
    if (!parts.length) return [];
    const top = Math.min(...parts.map((b) => b.y0)), bottom = Math.max(...parts.map((b) => b.y1));
    const limits = [
      ...page.words.filter((w) => w.noise).map((w) => ({ x0: w.xMin, y0: w.yMin, x1: w.xMax, y1: w.yMax })),
      ...(rulesByPage.get(region.page) ?? []),
    ].filter((b) => b.x1 > region.x0 && b.x0 < region.x1);
    const left = Math.min(...parts.map((b) => b.x0), ...(spanTextBlock ? all.map((w) => w.x0) : []));
    const right = Math.max(...parts.map((b) => b.x1), ...(spanTextBlock ? all.map((w) => w.x1) : []));
    const outside = padStopsAtNeighbours ?
      all.filter((w) => !words.includes(w) && w.x1 > region.x0 && w.x0 < region.x1) : [];
    const box = {
      page: region.page,
      x0: Math.max(0, left - pad),
      y0: Math.max(0, top - pad, ...[...limits, ...outside].filter((b) => b.y1 <= top + 1)
        .map((b) => Math.min(top, b.y1))),
      x1: Math.min(page.width, right + pad),
      y1: Math.min(page.height, bottom + pad,
        ...limits.filter((b) => b.y0 >= bottom - 1).map((b) => Math.max(bottom, b.y0)),
        ...outside.filter((w) => w.y0 >= bottom - 1).map((w) => Math.max(bottom, w.y0 - NUMBER_BOX_RISE))),
    };
    if (!words.length && box.y1 - box.y0 < 80) return [];
    return [box];
  });
}
