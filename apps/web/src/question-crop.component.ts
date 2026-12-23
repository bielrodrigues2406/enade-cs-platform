import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, linkedSignal, output, signal } from "@angular/core";
import { CropLayoutService, PRINT_SCALE } from "./crop-layout.service";
import type { PageLayout } from "./page-layout";
import { cropSheet, printedSize } from "./crop-sheet";
import { PrintedBlocksComponent, type FigureTap } from "./printed-blocks.component";
import { ReadingPreferences } from "./reading-preferences";

export type CropImage = { url: string; width: number; height: number };
/** Ponto tocado, em fração do recorte original. */
export type CropPoint = { x: number; y: number };
export type CropTap = { event: MouseEvent; point: CropPoint };

/** Abaixo desta fração do texto padrão, a letra do recorte fica pequena demais para ler. */
export const READABLE = 0.8;
/** Corpo da folha, em rem; igual ao de `.sheet`. */
const SHEET_SIZE = 1.0625;
/** Corpo impresso mais comum, em pixels do recorte: só para reservar espaço antes da medida. */
const USUAL_PRINT = 33;

/**
 * Um recorte da prova. Em tela larga aparece como foi impresso. Quando a letra
 * ficaria pequena demais, as mesmas palavras impressas são recompostas na
 * largura disponível (ADR-022).
 */
@Component({
  selector: "app-question-crop",
  imports: [PrintedBlocksComponent],
  templateUrl: "./question-crop.component.html",
  styleUrl: "./question-crop.component.css",
})
export class QuestionCropComponent {
  readonly image = input.required<CropImage>();
  readonly alt = input.required<string>();
  readonly lazy = input(false);
  readonly zoomable = input(false);
  readonly loaded = output<void>();
  readonly failed = output<void>();
  readonly tapped = output<CropTap>();

  private readonly layouts = inject(CropLayoutService);
  private readonly reading = inject(ReadingPreferences);
  /** Começa pela janela: a questão é desenhada ainda oculta, antes de tomar o lugar da prévia do servidor. */
  private readonly available = signal(innerWidth);
  private readonly layout = linkedSignal<string, PageLayout | null | undefined>({
    source: () => this.image().url, computation: url => this.layouts.known(url),
  });

  private readonly shownWidth = computed(() => Math.min(this.available(), this.image().width / PRINT_SCALE));
  private readonly reduced = computed(() => this.shownWidth() < this.image().width / PRINT_SCALE);
  /** Enquanto a medida não termina, a folha reserva o espaço sem mostrar a letra minúscula. */
  readonly measuring = computed(() => this.reading.prefs().fit && this.reduced() && this.layout() === undefined);
  /** A mesma área de texto, na largura disponível e no corpo da folha. */
  readonly reserved = computed(() => {
    if (!this.measuring()) return null;
    const { width, height } = this.image();
    return (width * height) / USUAL_PRINT ** 2 * SHEET_SIZE ** 2 * rootSize() ** 2 / this.available();
  });
  readonly sheet = computed(() => {
    const layout = this.layout();
    const { fit } = this.reading.prefs();
    if (!fit || !layout) return null;
    const size = printedSize(layout) * this.shownWidth() / layout.width;
    return size < rootSize() * READABLE ? cropSheet(layout) : null;
  });
  readonly source = computed(() => `url("${this.image().url}")`);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const observer = new ResizeObserver(([{ contentRect: { width } }]) => {
      if (width) this.available.set(width);
    });
    afterNextRender(() => observer.observe(host));
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  measure(event: Event) {
    this.layout.set(this.layouts.of(event.target as HTMLImageElement));
    this.loaded.emit();
  }

  tapOriginal(event: MouseEvent) {
    if (this.zoomable()) this.tapped.emit({ event, point: pointIn(event) });
  }

  tapFigure(tap: FigureTap) {
    this.tapped.emit(cropTap(tap, this.image()));
  }
}

/** Leva o toque numa figura da folha para o ponto correspondente do recorte. */
export function cropTap({ event, figure: { box } }: FigureTap, { width, height }: { width: number; height: number }): CropTap {
  const { x, y } = pointIn(event);
  return { event, point: {
    x: (box.left + x * (box.right - box.left)) / width,
    y: (box.top + y * (box.bottom - box.top)) / height,
  } };
}

function pointIn({ currentTarget, clientX, clientY }: MouseEvent): CropPoint {
  const rect = (currentTarget as HTMLElement).getBoundingClientRect();
  return { x: (clientX - rect.left) / rect.width, y: (clientY - rect.top) / rect.height };
}

export function rootSize() {
  return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
}
