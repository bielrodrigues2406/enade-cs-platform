// Radar do acervo: uma linha por prova, um traço por questão oficial.
// Os traços do assunto acendem em onda; passar o cursor mostra a questão.
import { EDITIONS, FAMILIES, TOTALS, degreeOf, firstSentence, escapeHtml, plural, questionLabel } from "./archive.js";

export class Radar {
  /** @param {{ onPick: (q) => void }} options */
  constructor({ onPick }) {
    this.onPick = onPick;
    this.el = document.createElement("div");
    this.el.className = "radar is-still";
    this.el.setAttribute("role", "group");
    this.el.setAttribute("aria-label", "Acervo: uma linha por prova, um traço por questão");
    this.el.style.setProperty("--cols", Math.max(...EDITIONS.map((e) => e.questions.length)));
    this.el.innerHTML = this.rowsHtml() + `<div class="radar-tip" role="tooltip" id="radar-tip" hidden></div>`;
    this.cells = [...this.el.querySelectorAll(".cell")];
    this.tip = this.el.querySelector(".radar-tip");
    this.lit = [];
    this.bind();
  }

  rowsHtml() {
    let html = "";
    let family = null;
    EDITIONS.forEach((edition, r) => {
      if (edition.track !== family) {
        family = edition.track;
        const { family: name, of } = FAMILIES[family];
        html += `<p class="radar-group"><b>${name}</b> ${plural(TOTALS.byTrack[family].editions, "prova", "provas")}, gabarito ${of}</p>`;
      }
      const degree = degreeOf(edition.label);
      html += `
        <div class="radar-row" data-track="${edition.track}">
          <span class="radar-year">${edition.year}${degree ? `<small><span class="long"> ${degree === "Licenciatura" ? "Lic." : "Bach."}</span><span class="short">${degree[0]}</span></small>` : ""}</span>
          <span class="radar-cells">${edition.questions.map((q, i) => `<button type="button" class="cell" tabindex="-1" data-r="${r}" data-i="${i}" style="--d:${r * 16 + i * 3}ms" aria-label="${questionLabel(q)}, ${q.topic}" aria-describedby="radar-tip"></button>`).join("")}</span>
          <span class="radar-count"></span>
        </div>`;
    });
    return html;
  }

  /** Acende as questões encontradas; sem busca, mostra o acervo inteiro em tom neutro. */
  paint(matches, current, { animate = true } = {}) {
    if (!animate) this.el.classList.add("is-still");
    const set = matches ? new Set(matches) : null;
    this.lit = [];
    this.el.classList.toggle("is-all", !set);
    for (const row of this.el.querySelectorAll(".radar-row")) {
      let count = 0;
      for (const cell of row.querySelectorAll(".cell")) {
        const q = this.questionOf(cell);
        const on = set ? set.has(q) : true;
        cell.classList.toggle("on", on);
        cell.classList.toggle("is-current", q === current);
        cell.tabIndex = -1;
        if (on) { count++; this.lit.push(cell); }
      }
      const countEl = row.querySelector(".radar-count");
      countEl.textContent = set ? (count ? String(count) : "·") : "";
      countEl.classList.toggle("has", Boolean(set && count));
    }
    const focusable = this.lit.find((c) => c.classList.contains("is-current")) ?? this.lit[0];
    if (focusable) focusable.tabIndex = 0;
    if (!animate) requestAnimationFrame(() => requestAnimationFrame(() => this.el.classList.remove("is-still")));
  }

  questionOf(cell) {
    return EDITIONS[Number(cell.dataset.r)].questions[Number(cell.dataset.i)];
  }

  bind() {
    this.el.addEventListener("click", (event) => {
      const cell = event.target.closest(".cell.on");
      if (cell) this.onPick(this.questionOf(cell));
    });
    this.el.addEventListener("pointerover", (event) => {
      const cell = event.target.closest(".cell.on");
      if (cell) this.showTip(cell);
    });
    this.el.addEventListener("pointerleave", () => this.hideTip());
    this.el.addEventListener("focusin", (event) => { if (event.target.matches(".cell")) this.showTip(event.target); });
    this.el.addEventListener("focusout", () => this.hideTip());
    // Setas andam pelos traços acesos; Enter abre.
    this.el.addEventListener("keydown", (event) => {
      const cell = event.target.closest(".cell");
      if (!cell) return;
      const index = this.lit.indexOf(cell);
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (step && index >= 0) {
        event.preventDefault();
        const next = this.lit[(index + step + this.lit.length) % this.lit.length];
        cell.tabIndex = -1;
        next.tabIndex = 0;
        next.focus();
      }
    });
  }

  showTip(cell) {
    const q = this.questionOf(cell);
    this.tip.innerHTML = `<strong>${questionLabel(q)}</strong><span class="radar-tip-topic">${escapeHtml(q.topic)}</span><span class="radar-tip-text">${escapeHtml(firstSentence(q, 120))}</span>`;
    this.tip.hidden = false;
    const box = this.el.getBoundingClientRect();
    const c = cell.getBoundingClientRect();
    const width = this.tip.offsetWidth;
    const left = Math.max(0, Math.min(c.left + c.width / 2 - box.left - width / 2, box.width - width));
    const above = c.top - box.top - this.tip.offsetHeight - 10;
    this.tip.style.left = `${left}px`;
    this.tip.style.top = `${above < -40 ? c.bottom - box.top + 10 : above}px`;
  }

  hideTip() {
    this.tip.hidden = true;
  }
}
