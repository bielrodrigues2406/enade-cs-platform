import { ReadingLayout } from "./question-reading";
import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectorRef, Component, ElementRef, TemplateRef, inject, input, linkedSignal, output, signal, viewChild } from "@angular/core";

type Fragment = { url: string; width: number; height: number };
type Panel = "text" | "action";
type Point = { x: number; y: number };

@Component({
  selector: "app-original-zoom",
  imports: [NgTemplateOutlet],
  templateUrl: "./original-zoom.component.html",
  styleUrl: "./original-zoom.component.css",
})
export class OriginalZoomComponent {
  readonly label = input("Questão ampliada");
  readonly images = input.required<readonly Fragment[]>();
  readonly failed = linkedSignal({ source: this.images, computation: () => new Set<string>() });
  readonly lostTrigger = output<void>();
  private readonly layout = inject(ReadingLayout);
  private active?: HTMLDialogElement;
  private opener?: HTMLElement;

  close() {
    this.panel.set(null);
    const rotated = this.active && this.layout.closed(this.active);
    if (rotated || (this.opener && !this.opener.isConnected)) this.lostTrigger.emit();
    this.active = undefined;
    this.opener = undefined;
  }

  ngOnDestroy() {
    // Confirmar no visor substitui a questão pela correção sem emitir close.
    if (this.active) this.layout.closed(this.active);
  }

  readonly transcript = input<TemplateRef<unknown> | null>(null);
  readonly action = input<TemplateRef<unknown> | null>(null);
  readonly actionLabel = input("Alternativas");
  readonly panel = signal<Panel | null>(null);
  readonly guide = signal(false);
  readonly scale = signal(100);
  private readonly zoom = viewChild.required<ElementRef<HTMLDialogElement>>("zoom");
  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>("viewport");
  private readonly paper = viewChild.required<ElementRef<HTMLElement>>("paper");
  private readonly companion = viewChild<ElementRef<HTMLElement>>("companion");
  private offsets: Record<Panel, number> = { text: 0, action: 0 };
  private readonly view = inject(ChangeDetectorRef);
  private gesture: { distance: number; scale: number; point: Point } | null = null;

  unavailable(url: string) {
    this.failed.update(failed => new Set(failed).add(url));
  }

  open(tap?: MouseEvent, index = 0) {
    const dialog = this.zoom().nativeElement;
    const viewport = this.viewport().nativeElement;
    this.gesture = null;
    this.guide.set(false);
    this.offsets = { text: 0, action: 0 };
    this.panel.set(null);
    // O diálogo nativo devolve o foco a quem o abriu.
    this.opener = tap?.currentTarget instanceof HTMLElement ? tap.currentTarget : undefined;
    this.opener?.focus({ preventScroll: true });
    dialog.showModal();
    this.active = dialog;
    this.layout.opened(dialog);
    // Um toque já aponta a região. Ao abrir pelo botão, priorizar a primeira linha.
    const pointed = tap?.currentTarget instanceof HTMLImageElement;
    this.scale.set(viewport.clientWidth < 700 ? (pointed ? 150 : 200) : 100);
    this.view.detectChanges();
    const image = this.paper().nativeElement.children[index];
    if (!image || !(tap?.currentTarget instanceof HTMLImageElement)) {
      viewport.scrollTo(0, 0);
      return;
    }
    const original = tap.currentTarget.getBoundingClientRect();
    const x = (tap.clientX - original.left) / original.width;
    const y = (tap.clientY - original.top) / original.height;
    const part = image.getBoundingClientRect();
    this.align(this.locate(part.left + x * part.width, part.top + y * part.height));
  }

  toggleGuide() {
    const center = this.locate();
    this.guide.update(enabled => !enabled);
    this.view.detectChanges();
    this.align(center);
  }

  toggle(next: Panel) {
    const center = this.locate();
    const current = this.panel();
    if (current) this.offsets[current] = this.companion()?.nativeElement.scrollTop ?? 0;
    this.panel.set(current === next ? null : next);
    this.view.detectChanges();
    this.companion()?.nativeElement.scrollTo(0, this.offsets[next]);
    this.align(center);
  }

  // Fração do documento completo, inclusive quando o recorte é menor que a janela.
  private locate(clientX?: number, clientY?: number): Point {
    const rect = this.paper().nativeElement.getBoundingClientRect();
    const frame = this.viewport().nativeElement.getBoundingClientRect();
    return {
      x: ((clientX ?? frame.left + frame.width / 2) - rect.left) / rect.width,
      y: ((clientY ?? frame.top + frame.height / 2) - rect.top) / rect.height,
    };
  }

  private align(point: Point, clientX?: number, clientY?: number) {
    const viewport = this.viewport().nativeElement;
    const frame = viewport.getBoundingClientRect();
    const rect = this.paper().nativeElement.getBoundingClientRect();
    viewport.scrollBy(rect.left + point.x * rect.width - (clientX ?? frame.left + frame.width / 2),
      rect.top + point.y * rect.height - (clientY ?? frame.top + frame.height / 2));
  }

  startPinch({ touches }: TouchEvent) {
    this.gesture = touches.length === 2 ? {
      distance: distance(touches), scale: this.scale(),
      point: this.locate((touches[0].clientX + touches[1].clientX) / 2, (touches[0].clientY + touches[1].clientY) / 2),
    } : null;
  }

  pinch(event: TouchEvent) {
    const touches = event.touches;
    if (!this.gesture?.distance || touches.length !== 2) return;
    if (event.cancelable) event.preventDefault();
    this.adjust(this.gesture.scale * distance(touches) / this.gesture.distance, this.gesture.point,
      (touches[0].clientX + touches[1].clientX) / 2, (touches[0].clientY + touches[1].clientY) / 2);
  }

  adjust(value: number, point = this.locate(), x?: number, y?: number) {
    this.scale.set(Math.max(100, Math.min(500, Math.round(value))));
    this.view.detectChanges();
    this.align(point, x, y);
  }
}

function distance(touches: TouchList) {
  return Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
}
