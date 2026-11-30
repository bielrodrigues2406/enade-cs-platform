import { Component, input } from "@angular/core";

/** Folha branca do caderno, com o título da questão no alto, usada pelas objetivas e pela discursiva. */
@Component({
  selector: "app-answer-key-sheet",
  templateUrl: "./answer-key-sheet.component.html",
  styleUrl: "./answer-key-sheet.component.css",
})
export class AnswerKeySheetComponent {
  readonly heading = input.required<string>();
  readonly headingId = input.required<string>();
  readonly meta = input("");
}
