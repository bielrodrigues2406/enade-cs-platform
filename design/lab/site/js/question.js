// Questão oficial interativa: leitura legível, riscar, marcar, conferir e explicação.
// Usada na página inicial e na prova. A troca de questão sobrepõe a saída e a
// entrada (nunca há quadro vazio) e é interrompível.
import { Spring, PRESETS, prefersReducedMotion } from "./spring.js";
import { FAMILIES, editionShort, escapeHtml, questionLabel } from "./archive.js";
import { icon } from "./icons.js";

// Os recortes saem do PDF na mesma resolução (~175 ppp). Abaixo desta escala o
// corpo de texto fica menor que ~12 px e a leitura vira esforço.
const MIN_LEGIBLE_SCALE = 0.45;
// Acima desta escala o recorte fica maior que o impresso sem ganho de leitura.
const COMFORT_SCALE = 0.64;
// Laboratório: o texto extraído não diz se a questão tem figura. Esta busca por palavras
// aproxima isso; em produção o extrator deve marcar as questões com figura ou tabela.
const FIGURE_HINT = /\b(figuras?|gráficos?|tabelas?|diagramas?|imagens?|esquemas?|ilustra\w*)\b/i;
const mentionsFigure = (q) => FIGURE_HINT.test(q.text.join(" "));
const SLIDE = 28;
// A troca espera o recorte novo decodificar; só desiste se a rede travar de vez.
const DECODE_WAIT_MS = 4000;
// Cruzamento: a nova chega ao opaco no mesmo ponto em que a antiga some (soma constante).
const FADE_SPAN = 0.6;
const prefetched = new Map();

export class QuestionView {
  /**
   * @param {{ variant: "landing" | "exam", answers: Map<string, AnswerState>, onChange?: (q, state) => void, header?: (q) => string }} options
   */
  constructor({ variant, answers, onChange = () => {}, header }) {
    this.variant = variant;
    this.answers = answers;
    this.onChange = onChange;
    this.header = header;
    this.readingMode = new Map();
    this.el = document.createElement("article");
    this.el.className = `qv qv-${variant}`;
    this.stage = document.createElement("div");
    this.stage.className = "qv-stage";
    this.el.append(this.stage);
    this.zoom = this.createZoom();
    this.el.append(this.zoom);
    this.token = 0;
    this.flight = null;
    this.el.addEventListener("click", (event) => this.handleClick(event));
    new ResizeObserver(() => this.fitReading(this.page)).observe(this.el);
  }

  get question() { return this.page?.question; }

  /** Atualiza só o cabeçalho (por exemplo, a posição "3 de 19" depois de nova busca). */
  refreshHeader() {
    const head = this.page?.querySelector(".qv-head");
    if (head && this.header) head.innerHTML = this.header(this.question);
  }

  state(q = this.question) {
    if (!this.answers.has(q.id)) this.answers.set(q.id, { choice: null, struck: new Set(), checked: false });
    return this.answers.get(q.id);
  }

  /** Mostra a questão. direction: 1 avança, -1 volta, 0 só troca o conteúdo. */
  async show(q, { direction = 1, instant = false } = {}) {
    if (this.page?.question === q && !this.flight) return;
    const token = ++this.token;
    const next = this.renderPage(q);
    const img = next.querySelector(".qv-crop img");
    if (img && !instant) await Promise.race([decoded(q.image.url, img), wait(DECODE_WAIT_MS)]);
    if (token !== this.token) return;
    this.stage.append(next);
    this.fitReading(next);
    const prev = this.page;
    this.page = next;
    if (!prev || instant || prefersReducedMotion()) {
      this.finishFlight();
      prev?.remove();
      return;
    }
    this.transition(prev, next, direction);
  }

