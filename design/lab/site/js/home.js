// Home logada: retomar a prova exatamente onde parou, revisão do dia e domínio por área.
import { EDITIONS, QUESTIONS, editionByPath, editionShort, escapeHtml, plural, questionLabel } from "./archive.js";
import { itemById } from "./catalog.js";
import { DEMO } from "./demo.js";
import { icon } from "./icons.js";

export function mountHome(view, { context, answers, review }) {
  const item = itemById(context);
  const hasDemo = item.track === "poscomp";
  const edition = hasDemo ? editionByPath(DEMO.edition) : EDITIONS.filter((e) => e.track === item.track).at(-1);
  const next = hasDemo ? edition.questions.find((q) => q.n === DEMO.current) : edition.questions[0];
  const stats = editionStats(edition, answers);
  const href = `#/prova${edition.path}/${next.n}`;
  let order = "count";

  view.innerHTML = `
    <div class="home">
      <header class="home-head">
        <div>
          <p class="label">${escapeHtml(item.family)} ${escapeHtml(item.name)}</p>
          <h1>${hasDemo ? "Continue de onde parou." : "Comece pela prova mais recente."}</h1>
        </div>
        ${hasDemo ? `<span class="demo-flag" title="As questões são reais; o progresso desta conta é de exemplo.">progresso de exemplo</span>` : ""}
      </header>

      <section class="resume" aria-label="Retomar">
        <div class="resume-info">
          <p class="resume-edition">${editionShort(edition.label)}</p>
          <h2>Questão ${next.n} <span>de ${edition.questions.length}</span></h2>
          ${hasDemo
            ? `<p class="resume-stats tabular"><span><b>${stats.done}</b> ${stats.done === 1 ? "respondida" : "respondidas"}</span><span><b>${stats.right}</b> ${stats.right === 1 ? "certa" : "certas"}</span><span><b>${stats.wrong}</b> para rever</span></p>
               <p class="resume-meta">Última sessão ${DEMO.lastSession}.</p>`
            : `<p class="resume-meta">${plural(edition.questions.length, "questão objetiva", "questões objetivas")} com gabarito ${item.family === "POSCOMP" ? "da SBC" : "do Inep"}.</p>`}
          <div class="resume-track" aria-label="${stats.done} de ${edition.questions.length} respondidas">
            ${edition.questions.map((q) => `<span class="${cellState(q, answers)} ${q === next ? "is-next" : ""}"></span>`).join("")}
          </div>
          <div class="resume-actions">
            <a class="btn btn-ink" href="${href}">${hasDemo ? "Continuar" : "Começar"} ${icon("enter")}</a>
            <a class="btn btn-quiet" href="#/prova${edition.path}/${edition.questions[0].n}">Ver a prova do início</a>
          </div>
        </div>
        <a class="resume-peek" href="${href}" aria-label="Abrir a questão ${next.n}">
          <img src="${next.image.url}" alt="" width="${next.image.w}" height="${next.image.h}">
          <span class="resume-peek-tag">${escapeHtml(next.topic)}</span>
        </a>
      </section>

      <div class="home-grid">
        <section class="review" aria-labelledby="review-title">
          <header class="home-section-head"><h2 id="review-title">Revisão de hoje</h2><span class="count-pill">${hasDemo ? review.length : 0}</span></header>
          ${hasDemo && review.length ? `
            <ol class="review-list">
              ${review.map(({ q, reason, kind }) => `
                <li><a href="#/prova${q.edition_path}/${q.n}">
                  <span class="rv-kind rv-${kind}" aria-hidden="true">${icon(kind === "erro" ? "cross" : "review")}</span>
                  <span class="rv-text"><strong>${questionLabel(q)}</strong><small>${escapeHtml(q.topic)}, ${reason}</small></span>
                  ${icon("chevronRight")}
                </a></li>`).join("")}
            </ol>
            <a class="btn" href="#/prova${review[0].q.edition_path}/${review[0].q.n}">Revisar as ${review.length} em sequência</a>`
          : `<p class="home-empty">Nada para revisar ainda. Cada questão que você errar volta aqui no dia certo.</p>`}
        </section>

        <section class="mastery" aria-labelledby="mastery-title">
          <header class="home-section-head">
            <h2 id="mastery-title">Domínio por área</h2>
            <div class="seg" role="group" aria-label="Ordenar áreas">
              <button type="button" data-order="count" aria-pressed="true">O que mais cai</button>
              <button type="button" data-order="miss" aria-pressed="false">Onde mais erro</button>
            </div>
          </header>
          <p class="mastery-note">Cada traço é uma questão ${item.family === "POSCOMP" ? "do POSCOMP" : "do ENADE"} no acervo: <i class="lg lg-ok"></i>certa <i class="lg lg-no"></i>errada <i class="lg"></i>ainda não feita</p>
          <div class="mastery-rows"></div>
        </section>
      </div>
    </div>`;

  const rows = view.querySelector(".mastery-rows");
  const areas = areaStats(item.track, answers);
  const renderAreas = () => {
    const sorted = [...areas].sort(order === "count"
      ? (a, b) => b.questions.length - a.questions.length
      : (a, b) => b.missRate - a.missRate || b.questions.length - a.questions.length);
    rows.innerHTML = sorted.slice(0, 9).map((area) => `
      <a class="ms-row" href="#/prova${area.nextQuestion.edition_path}/${area.nextQuestion.n}" title="Treinar ${escapeHtml(area.name)}">
        <span class="ms-name">${escapeHtml(area.name)}</span>
        <span class="ms-cells">${area.questions.map((q) => `<span class="${cellState(q, answers)}"></span>`).join("")}</span>
        <span class="ms-score">${area.done ? `<b>${Math.round((area.right / area.done) * 100)}%</b> de ${area.done}` : `<b>—</b> ${area.questions.length} no acervo`}</span>
      </a>`).join("");
  };
  view.querySelector(".seg").addEventListener("click", (event) => {
    const button = event.target.closest("[data-order]");
    if (!button) return;
    order = button.dataset.order;
    view.querySelectorAll(".seg button").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    renderAreas();
  });
  renderAreas();

  const onKey = (event) => {
    if (event.key === "Enter" && event.target === document.body && !document.querySelector("dialog[open]")) location.hash = href;
  };
  document.addEventListener("keydown", onKey);
  return () => document.removeEventListener("keydown", onKey);
}

