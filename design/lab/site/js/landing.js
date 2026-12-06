// Página inicial: "Isso já caiu?" + radar do acervo + a questão oficial aberta ao lado.
import { EDITIONS, TOTALS, escapeHtml, isPartialQuery, questionLabel, search } from "./archive.js";
import { SCOPES, countHtml, triesHtml } from "./search-copy.js";
import { CATALOG, itemMeta } from "./catalog.js";
import { Radar } from "./radar.js";
import { QuestionView } from "./question.js";
import { openSwitcher } from "./switcher.js";
import { icon } from "./icons.js";

const FIRST_QUERY = "recursão";

export function mountLanding(root) {
  root.innerHTML = template();
  const input = root.querySelector("#ask");
  const count = root.querySelector(".lp-count");
  const tries = root.querySelector(".lp-tries");
  const scopeButton = root.querySelector(".lp-scope");
  const state = { query: FIRST_QUERY, scope: "all", results: [], index: 0 };

  const radar = new Radar({ onPick: (q) => openQuestion(q) });
  radar.el.addEventListener("pointerover", (event) => {
    const cell = event.target.closest(".cell.on");
    if (cell) view.prefetch([radar.questionOf(cell)]);
  });
  root.querySelector(".lp-radar").append(radar.el);
  const view = new QuestionView({ variant: "landing", answers: new Map(), header: questionHeader });
  root.querySelector(".lp-question").append(view.el);

  function questionHeader(q) {
    const position = state.results.indexOf(q);
    const total = state.results.length;
    return `
      <div class="qv-meta"><strong>${questionLabel(q)}</strong><span>${escapeHtml(q.topic)}</span></div>
      ${position >= 0 && total > 1 ? `
        <div class="lp-step" aria-label="Questões encontradas">
          <button type="button" class="icon-btn" data-step="-1" aria-label="Questão anterior" ${position === 0 ? "disabled" : ""}>${icon("chevronLeft")}</button>
          <span class="tabular">${position + 1} de ${total}</span>
          <button type="button" class="icon-btn" data-step="1" aria-label="Próxima questão" ${position === total - 1 ? "disabled" : ""}>${icon("chevronRight")}</button>
        </div>` : ""}`;
  }

  function run({ animate = true, keep = false, typing = false } = {}) {
    const typed = state.query.trim();
    const results = typed ? search(typed, state.scope) : [];
    // Enquanto a palavra começa ("ár" de "árvore"), não há "Nada sobre": fica o último
    // resultado ou, se não havia nenhum, o estado inicial.
    const partial = typing && !results.length && isPartialQuery(typed);
    if (partial && state.results.length) return;
    const query = partial ? "" : typed;
    state.results = results;
    const current = view.question;
    if (!keep || !state.results.includes(current)) state.index = 0;
    else state.index = state.results.indexOf(current);
    renderCount(query);
    renderTries();
    radar.el.dataset.scope = state.scope;
    radar.paint(query ? state.results : null, state.results[state.index] ?? current, { animate });
    const next = state.results[state.index];
    if (next && next !== current) view.show(next, { direction: 1, instant: !animate });
    else view.refreshHeader();
    prefetchAround();
  }

  function renderCount(query) {
    count.innerHTML = countHtml(query, state.results, state.scope);
  }

  function renderTries() {
    tries.innerHTML = triesHtml(state.query.trim(), state.scope);
  }

  function openQuestion(q) {
    const from = state.results.indexOf(view.question);
    const to = state.results.indexOf(q);
    if (to >= 0) state.index = to;
    radar.paint(state.query.trim() ? state.results : null, q, { animate: false });
    view.show(q, { direction: to >= 0 && from >= 0 ? Math.sign(to - from) || 1 : 1 });
    prefetchAround();
    if (matchMedia("(max-width: 900px)").matches) root.querySelector(".lp-question").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }

  function prefetchAround() {
    view.prefetch([1, -1, 2].map((offset) => state.results[state.index + offset]));
  }

  function step(delta) {
    const next = state.results[state.index + delta];
    if (!next) return;
    openQuestion(next);
  }

  input.addEventListener("input", () => { state.query = input.value; run({ typing: true }); });
  tries.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-try]");
    if (!chip) return;
    input.value = state.query = chip.dataset.try;
    run();
  });
  root.addEventListener("click", (event) => {
    const stepButton = event.target.closest("[data-step]");
    if (stepButton) step(Number(stepButton.dataset.step));
  });
  scopeButton.addEventListener("click", () => openSwitcher(scopeButton, {
    current: state.scope,
    includeAll: true,
    onPick: (id) => {
      state.scope = id;
      scopeButton.querySelector("span").textContent = SCOPES[id];
      run({ keep: true });
    },
  }));
  root.querySelector(".lp-top-search").addEventListener("click", () => { input.focus(); input.select(); });

  const onKey = (event) => {
    if (!document.body.contains(root) || document.querySelector("dialog[open]")) return;
    const typing = event.target.closest("input, textarea");
    if (event.key === "/" && !typing) { event.preventDefault(); input.focus(); input.select(); return; }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); input.focus(); input.select(); return; }
    if (typing) {
      if (event.key === "ArrowDown" || (event.key === "Enter" && state.results.length)) { event.preventDefault(); root.querySelector(".lp-question .opt")?.focus(); }
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "ArrowRight") { event.preventDefault(); step(1); return; }
    if (event.key === "ArrowLeft") { event.preventDefault(); step(-1); return; }
    if (event.key === "Enter" && !event.target.closest("button:not(.opt)")) { view.check(); return; }
    const letter = event.key.toUpperCase();
    if (/^[A-E]$/.test(letter)) event.shiftKey ? view.strike(letter) : view.choose(letter);
  };
  document.addEventListener("keydown", onKey);

  input.value = FIRST_QUERY;
  run({ animate: false });
  return () => document.removeEventListener("keydown", onKey);
}

