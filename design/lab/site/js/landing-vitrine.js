// Variação da página inicial: "Isso já caiu?" sobre uma vitrine de cadernos.
// A questão não abre na dobra; a busca acende as capas e cada capa abre a prova
// na primeira questão encontrada. `askFields` e `connectAsk` também servem à
// página de apresentação, que põe a mesma busca abaixo da dobra.
import { TOTALS, isPartialQuery, search } from "./archive.js";
import { ALL_ITEMS } from "./catalog.js";
import { SCOPES, countHtml, triesHtml } from "./search-copy.js";
import { closingSection, siteFooter, siteHeader } from "./landing.js";
import { openSwitcher } from "./switcher.js";
import { Vitrine } from "./vitrine.js";
import { icon } from "./icons.js";

/** @param {HTMLElement} root @param {{ covers: "official" | "made", query?: string }} options */
export function mountVitrineLanding(root, { covers, query = "" }) {
  root.innerHTML = template();
  const vitrine = new Vitrine({ covers });
  root.querySelector(".vl-vitrine").prepend(vitrine.el);
  return connectAsk(root, vitrine, { query });
}

/** Campo de busca, contagem e assuntos para testar. */
export function askFields() {
  return `
    <div class="lp-search">
      ${icon("search")}
      <label class="sr-only" for="ask">Assunto</label>
      <input id="ask" type="search" autocomplete="off" spellcheck="false" placeholder="recursão, árvore, TCP…" aria-describedby="lp-count">
      <button type="button" class="lp-scope" aria-haspopup="dialog" aria-expanded="false"><span>Todo o acervo</span>${icon("chevronDown")}</button>
    </div>
    <p class="lp-count" id="lp-count" aria-live="polite"></p>
    <div class="lp-tries" aria-label="Assuntos para testar"></div>`;
}

/** Cursos que ainda não têm questões no acervo, numa linha só. */
export function soonLine() {
  const soon = ALL_ITEMS.filter((item) => !item.available).map((item) => `${item.family} ${item.name}`);
  return `<p class="vl-soon"><span>Em preparação</span>${soon.join(", ")}.</p>`;
}

/**
 * Liga a busca à vitrine: digitar acende as capas, o escopo esconde prateleiras.
 * `scope` é o escopo inicial (na página de um curso, o próprio curso).
 * `pickScope(escopo, assunto)`, quando existe, decide o que fazer com o escopo
 * escolhido no seletor (a página do curso navega para outro curso, levando o
 * assunto digitado, em vez de esconder prateleiras).
 * `onLayout` avisa quando as prateleiras mudam de lugar (escopo trocado).
 * Devolve a função que desliga os atalhos de teclado.
 */
export function connectAsk(root, vitrine, { query = "", scope = "all", pickScope = null, onLayout = () => {} } = {}) {
  const input = root.querySelector("#ask");
  const count = root.querySelector(".lp-count");
  const tries = root.querySelector(".lp-tries");
  const scopeButton = root.querySelector(".lp-scope");
  const state = { query, scope, results: [] };
  scopeButton.querySelector("span").textContent = SCOPES[scope];

  function run({ typing = false } = {}) {
    const typed = state.query.trim();
    const results = typed ? search(typed, state.scope) : [];
    // Enquanto a palavra começa, fica o último resultado (ou a vitrine inteira).
    const partial = typing && !results.length && isPartialQuery(typed);
    if (partial && state.results.length) return;
    const shown = partial ? "" : typed;
    state.results = results;
    count.innerHTML = countHtml(shown, results, state.scope);
    tries.innerHTML = triesHtml(typed, state.scope);
    vitrine.paint(shown ? results : null, shown);
  }

  input.addEventListener("input", () => { state.query = input.value; run({ typing: true }); });
  tries.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-try]");
    if (!chip) return;
    input.value = state.query = chip.dataset.try;
    run();
  });
  function pick(id) {
    if (pickScope) { pickScope(id, state.query); return; }
    state.scope = id;
    scopeButton.querySelector("span").textContent = SCOPES[id];
    vitrine.scope(id);
    run();
    onLayout();
  }
  scopeButton.addEventListener("click", () => openSwitcher(scopeButton, { current: state.scope, includeAll: true, onPick: pick }));
  // "Caiu em 4 questões do ENADE Computação": a contagem também troca o escopo.
  count.addEventListener("click", (event) => {
    const other = event.target.closest("[data-scope]");
    if (other) pick(other.dataset.scope);
  });
  root.querySelector(".lp-top-search").addEventListener("click", () => { input.focus(); input.select(); });

  const onKey = (event) => {
    if (!document.body.contains(root) || document.querySelector("dialog[open]")) return;
    const typing = event.target.closest("input, textarea");
    const shortcut = (event.key === "/" && !typing) || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k");
    if (shortcut) { event.preventDefault(); input.focus(); input.select(); return; }
    // Seta para baixo leva da busca à primeira capa acesa.
    if (typing && event.key === "ArrowDown") {
      event.preventDefault();
      root.querySelector(".vt-book.is-hit, .vt-book")?.focus();
    }
  };
  document.addEventListener("keydown", onKey);

  input.value = query;
  run();
  return () => document.removeEventListener("keydown", onKey);
}

function template() {
  return `
  <div class="lp vl">
    ${siteHeader()}
    <main>
      <section class="vl-hero" aria-labelledby="lp-title">
        <div class="vl-title">
          <h1 id="lp-title">Isso já caiu?</h1>
          <p class="lp-lead">Busque um assunto nas ${TOTALS.questions} questões oficiais do ENADE e do POSCOMP. As provas onde ele caiu se acendem.</p>
        </div>
        <div class="vl-ask">${askFields()}</div>
      </section>

      <section class="vl-vitrine" aria-label="Provas do acervo">${soonLine()}</section>

      ${closingSection()}
    </main>
    ${siteFooter()}
  </div>`;
}
