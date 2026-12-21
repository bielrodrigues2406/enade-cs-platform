import { OriginalZoomComponent } from "./original-zoom.component";
import { Component, input, linkedSignal, output, type TemplateRef } from "@angular/core";
import type { QuestionReading, ReadingBlock } from "./question-reading";

@Component({
  imports: [OriginalZoomComponent],
  selector: "app-reading-blocks",
  templateUrl: "./reading-blocks.component.html",
  styleUrl: "./reading-blocks.component.css",
})
export class ReadingBlocksComponent {
  readonly blocks = input.required<ReadingBlock[]>();
  readonly action = input<TemplateRef<unknown> | null>(null);
  readonly actionLabel = input("Alternativas");
  readonly zoomFigures = input(false);
  readonly lostTrigger = output<void>();
  readonly figures = input.required<QuestionReading["figures"]>();
  readonly missing = linkedSignal({ source: this.figures, computation: () => new Set<number>() });

  unavailable(index: number) {
    this.missing.update(failed => new Set(failed).add(index));
  }
}
