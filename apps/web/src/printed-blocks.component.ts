import { Component, input, output } from "@angular/core";
import type { SheetBlock, SheetFigure } from "./crop-sheet";
import { PenMarkComponent, type Pen } from "./pen-mark.component";

export type FigureTap = { event: MouseEvent; figure: SheetFigure };

/** Desenha pedaços do recorte: palavras que quebram linha e figuras inteiras. O recorte vem de `--crop`. */
@Component({
  selector: "app-printed-blocks",
  imports: [PenMarkComponent],
  templateUrl: "./printed-blocks.component.html",
  styleUrl: "./printed-blocks.component.css",
  host: { "aria-hidden": "true" },
})
export class PrintedBlocksComponent {
  readonly blocks = input.required<readonly SheetBlock[]>();
  readonly zoomable = input(false);
  /** Escrita à caneta sobre a letra da alternativa, que é a primeira palavra dos blocos. */
  readonly pen = input<Pen | null>(null);
  readonly tapped = output<FigureTap>();

  tap(event: MouseEvent, figure: SheetFigure) {
    if (this.zoomable()) this.tapped.emit({ event, figure });
  }
}
