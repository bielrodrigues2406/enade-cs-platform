import { Component, computed, input } from "@angular/core";
import { AnswerKeyBlocksComponent } from "./answer-key-blocks.component";
import { AnswerKeyInlineComponent } from "./answer-key-inline.component";
import { AnswerKeySheetComponent } from "./answer-key-sheet.component";
import { PART_LABEL, questionLabel } from "./answer-key-2026";
import { LETTERS, type Letter, type ObjectiveQuestion } from "./answer-key-2026.types";

/** Uma questão objetiva como folha de prova, com a resposta circulada e o comentário. */
@Component({
  selector: "app-answer-key-question",
  imports: [AnswerKeyBlocksComponent, AnswerKeyInlineComponent, AnswerKeySheetComponent],
  templateUrl: "./answer-key-question.component.html",
  styleUrl: "./answer-key-question.component.css",
})
export class AnswerKeyQuestionComponent {
  readonly question = input.required<ObjectiveQuestion>();
  /** Marcação de quem confere a própria prova, se houver. */
  readonly mark = input<Letter | undefined>(undefined);

  readonly letters = LETTERS;
  readonly label = computed(() => questionLabel(this.question().number));
  readonly partLabel = computed(() => PART_LABEL[this.question().part]);
  readonly outcome = computed(() => {
    const mark = this.mark();
    if (!mark) return null;
    return mark === this.question().answer ? "right" : "wrong";
  });
}