  /** Saída e entrada sobrepostas na mesma célula da grade, conduzidas por uma mola. */
  transition(prev, next, direction) {
    const carried = this.flight?.spring.velocity ?? 0;
    let leaving = prev;
    let startOpacity = 0;
    if (this.flight) {
      // Interrompida: sai a mais visível das duas; a nova entra com a opacidade da descartada.
      this.flight.spring.jump(this.flight.spring.value);
      const older = this.flight.leaving;
      const keepOlder = readMotion(older).opacity > readMotion(prev).opacity;
      leaving = keepOlder ? older : prev;
      const dropped = keepOlder ? prev : older;
      startOpacity = readMotion(dropped).opacity;
      dropped.remove();
    }
    const leavingFrom = readMotion(leaving);
    leaving.classList.remove("is-entering");
    leaving.classList.add("is-leaving");
    leaving.inert = true;
    next.classList.add("is-entering");
    setMotion(next, direction * SLIDE, startOpacity);
    const apply = (t) => {
      const fade = Math.min(1, Math.max(0, t) / FADE_SPAN);
      setMotion(next, direction * SLIDE * (1 - t), startOpacity + (1 - startOpacity) * fade);
      setMotion(leaving, leavingFrom.x + (-direction * SLIDE - leavingFrom.x) * t, leavingFrom.opacity * (1 - fade));
    };
    const spring = new Spring(0, PRESETS.swift, apply);
    spring.velocity = Math.max(0, carried * 0.5);
    this.flight = { spring, leaving };
    spring.to(1).then(() => {
      if (this.flight?.spring !== spring) return;
      leaving.remove();
      this.finishFlight();
    });
  }

  /** Arrasto horizontal (celular): a página segue o dedo. */
  drag(dx) {
    if (!this.page || this.flight) return;
    setMotion(this.page, dx, 1);
  }

  /** Soltou sem trocar de questão: volta ao lugar com mola. */
  release() {
    const page = this.page;
    if (!page || this.flight) return;
    const from = readMotion(page);
    const spring = new Spring(1, PRESETS.swift, (t) => setMotion(page, from.x * t, 1 - (1 - from.opacity) * t));
    spring.to(0).then(() => { if (!this.flight) page.style.transform = page.style.opacity = ""; });
  }

  /** Deixa os recortes destas questões prontos (decodificados) para a próxima troca. */
  prefetch(questions) {
    for (const q of questions) if (q?.image) decoded(q.image.url);
  }

  finishFlight() {
    this.flight = null;
    for (const page of this.stage.children) {
      page.classList.remove("is-entering", "is-leaving");
      page.style.transform = page.style.opacity = "";
    }
  }

  renderPage(q) {
    const page = document.createElement("div");
    page.className = "qv-page";
    page.question = q;
    page.innerHTML = `
      ${this.header ? `<header class="qv-head">${this.header(q)}</header>` : ""}
      <div class="qv-body">
        <div class="qv-reading"></div>
        <div class="qv-answer">
          <div class="qv-options" role="radiogroup" aria-label="Alternativas da questão ${q.n}"></div>
          <div class="qv-actions">
            <button type="button" class="btn btn-ink qv-check" data-action="check" disabled>Conferir <kbd>Enter</kbd></button>
            <p class="qv-hint"></p>
          </div>
          <div class="qv-feedback" aria-live="polite"></div>
        </div>
        <section class="qv-result" aria-label="Explicação" hidden></section>
      </div>`;
    this.renderAnswer(page, { reveal: false });
    return page;
  }

  /** Recorte quando cabe legível; senão, o texto da prova com o recorte a um toque. */
  fitReading(page) {
    if (!page) return;
    const q = page.question;
    const reading = page.querySelector(".qv-reading");
    const width = reading.clientWidth;
    if (!width) return;
    // Largura útil da imagem: a coluna, mais a sangria no celular, menos o respiro do papel.
    const narrow = this.el.clientWidth <= 560;
    const bleed = narrow ? parseFloat(getComputedStyle(this.el).getPropertyValue("--qv-bleed")) || 0 : 0;
    const inner = width + 2 * bleed - (narrow ? 22 : 46);
    const legible = inner / q.image.w >= MIN_LEGIBLE_SCALE;
    const mode = this.readingMode.get(q.id) ?? (legible ? "crop" : "text");
    const shown = Math.round(Math.min(inner, q.image.w * COMFORT_SCALE));
    if (reading.dataset.mode === mode && reading.dataset.width === String(shown)) return;
    reading.dataset.mode = mode;
    reading.dataset.width = String(shown);
    const { credit } = FAMILIES[q.track];
    const source = `página ${q.image.page} da prova oficial (${credit})`;
    if (mode === "crop") {
      reading.innerHTML = `
        <figure class="qv-crop" style="--shown: ${shown}px">
          <img src="${q.image.url}" width="${q.image.w}" height="${q.image.h}" alt="Questão ${q.n} da prova ${editionShort(q.edition)}, como impressa. O texto também está em “Ler em texto”.">
        </figure>
        <p class="qv-source"><span>Recorte da ${source}</span>
          <button type="button" class="qv-link" data-action="text">Ler em texto</button>
          <button type="button" class="qv-link" data-action="zoom">Ampliar</button></p>`;
    } else {
      reading.innerHTML = `
        ${mentionsFigure(q) ? `<button type="button" class="qv-figure" data-action="zoom">${icon("figure")}<span><strong>Esta questão tem figura ou tabela.</strong> Abra o recorte original para vê-la.</span></button>` : ""}
        <div class="qv-text">
          ${q.text.map((line) => (isCode(line) ? `<pre class="qv-code">${escapeHtml(line)}</pre>` : `<p>${escapeHtml(line)}</p>`)).join("")}
        </div>
        <p class="qv-source"><span>${narrow ? `Texto da prova (${credit}, p.&nbsp;${q.image.page})` : `Texto da ${source}${legible ? "" : ", para caber nesta tela"}`}</span>
          <button type="button" class="qv-link" data-action="zoom">Ver o recorte original</button>
          ${legible ? `<button type="button" class="qv-link" data-action="crop">Ver o recorte aqui</button>` : ""}</p>`;
    }
  }

