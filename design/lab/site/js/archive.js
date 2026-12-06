// Acervo real (520 questões objetivas): edições, busca e trechos destacados.
const raw = window.CADERNO;

// Só para o laboratório: as imagens passam pelo servidor local (mesma origem).
for (const q of raw.search) if (q.image) q.image.url = q.image.url.replace(/^https?:\/\/[^/]+/, "");

export const FAMILIES = {
  "enade-computacao": { family: "ENADE", course: "Computação", credit: "Inep", of: "do Inep" },
  poscomp: { family: "POSCOMP", course: "Computação", credit: "SBC", of: "da SBC" },
};

export const QUESTIONS = raw.search;
export const TRACKS = raw.tracks;

/** Normaliza mantendo o comprimento do texto, para destacar o trecho original. */
export const fold = (text) => Array.from(text, (ch) => ch.normalize("NFD")[0].toLowerCase()).join("");
export const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const yearOf = (q) => Number(q.edition.match(/\d{4}/)[0]);
export const familyOf = (q) => FAMILIES[q.track].family;
export const degreeOf = (edition) => (/Licenciatura/.test(edition) ? "Licenciatura" : /Bacharelado/.test(edition) ? "Bacharelado" : "");
/** "ENADE 2014 Bach." ou "POSCOMP 2024". */
export const editionShort = (edition) => edition.replace("ENADE Computação ", "ENADE ").replace(" · Bacharelado", " Bach.").replace(" · Licenciatura", " Lic.");
/** "POSCOMP 2024, questão 24". */
export const questionLabel = (q) => `${editionShort(q.edition)}, questão ${q.n}`;
/** Primeira frase do enunciado, para prévias. */
export const firstSentence = (q, max = 150) => {
  const text = q.text[0] || q.prompt;
  const end = text.search(/[.?:](\s|$)/);
  const sentence = end > 40 && end < max ? text.slice(0, end + 1) : text;
  return sentence.length > max ? sentence.slice(0, max).replace(/\s+\S*$/, "") + "…" : sentence;
};

for (const q of QUESTIONS) {
  q.id = q.path;
  q.haystack = fold(q.prompt + " " + q.topic + " " + q.options.map((o) => o[1]).join(" "));
  q.foldedPrompt = fold(q.prompt);
}

/** Edições em ordem cronológica, com as questões na ordem do caderno. */
export const EDITIONS = (() => {
  const map = new Map();
  for (const q of QUESTIONS) {
    if (!map.has(q.edition_path)) map.set(q.edition_path, { path: q.edition_path, label: q.edition, track: q.track, year: yearOf(q), questions: [] });
    map.get(q.edition_path).questions.push(q);
  }
  const list = [...map.values()].sort((a, b) => (a.track === b.track ? 0 : a.track === "poscomp" ? 1 : -1) || a.year - b.year || a.label.localeCompare(b.label));
  for (const e of list) e.questions.sort((a, b) => a.n - b.n);
  return list;
})();

export const editionByPath = (path) => EDITIONS.find((e) => e.path === path);
export const questionById = (id) => QUESTIONS.find((q) => q.id === id);

export const TOTALS = {
  questions: QUESTIONS.length,
  editions: EDITIONS.length,
  byTrack: Object.fromEntries(Object.keys(FAMILIES).map((t) => [t, {
    questions: QUESTIONS.filter((q) => q.track === t).length,
    editions: EDITIONS.filter((e) => e.track === t).length,
    first: Math.min(...EDITIONS.filter((e) => e.track === t).map((e) => e.year)),
    last: Math.max(...EDITIONS.filter((e) => e.track === t).map((e) => e.year)),
  }])),
};

/** Radical simples: "recursão" acha "recursivo" (e não "recursos"); o prefixo cobre o plural. */
function stem(word) {
  if (word.length <= 2) return escapeRe(word) + "(?![a-z0-9])";
  if (word.length >= 6 && /(ao|oes)$/.test(word)) return escapeRe(word.replace(/(ao|oes)$/, "")) + "(?:ao|oes|iv)";
  if (word.length >= 5 && word.endsWith("s")) return escapeRe(word.slice(0, -1));
  return escapeRe(word);
}

/** Última palavra com até 2 letras: uma sigla (IP, SO) ou uma palavra ainda sendo digitada. */
export function isPartialQuery(query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return words.length > 0 && words.at(-1).length <= 2;
}

// Letras soltas e palavras de ligação não dizem o assunto: buscar "a" ou "de" acenderia
// o acervo inteiro enquanto a pessoa ainda digita "árvore" ou "deadlock".
const STOPWORDS = new Set(["ao", "as", "os", "da", "de", "do", "das", "dos", "em", "na", "no", "nas", "nos", "um", "uma", "que", "se", "por", "para", "com"]);

export function patterns(query) {
  return fold(query).split(/\s+/).filter((word) => word.length > 1 && !STOPWORDS.has(word)).map((w) => new RegExp("(^|[^a-z0-9])(" + stem(w) + ")", "g"));
}

/** Questões que citam todas as palavras, das que mais falam do assunto para as menos. */
export function search(query, scope = "all") {
  const res = patterns(query);
  if (!res.length) return [];
  const pool = QUESTIONS.filter((q) => scope === "all" || q.track === scope);
  const scored = [];
  for (const q of pool) {
    let score = 0;
    let all = true;
    for (const re of res) {
      const hits = q.haystack.match(re)?.length ?? 0;
      if (!hits) { all = false; break; }
      re.lastIndex = 0;
      score += hits + (re.test(fold(q.topic)) ? 3 : 0);
      re.lastIndex = 0;
    }
    if (all) scored.push([q, score]);
  }
  return scored.sort((a, b) => b[1] - a[1] || yearOf(b[0]) - yearOf(a[0]) || a[0].n - b[0].n).map(([q]) => q);
}

/** Trecho do enunciado em volta da primeira ocorrência, com <mark>. */
export function snippet(q, query, length = 170) {
  const res = patterns(query);
  const text = q.prompt;
  let at = -1;
  for (const re of res) {
    re.lastIndex = 0;
    const m = re.exec(q.foldedPrompt);
    if (m && (at < 0 || m.index < at)) at = m.index + m[1].length;
  }
  if (at < 0) return escapeHtml(text.length > length ? text.slice(0, length) + "…" : text);
  const start = Math.max(0, at - 50);
  const end = Math.min(text.length, start + length);
  const piece = text.slice(start, end);
  const folded = q.foldedPrompt.slice(start, end);
  const ranges = [];
  for (const re of res) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(folded))) ranges.push([m.index + m[1].length, m.index + m[0].length]);
  }
  ranges.sort((a, b) => a[0] - b[0]);
  let html = "";
  let pos = 0;
  for (const [s, e] of ranges) {
    if (s < pos) continue;
    let stop = e;
    while (stop < piece.length && /[\p{L}\p{N}]/u.test(piece[stop])) stop++;
    html += escapeHtml(piece.slice(pos, s)) + "<mark>" + escapeHtml(piece.slice(s, stop)) + "</mark>";
    pos = stop;
  }
  html += escapeHtml(piece.slice(pos));
  return (start > 0 ? "…" : "") + html + (end < text.length ? "…" : "");
}

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
