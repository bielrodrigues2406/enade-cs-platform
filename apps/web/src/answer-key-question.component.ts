import { Component, computed, input, output, signal } from "@angular/core";
import { AnswerKeyBlocksComponent } from "./answer-key-blocks.component";
import { AnswerKeyInlineComponent } from "./answer-key-inline.component";
import { AnswerKeySheetComponent } from "./answer-key-sheet.component";
import type { MarkChange } from "./answer-key-card.component";
import { PART_LABEL, hasCaution, questionLabel } from "./answer-key-2026";
import { LETTERS, type Letter, type ObjectiveQuestion } from "./answer-key-2026.types";

/** Uma questão objetiva como folha de prova, com marcação direta, modo sem spoiler e comentário editorial. */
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
  /** Rótulo de paginação no topo da folha (ex.: "Folha 20 de 46"). */
  readonly pageLabel = input("");
  /** Progresso de leitura no caderno (0 a 1). */
  readonly progress = input(0);
  /** Prefixo opcional para o ID do título (evita colisão quando aberta no painel rápido). */
  readonly idPrefix = input("");
  /** Modo de revisão sem spoiler: oculta gabarito até marcar ou revelar. */
  readonly hideKey = input(false);
  /** Modo caderno aberto em duas páginas (enunciado à esquerda, alternativas e comentário à direita). */
  readonly spread = input(false);
  readonly markChange = output<MarkChange>();

  readonly letters = LETTERS;
  readonly label = computed(() => questionLabel(this.question().number));
  readonly caution = computed(() => hasCaution(this.question()));
  /** Parte, área e assunto; na Formação Geral a área repete a parte e sai da linha. */
  readonly meta = computed(() => {
    const { part, area, topic } = this.question();
    const parts = PART_LABEL[part] === area ? [area, topic] : [PART_LABEL[part], area, topic];
    return parts.join(" · ");
  });
  private readonly revealedQuestion = signal<number | null>(null);
  readonly keyVisible = computed(() =>
    !this.hideKey() || !!this.mark() || this.revealedQuestion() === this.question().number);
  readonly outcome = computed(() => {
    const mark = this.mark();
    if (!mark || !this.keyVisible()) return null;
    return mark === this.question().answer ? "right" : "wrong";
  });

  toggleMark(letter: Letter) {
    const next = this.mark() === letter ? null : letter;
    this.markChange.emit({ number: this.question().number, letter: next });
  }

  reveal() {
    this.revealedQuestion.set(this.question().number);
  }
}
