import { Component, input, output } from "@angular/core";
import { questionLabel, type Marks } from "./answer-key-2026";
import { LETTERS, type Letter, type ObjectiveQuestion } from "./answer-key-2026.types";

export type MarkChange = { number: number; letter: Letter };

/** Cartão-resposta para conferir a própria prova: uma linha de bolhas por questão. */
@Component({
  selector: "app-answer-key-card",
  templateUrl: "./answer-key-card.component.html",
  styleUrl: "./answer-key-card.component.css",
})
export class AnswerKeyCardComponent {
  readonly questions = input.required<readonly ObjectiveQuestion[]>();
  readonly marks = input.required<Marks>();
  readonly markChange = output<MarkChange>();

  readonly letters = LETTERS;
  readonly label = questionLabel;

  outcome(question: ObjectiveQuestion): "right" | "wrong" | null {
    const mark = this.marks()[question.number];
    if (!mark) return null;
    return mark === question.answer ? "right" : "wrong";
  }
}
