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
  /** Número da mesma questão nos outros cadernos. */
  readonly crossReference = input("");

  readonly letters = LETTERS;
  readonly label = computed(() => questionLabel(this.question().number));
  /** Parte, área e assunto; na Formação Geral a área repete a parte e sai da linha. */
  readonly meta = computed(() => {
    const { part, area, topic } = this.question();
    const parts = PART_LABEL[part] === area ? [area, topic] : [PART_LABEL[part], area, topic];
    return parts.join(" · ");
  });
  readonly outcome = computed(() => {
    const mark = this.mark();
    if (!mark) return null;
    return mark === this.question().answer ? "right" : "wrong";
  });
}