  renderAnswer(page = this.page, { reveal = true } = {}) {
    const q = page.question;
    const s = this.state(q);
    const options = page.querySelector(".qv-options");
    options.innerHTML = q.options.map(([letter, text]) => {
      const struck = s.struck.has(letter);
      const verdict = s.checked ? (letter === q.answer ? "is-right" : letter === s.choice ? "is-wrong" : "") : "";
      return `
        <div class="opt-row ${struck ? "is-struck" : ""} ${verdict}" data-letter="${letter}">
          <button type="button" class="opt" role="radio" aria-checked="${s.choice === letter}" ${s.checked || struck ? "aria-disabled=\"true\"" : ""} data-action="choose" data-letter="${letter}">
            <span class="opt-letter">${letter}</span>
            <span class="opt-text">${escapeHtml(text)}</span>
            ${verdict === "is-right" ? `<span class="opt-tag">gabarito</span>` : verdict === "is-wrong" ? `<span class="opt-tag">sua resposta</span>` : ""}
          </button>
          <button type="button" class="opt-strike" data-action="strike" data-letter="${letter}" aria-pressed="${struck}" ${s.checked ? "disabled" : ""}
            aria-label="${struck ? "Desfazer o risco da" : "Riscar a"} alternativa ${letter}" title="${struck ? "Desfazer risco" : "Riscar"} (Shift+${letter})">${icon("strike")}</button>
        </div>`;
    }).join("");
    const check = page.querySelector(".qv-check");
    check.disabled = !s.choice || s.checked;
    check.hidden = s.checked;
    page.querySelector(".qv-hint").innerHTML = s.checked ? "" : s.choice
      ? `Enter confere. Shift + letra risca uma alternativa.`
      : `Marque com <kbd>A</kbd>–<kbd>${q.options.at(-1)[0]}</kbd> ou toque. Risque o que já descartou.`;
    this.renderResult(page, reveal);
  }

  renderResult(page, reveal) {
    const q = page.question;
    const s = this.state(q);
    const feedback = page.querySelector(".qv-feedback");
    const result = page.querySelector(".qv-result");
    result.hidden = !s.checked;
    if (!s.checked) {
      feedback.innerHTML = result.innerHTML = "";
      return;
    }
    const right = s.choice === q.answer;
    const { of } = FAMILIES[q.track];
    const key = /Gabarito$/.test(q.key) ? "gabarito oficial" : "gabarito";
    // O veredito fica junto das alternativas; a explicação ganha largura de leitura.
    feedback.innerHTML = `<p class="qv-verdict ${right ? "is-right" : "is-wrong"}" tabindex="-1">${icon(right ? "check" : "cross")}${right ? `Certo. A resposta é ${q.answer}.` : `Não foi dessa vez. A resposta é ${q.answer}.`}</p>`;
    result.innerHTML = `
      <h3 class="qv-why-title">Explicação</h3>
      <div class="qv-why">${q.explanation.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}</div>
      <p class="qv-credit">Resposta pelo ${key} ${of}. ${escapeHtml(q.explanationCredit.replace(/ \([^)]*\)/g, ""))}.</p>`;
    if (!reveal || prefersReducedMotion()) return;
    // Entram só com opacidade e deslocamento: nada acima se move.
    for (const [element, rise] of [[feedback, 6], [result, 14]]) {
      const spring = new Spring(0, PRESETS.sheet, (t) => {
        element.style.opacity = String(Math.min(1, t * 1.25).toFixed(3));
        element.style.transform = `translateY(${((1 - t) * rise).toFixed(2)}px)`;
      });
      spring.to(1).then(() => { element.style.opacity = element.style.transform = ""; });
    }
  }

