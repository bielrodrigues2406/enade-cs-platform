// Textos da busca "Isso já caiu?", comuns às páginas iniciais: contagem, escopos e sugestões.
import { TOTALS, escapeHtml, plural, search } from "./archive.js";

export const SCOPES = { all: "Todo o acervo", "enade-computacao": "ENADE Computação", poscomp: "POSCOMP Computação" };
export const SUGGESTIONS = ["recursão", "árvore", "grafo", "complexidade", "pilha", "autômato", "TCP", "SQL", "compilador"];

/** Linha de contagem: total do acervo, "nada sobre" ou quantas questões em quantas provas. */
export function countHtml(query, results, scope) {
  const scopeTotal = scope === "all" ? TOTALS.editions : TOTALS.byTrack[scope].editions;
  if (!query) {
    const questions = scope === "all" ? TOTALS.questions : TOTALS.byTrack[scope].questions;
    return `<b>${questions}</b> questões oficiais em ${plural(scopeTotal, "prova", "provas")}. Digite um assunto.`;
  }
  if (!results.length) {
    const nothing = `Nada sobre <strong>“${escapeHtml(query)}”</strong> ${scope === "all" ? "no acervo" : `no ${SCOPES[scope]}`}.`;
    const elsewhere = scope === "all" ? "" : elsewhereHtml(query);
    return elsewhere ? `${nothing} ${elsewhere}` : `${nothing} Tente outra palavra.`;
  }
  const editions = new Set(results.map((q) => q.edition_path)).size;
  const byTrack = scope === "all"
    ? `<span class="lp-split"> (${results.filter((q) => q.track === "enade-computacao").length}&nbsp;do&nbsp;ENADE, ${results.filter((q) => q.track === "poscomp").length}&nbsp;do&nbsp;POSCOMP)</span>`
    : "";
  return `<b>${results.length}</b> ${results.length === 1 ? "questão" : "questões"} sobre <strong>“${escapeHtml(query)}”</strong>${byTrack} em ${editions}&nbsp;de&nbsp;${plural(scopeTotal, "prova", "provas")}`;
}

/** Cursos fora do escopo onde mostrar, no máximo, quando o assunto não caiu no escopo. */
const ELSEWHERE_LIMIT = 3;

/**
 * Onde o assunto caiu, quando não caiu no curso escolhido: os cursos com mais
 * questões, cada um um botão que troca o escopo da busca (`data-scope`).
 */
function elsewhereHtml(query) {
  const byTrack = new Map();
  for (const q of search(query, "all")) byTrack.set(q.track, (byTrack.get(q.track) ?? 0) + 1);
  if (!byTrack.size) return "";
  const ranked = [...byTrack].sort((a, b) => b[1] - a[1]);
  const shown = ranked.slice(0, ELSEWHERE_LIMIT).map(([track, n]) =>
    `<button type="button" class="lp-elsewhere" data-scope="${track}">${plural(n, "questão", "questões")} do ${SCOPES[track]}</button>`);
  const rest = ranked.length - shown.length;
  if (rest > 0) shown.push(`<button type="button" class="lp-elsewhere" data-scope="all">mais ${plural(rest, "curso", "cursos")}</button>`);
  return `Caiu em ${shown.length > 1 ? `${shown.slice(0, -1).join(", ")} e ${shown.at(-1)}` : shown[0]}.`;
}

/** Sugestões de assunto, cada uma com quantas questões acha no escopo. */
export function triesHtml(query, scope) {
  return SUGGESTIONS.map((word) => {
    const n = search(word, scope).length;
    return `<button type="button" class="chip" data-try="${word}" aria-pressed="${word === query}">${word}<span>${n}</span></button>`;
  }).join("");
}
