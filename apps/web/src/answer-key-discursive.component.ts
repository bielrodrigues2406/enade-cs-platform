import { Component, input } from "@angular/core";
import { AnswerKeyBlocksComponent } from "./answer-key-blocks.component";
import { AnswerKeyInlineComponent } from "./answer-key-inline.component";
import { AnswerKeySheetComponent } from "./answer-key-sheet.component";
import type { DiscursiveQuestion } from "./answer-key-2026.types";

/** A discursiva do componente específico, com um roteiro de resposta por item. */
@Component({
  selector: "app-answer-key-discursive",
  imports: [AnswerKeyBlocksComponent, AnswerKeyInlineComponent, AnswerKeySheetComponent],
  templateUrl: "./answer-key-discursive.component.html",
  styleUrl: "./answer-key-discursive.component.css",
})
export class AnswerKeyDiscursiveComponent {
  readonly question = input.required<DiscursiveQuestion>();
  readonly pageLabel = input("");
  readonly progress = input(0);
  readonly idPrefix = input("");
}
