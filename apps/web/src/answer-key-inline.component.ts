import { Component, input } from "@angular/core";
import { InlinePipe } from "./answer-key-2026.inline";

/** Um trecho de texto com *itálico*, **negrito** e `código`, sem innerHTML. */
@Component({
  selector: "app-inline",
  imports: [InlinePipe],
  templateUrl: "./answer-key-inline.component.html",
  styleUrl: "./answer-key-inline.component.css",
})
export class AnswerKeyInlineComponent {
  readonly text = input.required<string>();
}
