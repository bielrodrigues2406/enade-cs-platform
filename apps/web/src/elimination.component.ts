import { Component, input } from "@angular/core";
import type { AnswerMarks } from "./answer-marks";
import { optionLetter } from "./question-options";

@Component({
  selector: "app-elimination",
  templateUrl: "./elimination.component.html",
  styleUrl: "./elimination.component.css",
})
export class EliminationComponent {
  readonly marks = input.required<AnswerMarks>();
  readonly options = input.required<readonly { id: string; text: string }[]>();
  readonly text = input.required<boolean>();
  readonly selected = input<string | null>("");
  readonly busy = input(false);
  readonly letter = optionLetter;
}
