import type { BookletPages } from "./booklet-pages";

const DRAG_START_PX = 8;
/** Soltar depois disso, ou com um gesto rápido, vira a folha. */
const ENOUGH = 0.3;
const FLICK_PX_PER_MS = 0.45;

/** O dedo ou o mouse puxando a folha. */
export class PageGrip {
  /** O último toque arrastou: soltar em cima de uma questão não é escolher a questão. */
  dragged = false;
  private start: { x: number; y: number; at: number } | null = null;

  constructor(private readonly pages: BookletPages, private readonly pageWidth: () => number, private readonly motionless: () => boolean) {}

  press(event: PointerEvent) {
    this.dragged = false;
    // Com a página ampliada pelos dedos, arrastar é mover a vista.
    if (event.button || !event.isPrimary || (visualViewport?.scale ?? 1) > 1.05) return;
    this.start = { x: event.clientX, y: event.clientY, at: event.timeStamp };
  }

  move(event: PointerEvent) {
    if (!this.start) return;
    const distance = event.clientX - this.start.x;
    if (!this.dragged && !this.begin(event, distance, event.clientY - this.start.y)) return;
    this.pages.carry(distance / this.pageWidth());
  }

  /** O gesto só vale depois de alguns pixels, e só na horizontal. */
  private begin(event: PointerEvent, across: number, down: number): boolean {
    if (Math.abs(across) < DRAG_START_PX) return false;
    if (Math.abs(across) < Math.abs(down)) {
      this.start = null;
      return false;
    }
    this.dragged = true;
    const target = across < 0 ? this.pages.next() : this.pages.previous();
    if (!target || this.motionless() || !this.pages.lift(target)) return false;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    return true;
  }

  drop(event: PointerEvent) {
    const { start } = this;
    this.start = null;
    if (!start || !this.dragged) return;
    // O clique que o navegador dispara ao soltar chega antes disto. O próximo já é outro gesto.
    setTimeout(() => { this.dragged = false; });
    const distance = event.clientX - start.x;
    const cancelled = event.type === "pointercancel";
    if (this.motionless()) {
      if (!cancelled) this.pages.step(distance < 0 ? 1 : -1);
      return;
    }
    const progress = this.pages.progress();
    // Puxar de volta depressa leva a folha a zero: isso é desistir, não virar.
    const flicked = progress > 0 && Math.abs(distance) / Math.max(1, event.timeStamp - start.at) > FLICK_PX_PER_MS;
    this.pages.release(!cancelled && (flicked || progress > ENOUGH));
  }
}
