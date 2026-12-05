// Leque de cadernos na dobra que pousa na estante conforme a página rola.
// As capas do leque são cópias decorativas (aria-hidden); as capas com link
// ficam na estante. Enquanto a cópia voa, a vaga dela na estante aparece vazia;
// quando a cópia pousa, a capa de verdade toma o lugar. Com movimento reduzido,
// ou quando a estante já cabe na primeira tela, o leque fica parado.
import { coverSrc } from "./vitrine.js";

/** Ângulo de cada carta aberta no leque, da frente para trás. As demais ficam sob a da frente.
    Um leque de três usa os três primeiros; o chamador passa um número ímpar de cartas. */
const FAN_ANGLES = [0, -8, 8, -16, 16];
/** Parte do percurso usada para escalonar o pouso, na ordem de leitura da estante. */
const STAGGER = 0.3;
/** Abertura do leque com o ponteiro ou o foco em cima. */
const HOVER_SPREAD = 1.2;
/** Atraso entre cartas quando o leque abre. */
const DEAL_MS = 45;
/** Carta do leque em relação à área: largura máxima por largura e por altura. */
const CARD_PER_WIDTH = 1 / 2.5;
const CARD_PER_HEIGHT = 1 / 1.5;
/** Raio do arco do leque, em larguras de carta. */
const RADIUS_IN_CARDS = 2;

