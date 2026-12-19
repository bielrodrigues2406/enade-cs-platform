import { lessMotion, MOTION_EVENT } from "./reading-preferences";
// Leque de cadernos na dobra da página inicial, que pousa na estante conforme a
// página rola (porte do laboratório, design/lab/site/js/cover-flight.js).
// As capas do leque são cópias decorativas (a camada é aria-hidden); o link
// da capa da frente fica na abertura. Enquanto a cópia voa, a vaga dela na estante
// aparece vazia; quando a cópia pousa, a capa de verdade toma o lugar. Com
// movimento reduzido, ou quando a estante já cabe na primeira tela, o leque
// fica parado.

/** Uma prova da estante: o link, a capa dentro dele e as imagens da cópia que voa. */
export type FlightBook = { el: HTMLElement; cover: HTMLElement; path: string; small: string; large: string };

export type FlightParts = {
  /** Contêiner posicionado que serve de origem das coordenadas. */
  page: HTMLElement;
  /** Área do leque na dobra. */
  pile: HTMLElement;
  /** Camada das cópias, cobrindo `page`. */
  layer: HTMLElement;
  /** Estante com as capas de verdade. */
  shelf: HTMLElement;
  /** Seção que, no topo da tela, encerra o pouso. */
  target: HTMLElement;
  books: FlightBook[];
  /** Caminhos das provas no leque, da frente para trás (1, 3 ou 5). */
  fan: string[];
};

type Card = {
  book: FlightBook;
  order: number;
  slot: number;
  el: HTMLElement;
  onShelf: boolean;
  to: { x: number; y: number; scale: number };
};
type FanGeometry = { width: number; height: number; radius: number; x: number; y: number };

/** Ângulo de cada carta aberta no leque, da frente para trás; as demais ficam sob a da frente. */
const FAN_ANGLES = [0, -8, 8, -16, 16];
/** Parte do percurso usada para escalonar o pouso, na ordem de leitura da estante. */
const STAGGER = 0.22;
// Um gesto rápido ainda deve mostrar o desdobramento na prateleira.
const FLIGHT_MS = 460;
/** Abertura do leque com o ponteiro ou o foco em cima. */
const HOVER_SPREAD = 1.2;
/** Atraso entre cartas quando o leque abre. */
const DEAL_MS = 45;
/** Carta do leque em relação à área: largura máxima por largura e por altura. */
const CARD_PER_WIDTH = 1 / 2.5;
const CARD_PER_HEIGHT = 1 / 1.5;
/** Mesmos 52% da primeira capa em page-preview.css. */
const PREVIEW_SCALE = 0.52 / CARD_PER_WIDTH;
/** Raio do arco do leque, em larguras de carta. */
const RADIUS_IN_CARDS = 2;
/** Proporção da página A4 do caderno (altura por largura). */
const PAGE_RATIO = 297 / 210;
/** A estante já aparece na primeira tela: o leque fica parado. */
const SHELF_IN_FOLD = 0.85;