function template() {
  const t = TOTALS;
  return `
  <div class="lp">
    ${siteHeader()}

    <main>
      <section class="lp-hero" aria-labelledby="lp-title">
        <div class="lp-ask">
          <h1 id="lp-title">Isso já caiu?</h1>
          <p class="lp-lead">Busque um assunto em ${t.questions} questões oficiais do ENADE e do POSCOMP e resolva com o gabarito da banca.</p>
          <div class="lp-search">
            ${icon("search")}
            <label class="sr-only" for="ask">Assunto</label>
            <input id="ask" type="search" autocomplete="off" spellcheck="false" placeholder="recursão, árvore, TCP…" aria-describedby="lp-count">
            <button type="button" class="lp-scope" aria-haspopup="dialog" aria-expanded="false"><span>Todo o acervo</span>${icon("chevronDown")}</button>
          </div>
          <p class="lp-count" id="lp-count" aria-live="polite"></p>
          <div class="lp-tries" aria-label="Assuntos para testar"></div>
          <div class="lp-radar">
            <div class="lp-radar-head"><p class="label">O acervo, prova por prova</p><p class="lp-radar-note">cada traço é uma questão</p></div>
          </div>
        </div>
        <div class="lp-question" aria-label="Questão aberta"></div>
      </section>

      <section class="lp-shelf" aria-labelledby="shelf-title">
        <div class="lp-shelf-head">
          <h2 id="shelf-title">Provas no acervo</h2>
          <p>${t.questions} questões objetivas de ${t.editions} provas: ${t.byTrack["enade-computacao"].questions} do ENADE (${t.byTrack["enade-computacao"].first}–${t.byTrack["enade-computacao"].last}) e ${t.byTrack.poscomp.questions} do POSCOMP (${t.byTrack.poscomp.first}–${t.byTrack.poscomp.last}). Cada uma com a página da prova, o gabarito da banca e uma explicação.</p>
        </div>
        <div class="lp-catalog">${CATALOG.map(catalogGroup).join("")}</div>
      </section>

      ${closingSection()}
    </main>

    ${siteFooter()}
  </div>`;
}

/** Barra do topo da página pública, comum às variações. */
export function siteHeader() {
  return `
    <header class="lp-top">
      <a class="brand" href="#/" aria-label="Caderno, início"><span class="brand-mark" aria-hidden="true"></span>Caderno</a>
      <nav class="lp-nav" aria-label="Principal">
        <a href="#/prova/poscomp/2024/1">Provas</a>
        <a href="#/inicio">Banco de questões</a>
        <a href="#/">Gabarito ENADE 2026</a>
      </nav>
      <div class="lp-top-actions">
        <button type="button" class="icon-btn lp-top-search" aria-label="Buscar no acervo">${icon("search")}</button>
        <a class="btn btn-quiet" href="#/inicio">Entrar</a>
        <a class="btn btn-ink" href="#/inicio">Criar conta</a>
      </div>
    </header>`;
}

export function closingSection() {
  return `
      <section class="lp-close">
        <h2>Seu caderno lembra o que você errou.</h2>
        <p>Com uma conta grátis, cada resposta fica guardada: você retoma a prova de onde parou e revê os erros no dia certo.</p>
        <div class="lp-close-actions"><a class="btn btn-ink" href="#/inicio">Criar conta grátis</a><a class="btn btn-quiet" href="#/inicio">Ver o app por dentro</a></div>
      </section>`;
}

export function siteFooter() {
  return `
    <footer class="lp-foot">
      <span>Caderno, estudo livre com provas oficiais</span>
      <span>Projeto independente, sem vínculo com o Inep ou a SBC. Questões e gabaritos do Inep e da SBC; explicações geradas por IA e conferidas por agente, sem revisão humana.</span>
    </footer>`;
}

function catalogGroup(group) {
  return `
    <div class="lp-cat-group">
      <p class="lp-cat-family"><b>${group.family}</b><span>${group.note}</span></p>
      <ul class="lp-cat-items">
        ${group.items.map((item) => {
          const available = Boolean(item.track);
          const editions = available ? EDITIONS.filter((e) => e.track === item.track) : [];
          return `
            <li class="lp-cat-item ${available ? "" : "is-off"}">
              <span class="lp-cat-name">${escapeHtml(item.name)}${item.detail ? `<small>${escapeHtml(item.detail)}</small>` : ""}</span>
              <span class="lp-cat-meta">${itemMeta({ ...item, available })}</span>
              ${available ? `<span class="lp-cat-years">${editions.map((e) => `<a href="#/prova${e.path}/${e.questions[0].n}">${e.year}${/Licenciatura/.test(e.label) ? " Lic." : /Bacharelado/.test(e.label) ? " Bach." : ""}</a>`).join("")}</span>` : ""}
            </li>`;
        }).join("")}
      </ul>
    </div>`;
}
