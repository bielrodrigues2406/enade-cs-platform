import { ReadingChoiceComponent } from "./reading-choice.component";
import type { QuestionReading } from "./question-reading";
import { Component, input } from "@angular/core";
import type { AnswerMarks } from "./answer-marks";
import { optionLetter } from "./question-options";

@Component({
  selector: "app-elimination",
  imports: [ReadingChoiceComponent],
  templateUrl: "./elimination.component.html",
  styleUrl: "./elimination.component.css",
})
export class EliminationComponent {
  readonly group = input("practice-answer");
  readonly reading = input<QuestionReading | null>(null);
  readonly marks = input.required<AnswerMarks>();
  readonly options = input.required<readonly { id: string; text: string }[]>();
  readonly text = input.required<boolean>();
  readonly selected = input<string | null>("");
  readonly busy = input(false);
  readonly letter = optionLetter;
}
