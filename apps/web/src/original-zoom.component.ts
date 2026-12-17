import { ChangeDetectorRef, Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

type Fragment = { url: string; width: number; height: number };

@Component({
  selector: "app-original-zoom",
  templateUrl: "./original-zoom.component.html",
  styleUrl: "./original-zoom.component.css",
})
export class OriginalZoomComponent {
  readonly images = input.required<readonly Fragment[]>();
  private readonly zoom = viewChild.required<ElementRef<HTMLDialogElement>>("zoom");
  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>("viewport");
  readonly scale = signal(100);
  private readonly view = inject(ChangeDetectorRef);
  private gesture: { distance: number; scale: number } | null = null;

  open(tap?: MouseEvent, index = 0) {
    const dialog = this.zoom().nativeElement;
    const viewport = this.viewport().nativeElement;
    this.gesture = null;
    // O diálogo nativo devolve o foco ao elemento ativo antes de showModal().
    if (tap?.currentTarget instanceof HTMLElement) tap.currentTarget.focus({ preventScroll: true });
    dialog.showModal();
    this.scale.set(viewport.clientWidth < 700 ? 200 : 125);
    this.view.detectChanges();
    const image = viewport.querySelectorAll("img")[index];
    if (!image || !(tap?.currentTarget instanceof HTMLImageElement)) {
      viewport.scrollTo(0, 0);
      return;
    }
    // Transporte o ponto tocado para o recorte ampliado, inclusive em provas com várias páginas.
    const original = tap.currentTarget.getBoundingClientRect();
    const x = (tap.clientX - original.left) / original.width;
    const y = (tap.clientY - original.top) / original.height;
    const top = image.getBoundingClientRect().top - viewport.getBoundingClientRect().top + viewport.scrollTop;
    viewport.scrollTo(x * image.width - viewport.clientWidth / 2, top + y * image.height - viewport.clientHeight / 2);
  }

  startPinch({ touches }: TouchEvent) {
    this.gesture = touches.length === 2
      ? { distance: distance(touches), scale: this.scale() }
      : null;
  }

  pinch(event: TouchEvent, viewport: HTMLElement) {
    const touches = event.touches;
    if (!this.gesture?.distance || touches.length !== 2) return;
    if (event.cancelable) event.preventDefault();
    const rect = viewport.getBoundingClientRect();
    this.adjust(viewport, this.gesture.scale * distance(touches) / this.gesture.distance,
      (touches[0].clientX + touches[1].clientX) / 2 - rect.left,
      (touches[0].clientY + touches[1].clientY) / 2 - rect.top);
  }

  // Conservar o ponto sob os dedos, ou o centro da janela ao usar os botões.
  adjust(viewport: HTMLElement, value: number, x = viewport.clientWidth / 2, y = viewport.clientHeight / 2) {
    const next = Math.max(100, Math.min(500, Math.round(value)));
    const factor = next / this.scale();
    const left = (viewport.scrollLeft + x) * factor - x;
    const top = (viewport.scrollTop + y) * factor - y;
    this.scale.set(next);
    this.view.detectChanges();
    viewport.scrollTo(left, top);
  }
}

function distance(touches: TouchList) {
  return Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
}