  choose(letter) {
    const q = this.question;
    const s = this.state(q);
    // Riscada fica fora de jogo até desfazer o risco (o mesmo vale para toque e teclado).
    if (s.checked || s.struck.has(letter) || !q.options.some(([l]) => l === letter)) return;
    s.choice = letter;
    this.renderAnswer(this.page, { reveal: false });
    this.page.querySelector(`.opt[data-letter="${letter}"]`)?.focus({ preventScroll: true });
    this.onChange(q, s);
  }

  strike(letter) {
    const q = this.question;
    const s = this.state(q);
    if (s.checked || !q.options.some(([l]) => l === letter)) return;
    if (s.struck.has(letter)) s.struck.delete(letter);
    else {
      s.struck.add(letter);
      if (s.choice === letter) s.choice = null;
    }
    this.renderAnswer(this.page, { reveal: false });
    this.onChange(q, s);
  }

  check() {
    const q = this.question;
    const s = this.state(q);
    if (!s.choice || s.checked) return;
    s.checked = true;
    this.renderAnswer(this.page, { reveal: true });
    pop(this.page.querySelector(".opt-row.is-right"));
    revealIntoView(this.page.querySelector(".qv-verdict"));
    this.onChange(q, s);
  }

  handleClick(event) {
    const target = event.target.closest("[data-action]");
    if (!target || !this.page?.contains(target) && !this.zoom.contains(target)) return;
    const { action, letter } = target.dataset;
    if (action === "choose") this.choose(letter);
    else if (action === "strike") this.strike(letter);
    else if (action === "check") this.check();
    else if (action === "zoom") this.openZoom();
    else if (action === "text" || action === "crop") {
      this.readingMode.set(this.question.id, action);
      this.fitReading(this.page);
    }
    else if (action === "close-zoom") this.zoom.close();
  }

  createZoom() {
    const dialog = document.createElement("dialog");
    dialog.className = "qv-zoom";
    dialog.innerHTML = `
      <div class="qv-zoom-bar"><span class="qv-zoom-title"></span><button type="button" class="icon-btn" data-action="close-zoom" aria-label="Fechar">${icon("close")}</button></div>
      <div class="qv-zoom-scroll"><img alt=""></div>`;
    dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
    return dialog;
  }

  /** Recorte em tamanho de leitura; o leitor arrasta e faz pinça. */
  openZoom() {
    const q = this.question;
    const img = this.zoom.querySelector("img");
    img.src = q.image.url;
    img.alt = `Questão ${q.n} da prova ${editionShort(q.edition)}, recorte original`;
    img.style.width = `${Math.round(q.image.w * 0.62)}px`;
    this.zoom.querySelector(".qv-zoom-title").textContent = `${questionLabel(q)}, recorte original`;
    this.zoom.showModal();
  }
}

/** Linha de código colada pela extração (chaves, ponto e vírgula, retorno). */
function isCode(line) {
  return /[{};]\s*$|^\s*(int|void|char|float|double|for|while|if|return|def|class|public|#include)\b|==|\+\+|->/.test(line) && !/\.\s*$/.test(line);
}

/** Promessa de decodificação por URL, compartilhada entre prefetch e troca. */
function decoded(url, img) {
  if (!prefetched.has(url)) {
    const image = img ?? new Image();
    if (!img) image.src = url;
    prefetched.set(url, image.decode().catch(() => {}));
  }
  return prefetched.get(url);
}

/** Leva o veredito à vista só se estiver fora dela; foco sem salto de rolagem. */
function revealIntoView(element) {
  if (!element) return;
  element.tabIndex = -1;
  element.focus({ preventScroll: true });
  const box = element.getBoundingClientRect();
  if (box.top < 0 || box.top > innerHeight - 120) {
    element.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }
}

function readMotion(page) {
  const match = /translateX\((-?[\d.]+)px\)/.exec(page.style.transform);
  return { x: match ? Number(match[1]) : 0, opacity: page.style.opacity === "" ? 1 : Number(page.style.opacity) };
}

function setMotion(page, x, opacity) {
  page.style.transform = `translateX(${x.toFixed(2)}px)`;
  page.style.opacity = String(Math.max(0, Math.min(1, opacity)).toFixed(3));
}

/** Pequeno assentamento tátil (escala com mola). */
export function pop(element) {
  if (!element || prefersReducedMotion()) return;
  const spring = new Spring(0.96, PRESETS.pop, (v) => { element.style.transform = `scale(${v})`; });
  spring.to(1).then(() => { element.style.transform = ""; });
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