function cellState(q, answers) {
  const s = answers.get(q.id);
  if (!s?.checked) return s?.choice ? "c-marked" : "c-blank";
  return s.choice === q.answer ? "c-ok" : "c-no";
}

function editionStats(edition, answers) {
  let done = 0;
  let right = 0;
  for (const q of edition.questions) {
    const s = answers.get(q.id);
    if (!s?.checked) continue;
    done++;
    if (s.choice === q.answer) right++;
  }
  return { done, right, wrong: done - right };
}

function areaStats(track, answers) {
  const map = new Map();
  for (const q of QUESTIONS.filter((x) => x.track === track)) {
    if (!map.has(q.topic)) map.set(q.topic, { name: q.topic, questions: [] });
    map.get(q.topic).questions.push(q);
  }
  return [...map.values()].map((area) => {
    area.questions.sort((a, b) => a.edition.localeCompare(b.edition) || a.n - b.n);
    const states = area.questions.map((q) => cellState(q, answers));
    area.done = states.filter((s) => s === "c-ok" || s === "c-no").length;
    area.right = states.filter((s) => s === "c-ok").length;
    area.missRate = area.done >= 3 ? (area.done - area.right) / area.done : -1;
    area.nextQuestion = area.questions.find((q) => !answers.get(q.id)?.checked) ?? area.questions[0];
    return area;
  });
}
