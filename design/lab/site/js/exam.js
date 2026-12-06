// Prova completa em modo treino: cabeçalho enxuto, cronômetro, folha de respostas
// em gaveta, atalhos de teclado e troca de questão por gesto no celular.
import { EDITIONS, editionByPath, editionShort } from "./archive.js";

// Questões vizinhas cujos recortes já ficam carregados, para a troca nunca esperar a rede.
const PREFETCH = [1, -1, 2];
import { QuestionView } from "./question.js";
import { openPanel } from "./overlay.js";
import { DEMO } from "./demo.js";
import { icon } from "./icons.js";

export function mountExam(view, { editionPath, number, answers }) {
  const edition = editionByPath(editionPath) ?? EDITIONS.at(-1);
  let index = Math.max(0, edition.questions.findIndex((q) => q.n === number));
  let elapsed = edition.path === DEMO.edition ? DEMO.elapsedSeconds : 0;
  let paused = false;

  view.innerHTML = `
    <div class="exam">
      <header class="exam-bar">
        <a class="icon-btn" href="#/inicio" aria-label="Sair da prova">${icon("back")}</a>
        <div class="exam-id">
          <strong class="exam-name">${editionShort(edition.label)}</strong>
          <span class="exam-pos" aria-live="polite"></span>
        </div>
        <div class="exam-progress" aria-hidden="true">${edition.questions.map(() => "<span></span>").join("")}</div>
        <button type="button" class="exam-clock mono" aria-pressed="false" aria-label="Tempo de prova. Pausar">${icon("clock")}<span></span></button>
        <button type="button" class="btn exam-sheet" aria-haspopup="dialog" aria-label="Folha de respostas (F)">${icon("sheet")}<span class="exam-sheet-label">Folha de respostas</span><kbd>F</kbd></button>
      </header>
      <div class="exam-body"></div>
      <footer class="exam-nav">
        <button type="button" class="btn btn-quiet" data-go="-1">${icon("chevronLeft")}<span>Anterior</span></button>
        <p class="exam-keys"><span><kbd>A</kbd>–<kbd>E</kbd> marca</span><span><kbd>Shift</kbd> + letra risca</span><span><kbd>Enter</kbd> confere</span><span><kbd>←</kbd><kbd>→</kbd> navega</span></p>
        <button type="button" class="btn btn-quiet exam-sheet-mobile" aria-haspopup="dialog">${icon("sheet")}<span class="mono exam-sheet-count"></span></button>
        <button type="button" class="btn btn-quiet" data-go="1"><span>Próxima</span>${icon("chevronRight")}</button>
      </footer>
    </div>`;

  const root = view.querySelector(".exam");
  const position = root.querySelector(".exam-pos");
  const clock = root.querySelector(".exam-clock");
  const cells = [...root.querySelectorAll(".exam-progress span")];
  const qv = new QuestionView({ variant: "exam", answers, onChange: () => paintProgress() });
  root.querySelector(".exam-body").append(qv.el);

  function current() { return edition.questions[index]; }

  function go(next, direction) {
    if (next < 0 || next >= edition.questions.length || next === index) {
      if (next !== index) qv.release();
      return;
    }
    index = next;
    const q = current();
    if (root.getBoundingClientRect().top < 0) scrollTo({ top: 0 });
    qv.show(q, { direction });
    prefetchAround();
    paintHeader();
    history.replaceState(null, "", `#/prova${edition.path}/${q.n}`);
  }

  function prefetchAround() {
    qv.prefetch(PREFETCH.map((offset) => edition.questions[index + offset]));
  }

  function paintHeader() {
    const q = current();
    position.innerHTML = `<span>Questão ${q.n}</span><span class="exam-of">${index + 1} de ${edition.questions.length}</span>`;
    root.querySelector(".exam-sheet-count").textContent = `${index + 1}/${edition.questions.length}`;
    root.querySelector('[data-go="-1"]').disabled = index === 0;
    root.querySelector('[data-go="1"]').disabled = index === edition.questions.length - 1;
    paintProgress();
  }

  function paintProgress() {
    edition.questions.forEach((q, i) => {
      cells[i].className = `${stateOf(q, answers)} ${i === index ? "is-current" : ""}`;
    });
  }

  function tick() {
    if (!paused) elapsed++;
    const h = String(Math.floor(elapsed / 3600)).padStart(2, "0");
    const m = String(Math.floor((elapsed % 3600) / 60)).padStart(2, "0");
    const s = String(elapsed % 60).padStart(2, "0");
    clock.querySelector("span").textContent = `${h}:${m}:${s}`;
  }

  function openSheet(anchor) {
    openPanel({
      label: "Folha de respostas",
      className: "answer-sheet",
      anchor,
      build(body, close) {
        const states = edition.questions.map((q) => stateOf(q, answers));
        const count = (name) => states.filter((s) => s === name).length;
        const firstBlank = states.indexOf("c-blank");
        body.innerHTML = `
          <div class="as-head">
            <p class="as-title">Folha de respostas do ${editionShort(edition.label)}</p>
            <p class="as-summary"><span><i class="as-dot c-ok"></i>${count("c-ok")} certas</span><span><i class="as-dot c-no"></i>${count("c-no")} erradas</span><span><i class="as-dot c-marked"></i>${count("c-marked")} marcadas</span><span><i class="as-dot c-blank"></i>${count("c-blank")} em branco</span></p>
          </div>
          <div class="as-grid" role="list">
            ${edition.questions.map((q, i) => `<button type="button" role="listitem" class="as-bubble ${states[i]} ${i === index ? "is-current" : ""}" data-index="${i}" aria-label="Questão ${q.n}: ${label(states[i])}">${q.n}</button>`).join("")}
          </div>
          <div class="as-foot">${firstBlank >= 0 ? `<button type="button" class="btn btn-ink" data-index="${firstBlank}">Ir para a primeira em branco (${edition.questions[firstBlank].n})</button>` : ""}</div>`;
        body.addEventListener("click", (event) => {
          const target = event.target.closest("[data-index]");
          if (!target) return;
          const next = Number(target.dataset.index);
          close();
          go(next, Math.sign(next - index) || 1);
        });
        body.querySelector(".as-bubble.is-current")?.focus();
      },
    });
  }

  root.addEventListener("click", (event) => {
    const step = event.target.closest("[data-go]");
    if (step) go(index + Number(step.dataset.go), Number(step.dataset.go));
  });
  root.querySelector(".exam-sheet").addEventListener("click", (event) => openSheet(event.currentTarget));
  root.querySelector(".exam-sheet-mobile").addEventListener("click", (event) => openSheet(event.currentTarget));
  clock.addEventListener("click", () => {
    paused = !paused;
    clock.setAttribute("aria-pressed", String(paused));
    clock.setAttribute("aria-label", paused ? "Tempo pausado. Continuar" : "Tempo de prova. Pausar");
  });

  const onKey = (event) => {
    if (document.querySelector("dialog[open]") || event.target.closest("input, textarea") || event.metaKey || event.ctrlKey || event.altKey) return;
    const q = current();
    const s = answers.get(q.id);
    if (event.key === "ArrowRight") { event.preventDefault(); go(index + 1, 1); return; }
    if (event.key === "ArrowLeft") { event.preventDefault(); go(index - 1, -1); return; }
    if (event.key.toLowerCase() === "f" && !event.shiftKey) { event.preventDefault(); openSheet(root.querySelector(".exam-sheet")); return; }
    if (event.key === "Enter" && !event.target.closest("a, button:not(.opt)")) {
      event.preventDefault();
      if (s?.checked) go(index + 1, 1);
      else qv.check();
      return;
    }
    const letter = event.key.toUpperCase();
    if (/^[A-E]$/.test(letter)) event.shiftKey ? qv.strike(letter) : qv.choose(letter);
  };
  document.addEventListener("keydown", onKey);

  // Gesto no celular: a questão segue o dedo; distância ou velocidade decidem a troca.
  let gesture = null;
  let swallowClickUntil = 0;
  const stage = qv.el;
  stage.addEventListener("click", (event) => {
    if (performance.now() < swallowClickUntil) { event.stopPropagation(); event.preventDefault(); }
  }, true);
  stage.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch" || event.target.closest(".qv-source, dialog")) return;
    gesture = { x: event.clientX, y: event.clientY, t: performance.now(), active: false, dx: 0 };
  });
  stage.addEventListener("pointermove", (event) => {
    if (!gesture) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (!gesture.active) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { gesture = null; return; }
      if (Math.abs(dx) < 10) return;
      gesture.active = true;
    }
    const atEdge = (dx > 0 && index === 0) || (dx < 0 && index === edition.questions.length - 1);
    gesture.dx = atEdge ? dx * 0.3 : dx;
    qv.drag(gesture.dx);
  });
  const endGesture = () => {
    if (!gesture?.active) { gesture = null; return; }
    const velocity = gesture.dx / Math.max(1, performance.now() - gesture.t);
    const dx = gesture.dx;
    gesture = null;
    swallowClickUntil = performance.now() + 400;
    if (dx < -70 || velocity < -0.45) go(index + 1, 1);
    else if (dx > 70 || velocity > 0.45) go(index - 1, -1);
    else qv.release();
  };
  stage.addEventListener("pointerup", endGesture);
  stage.addEventListener("pointercancel", () => {
    if (gesture?.active) qv.release();
    gesture = null;
  });

  qv.show(current(), { instant: true });
  prefetchAround();
  paintHeader();
  tick();
  const timer = setInterval(tick, 1000);
  return () => {
    clearInterval(timer);
    document.removeEventListener("keydown", onKey);
  };
}

function stateOf(q, answers) {
  const s = answers.get(q.id);
  if (!s?.choice) return "c-blank";
  if (!s.checked) return "c-marked";
  return s.choice === q.answer ? "c-ok" : "c-no";
}

function label(state) {
  return { "c-ok": "certa", "c-no": "errada", "c-marked": "marcada, sem conferir", "c-blank": "em branco" }[state];
}