const RAD = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export class CoverFlight {
  private readonly angles: number[];
  private readonly reduced = matchMedia("(prefers-reduced-motion: reduce)");
  private readonly cards: Card[];
  private readonly observer: ResizeObserver;
  private readonly rows: HTMLElement[];
  private fan: FanGeometry = { width: 0, height: 0, radius: 0, x: 0, y: 0 };
  private departure = 0;
  private progress = 0;
  private lastFrame = 0;
  private end = 1;
  private still = true;
  private spread = 0;
  private ready = false;
  private awaitingRoot?: MutationObserver;
  private dealFrame = 0;
  private fromPreview = false;
  private staticCover = false;
  private pending = 0;
  private stale = true;

  constructor(private readonly parts: FlightParts) {
    this.angles = FAN_ANGLES.slice(0, parts.fan.length);
    this.cards = parts.books.map((book, order) => {
      const index = parts.fan.indexOf(book.path);
      const slot = index >= 0 ? index : this.angles.length;
      return { book, order, slot, el: this.addCard(book, slot), onShelf: false, to: { x: 0, y: 0, scale: 1 } };
    });
    this.rows = [...parts.shelf.querySelectorAll<HTMLElement>("[data-shelf-row]")];
    this.observer = new ResizeObserver(this.invalidate);
  }

  /** Mostra o leque fechado e o abre no quadro seguinte. */
  start() {
    addEventListener("scroll", this.schedule, { passive: true });
    for (const row of this.rows) row.addEventListener("scroll", this.invalidate, { passive: true });
    addEventListener(MOTION_EVENT, this.invalidate);
    this.reduced.addEventListener("change", this.invalidate);
    this.observer.observe(this.parts.page);
    void document.fonts?.ready.then(this.invalidate);
    const { pile } = this.parts;
    pile.addEventListener("pointerenter", this.open);
    pile.addEventListener("pointerleave", this.close);
    pile.addEventListener("focus", this.open);
    pile.addEventListener("blur", this.close);
    // A aplicação nasce com display:none. A primeira medida precisa ocorrer
    // depois da troca e antes da pintura, inclusive com o movimento reduzido.
    const hiddenRoot = pile.closest("app-root[hidden]");
    if (!hiddenRoot) return this.drawFirstFrame();
    this.awaitingRoot = new MutationObserver(() => {
      this.awaitingRoot?.disconnect();
      this.drawFirstFrame();
    });
    this.awaitingRoot.observe(hiddenRoot, { attributes: true, attributeFilter: ["hidden"] });
  }

  private drawFirstFrame() {
    if (lessMotion()) {
      this.ready = true;
      this.spread = 1;
    }
    this.stale = true;
    this.frame();
    if (this.ready) return;
    this.dealFrame = requestAnimationFrame(() => {
      this.ready = true;
      this.spread = 1;
      this.schedule();
    });
  }

  destroy() {
    removeEventListener("scroll", this.schedule);
    for (const row of this.rows) row.removeEventListener("scroll", this.invalidate);
    removeEventListener(MOTION_EVENT, this.invalidate);
    this.reduced.removeEventListener("change", this.invalidate);
    const { pile } = this.parts;
    pile.removeEventListener("pointerenter", this.open);
    pile.removeEventListener("pointerleave", this.close);
    pile.removeEventListener("focus", this.open);
    pile.removeEventListener("blur", this.close);
    this.awaitingRoot?.disconnect();
    cancelAnimationFrame(this.dealFrame);
    this.observer.disconnect();
    this.parts.layer.classList.remove("is-flying", "is-resting");
    cancelAnimationFrame(this.pending);
    for (const card of this.cards) {
      card.el.remove();
      card.book.el.classList.remove("is-aloft");
    }
  }

  /** As vagas mudaram de lugar (escopo da busca, prateleira rolada, tela redimensionada). */
  readonly invalidate = () => { this.stale = true; this.schedule(); };

  private readonly schedule = () => { this.pending ||= requestAnimationFrame(() => this.frame()); };
  private readonly open = () => this.fanOut(true);
  private readonly close = () => this.fanOut(false);

  /** Gira as capas em torno do centro, mantendo cada imagem ligada à sua vaga na estante. */
  turn(direction: number): string | undefined {
    if (this.angles.length < 2) return;
    // Os índices de FAN_ANGLES alternam esquerda e direita. Aqui estão na ordem do arco.
    const arc = this.angles.map((_, index) => index).sort((a, b) => this.angles[a] - this.angles[b]);
    for (const card of this.cards) {
      if (card.slot >= arc.length) continue;
      card.slot = arc[(arc.indexOf(card.slot) - direction + arc.length) % arc.length];
      this.setDepth(card.el, card.slot);
    }
    this.schedule();
    return this.cards.find(card => card.slot === 0)?.book.path;
  }

  private setDepth(card: HTMLElement, slot: number) {
    const depth = Math.min(slot, this.angles.length);
    card.style.zIndex = String(this.angles.length + 1 - depth);
    card.style.setProperty("--d", `${depth * DEAL_MS}ms`);
    card.classList.toggle("is-front", slot === 0);
  }

  private addCard(book: FlightBook, slot: number): HTMLElement {
    const card = document.createElement("span");
    card.className = "in-card";
    this.setDepth(card, slot);
    const img = document.createElement("img");
    // Só as cartas abertas no leque aparecem grandes; as de baixo voam já no tamanho da estante.
    img.alt = "";
    if (slot < this.angles.length) img.fetchPriority = "high";
    img.decoding = "async";
    // A primeira capa já está visível no HTML. Reuse esses pixels enquanto a maior chega.
    const first = slot === 0 && document.querySelector<HTMLImageElement>(".pp-home .in-sheets img");
    if (first && first.complete && first.naturalWidth && first.getAttribute("src") === book.small) {
      this.fromPreview = true;
      const copy = first.cloneNode() as HTMLImageElement;
      copy.src = first.currentSrc;
      card.append(copy);
      card.classList.add("has-cover");
    }
    img.src = slot < this.angles.length ? book.large : book.small;
    // Papel e sombra só entram quando a capa já pode ser pintada.
    // Uma imagem ausente não deve impedir a abertura das demais provas.
    if (!card.firstChild) card.append(img);
    void img.decode().then(() => {
      if (card.firstChild !== img) card.replaceChildren(img);
      card.classList.add("has-cover");
    }, () => {
      if (!card.classList.contains("has-cover")) card.classList.add("no-cover");
    });
    this.parts.layer.append(card);
    return card;
  }

  private fanOut(open: boolean) {
    if (!this.ready) return;
    this.spread = open && !lessMotion() ? HOVER_SPREAD : 1;
    this.schedule();
  }

  /** Lê posições: leque, vaga de cada capa na estante e o trecho de rolagem do pouso. */
  private measure() {
    this.stale = false;
    const { page, pile, shelf, target } = this.parts;
    const pageBox = page.getBoundingClientRect();
    const pileBox = pile.querySelector(".in-sheets")!.getBoundingClientRect();
    const width = Math.min(pileBox.width * CARD_PER_WIDTH, pileBox.height * CARD_PER_HEIGHT);
    const radius = width * RADIUS_IN_CARDS;
    // O arco baixa as cartas das pontas; o centro sobe metade disso para o leque ficar centrado.
    const drop = radius * (1 - Math.cos(Math.max(0, ...this.angles) * RAD));
    this.fan = {
      width,
      height: width * PAGE_RATIO,
      radius,
      x: pileBox.left - pageBox.left + pileBox.width / 2,
      y: pileBox.top - pageBox.top + pileBox.height / 2 - drop / 2,
    };
    const shelfBox = shelf.getBoundingClientRect();
    for (const card of this.cards) {
      const slot = card.book.el.getBoundingClientRect();
      // Na prateleira horizontal, não atravesse a tela para uma vaga fora da vista.
      card.onShelf = slot.width > 0 && slot.right > shelfBox.left && slot.left < shelfBox.right;
      card.to = {
        x: slot.left - pageBox.left + slot.width / 2,
        y: slot.top - pageBox.top + card.book.cover.offsetHeight / 2,
        scale: width ? slot.width / width : 1,
      };
      card.el.style.width = `${width}px`;
      card.el.style.height = `${this.fan.height}px`;
    }
    const targetTop = target.getBoundingClientRect().top + scrollY;
    const shelfTop = shelfBox.top + scrollY;
    // O pouso termina quando a seção da busca chega ao topo (menos a margem de
    // rolagem, que desconta o cabeçalho fixo).
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop || "0");
    this.end = Math.max(1, targetTop - margin - 1);
    // Preserve a leitura e o toque até a abertura começar a sair da tela.
    this.departure = Math.min(this.end * 0.12, Math.max(0, pileBox.top + scrollY - margin));
    this.staticCover = lessMotion();
    this.still = this.staticCover || shelfTop < innerHeight * SHELF_IN_FOLD;
  }

  // Siga o dedo em movimentos lentos. Em um salto, limite só a velocidade das
  // capas. A rolagem, o foco e os links continuam respondendo imediatamente.
  private flightProgress() {
    const goal = this.still ? 0 : clamp01((scrollY - this.departure) / (this.end - this.departure));
    const now = performance.now();
    const step = Math.min(50, now - this.lastFrame) / FLIGHT_MS;
    this.lastFrame = now;
    if (!this.ready || this.still || scrollY <= this.departure || scrollY > this.end + innerHeight / 2) return goal;
    if (Math.abs(goal - this.progress) <= step) return goal;
    this.schedule();
    return this.progress + Math.sign(goal - this.progress) * step;
  }

  private frame() {
    this.pending = 0;
    if (this.stale) this.measure();
    const progress = this.progress = this.flightProgress();
    this.parts.layer.classList.toggle("is-flying", progress > 0);
    this.parts.layer.classList.toggle("is-resting", this.ready && progress === 0);
    const last = Math.max(1, this.cards.length - 1);
    for (const card of this.cards) {
      const fanned = card.slot < this.angles.length;
      const landing = clamp01((progress - (STAGGER * card.order) / last) / (1 - STAGGER));
      const flying = this.still ? 0 : landing;
      this.place(card, fanned ? this.angles[card.slot] * this.spread : 0, flying);
      // As cartas de baixo do leque aparecem só depois de sair dele.
      card.el.style.opacity = fanned ? "" : String(clamp01((flying - 0.4) * 5));
      card.el.classList.toggle("is-landed", flying >= 1 || (!card.onShelf && (!fanned || flying >= 0.32)));
      card.book.el.classList.toggle("is-aloft", card.onShelf && !this.still && flying < 1);
    }
  }

  /** Posiciona a carta entre o leque (0) e a vaga na estante (1). */
  private place(card: Card, angle: number, t: number) {
    const { width, height, radius, x, y } = this.fan;
    const fromX = x + radius * Math.sin(angle * RAD);
    // A carta central começa sobre a imagem da prévia. A mesma transformação
    // interpola posição e escala, sem multiplicar o deslocamento da página.
    const opening = card.slot === 0 && (this.staticCover || (!this.ready && this.fromPreview));
    // Dois pixels de folga mantêm a prévia como maior pintura mesmo com arredondamentos.
    const startScale = opening && width > 0 ? PREVIEW_SCALE - 2 / width : 1;
    const lift = opening ? radius * (1 - Math.cos(Math.max(0, ...this.angles) * RAD)) / 2 : 0;
    const fromY = y + lift + radius * (1 - Math.cos(angle * RAD));
    // A capa atravessa a busca por trás e só então desliza de lado até a
    // vaga. Separar os eixos deixa o pouso visível sem cobrir os controles.
    const fall = easeInOut(clamp01(t / 0.68));
    const settle = easeInOut(clamp01((t - 0.42) / 0.58));
    const cx = card.onShelf ? lerp(fromX, card.to.x, 0.3 * fall + 0.7 * settle) : fromX;
    const cy = lerp(fromY, card.to.y, fall);
    card.el.style.transform =
      `translate(${cx - width / 2}px, ${cy - height / 2}px) rotate(${angle * (1 - settle)}deg) scale(${lerp(startScale, card.to.scale, fall)})`;
  }
}