const RAD = Math.PI / 180;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (from, to, t) => from + (to - from) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export class CoverFlight {
  /**
   * @param {{
   *   page: HTMLElement,   // contêiner posicionado que serve de origem das coordenadas
   *   pile: HTMLElement,   // área do leque na dobra
   *   layer: HTMLElement,  // camada das cópias, cobrindo `page`
   *   shelf: HTMLElement,  // estante com as capas de verdade
   *   target: HTMLElement, // seção que, no topo da tela, encerra o pouso
   *   books: { el: HTMLElement, cover: HTMLElement, edition: { path: string } }[],
   *   fan: string[],       // caminhos das provas no leque, da frente para trás (1, 3 ou 5)
   * }} parts
   */
  constructor({ page, pile, layer, shelf, target, books, fan }) {
    Object.assign(this, { page, pile, layer, shelf, target });
    this.angles = FAN_ANGLES.slice(0, fan.length);
    this.reduced = matchMedia("(prefers-reduced-motion: reduce)");
    this.cards = books.map((book, order) => {
      const slot = fan.includes(book.edition.path) ? fan.indexOf(book.edition.path) : this.angles.length;
      return { book, order, slot, el: this.addCard(book, slot) };
    });
    this.spread = 0;
    this.ready = false;
    this.pending = 0;
    this.stale = true;
    this.schedule = () => { this.pending ||= requestAnimationFrame(() => this.frame()); };
    this.invalidate = () => { this.stale = true; this.schedule(); };
    this.observer = new ResizeObserver(this.invalidate);
  }

  addCard(book, slot) {
    const card = document.createElement("span");
    card.className = "in-card";
    const depth = Math.min(slot, this.angles.length);
    card.style.zIndex = String(this.angles.length + 1 - depth);
    card.style.setProperty("--d", `${depth * DEAL_MS}ms`);
    const img = document.createElement("img");
    img.src = coverSrc(book.edition);
    img.alt = "";
    img.decoding = "async";
    card.append(img);
    this.layer.append(card);
    return card;
  }

  /** Mostra o leque fechado e o abre no quadro seguinte. */
  start() {
    addEventListener("scroll", this.schedule, { passive: true });
    for (const row of this.shelf.querySelectorAll(".vt-row")) row.addEventListener("scroll", this.invalidate, { passive: true });
    this.reduced.addEventListener("change", this.invalidate);
    this.observer.observe(this.page);
    document.fonts?.ready.then(this.invalidate);
    const open = () => { this.ready = true; this.spread = 1; this.schedule(); };
    this.pile.addEventListener("pointerenter", () => this.fanOut(true));
    this.pile.addEventListener("pointerleave", () => this.fanOut(false));
    this.pile.addEventListener("focus", () => this.fanOut(true));
    this.pile.addEventListener("blur", () => this.fanOut(false));
    if (this.reduced.matches) { open(); return; }
    this.frame();
    requestAnimationFrame(() => requestAnimationFrame(open));
  }

  destroy() {
    removeEventListener("scroll", this.schedule);
    this.reduced.removeEventListener("change", this.invalidate);
    this.observer.disconnect();
    cancelAnimationFrame(this.pending);
  }

  fanOut(open) {
    if (!this.ready) return;
    this.spread = open && !this.reduced.matches ? HOVER_SPREAD : 1;
    this.schedule();
  }

  /** Lê posições: leque, vaga de cada capa na estante e o trecho de rolagem do pouso. */
  measure() {
    this.stale = false;
    const page = this.page.getBoundingClientRect();
    const pile = this.pile.getBoundingClientRect();
    const width = Math.min(pile.width * CARD_PER_WIDTH, pile.height * CARD_PER_HEIGHT);
    const radius = width * RADIUS_IN_CARDS;
    // O arco baixa as cartas das pontas; o centro sobe metade disso para o leque ficar centrado.
    const drop = radius * (1 - Math.cos(Math.max(...this.angles) * RAD));
    this.fan = { width, height: (width * 4) / 3, radius, x: pile.left - page.left + pile.width / 2, y: pile.top - page.top + pile.height / 2 - drop / 2 };
    for (const card of this.cards) {
      const slot = card.book.el.getBoundingClientRect();
      card.onShelf = slot.width > 0;
      card.to = { x: slot.left - page.left + slot.width / 2, y: slot.top - page.top + card.book.cover.offsetHeight / 2, scale: slot.width / width };
      card.el.style.width = `${width}px`;
      card.el.style.height = `${this.fan.height}px`;
    }
    const targetTop = this.target.getBoundingClientRect().top + scrollY;
    const shelfTop = this.shelf.getBoundingClientRect().top + scrollY;
    // O pouso termina onde o botão "Escolher uma prova" deixa a seção da busca
    // (o topo dela menos a margem de rolagem, que desconta o cabeçalho fixo).
    this.end = Math.max(1, targetTop - parseFloat(getComputedStyle(this.target).scrollMarginTop || "0") - 1);
    this.still = this.reduced.matches || shelfTop < innerHeight * 0.85;
  }

  frame() {
    this.pending = 0;
    if (this.stale) this.measure();
    const progress = this.still ? 0 : clamp01(scrollY / this.end);
    this.layer.classList.toggle("is-resting", this.ready && progress === 0);
    const last = this.cards.length - 1;
    for (const card of this.cards) {
      const fanned = card.slot < this.angles.length;
      const landing = easeInOut(clamp01((progress - (STAGGER * card.order) / last) / (1 - STAGGER)));
      const flying = !this.still && card.onShelf ? landing : 0;
      this.place(card, fanned ? this.angles[card.slot] * this.spread : 0, flying);
      // As cartas de baixo do leque aparecem só depois de sair dele.
      card.el.style.opacity = fanned ? "" : String(clamp01(flying * 4));
      card.el.classList.toggle("is-landed", flying >= 1 || (!card.onShelf && progress > 0));
      card.book.el.classList.toggle("is-aloft", !this.still && flying < 1);
    }
  }

  /** Posiciona a carta entre o leque (0) e a vaga na estante (1). */
  place(card, angle, t) {
    const { width, height, radius, x, y } = this.fan;
    const fromX = x + radius * Math.sin(angle * RAD);
    const fromY = y + radius * (1 - Math.cos(angle * RAD));
    const cx = lerp(fromX, card.to.x, t);
    const cy = lerp(fromY, card.to.y, t);
    card.el.style.transform = `translate(${cx - width / 2}px, ${cy - height / 2}px) rotate(${angle * (1 - t)}deg) scale(${lerp(1, card.to.scale, t)})`;
  }
}
