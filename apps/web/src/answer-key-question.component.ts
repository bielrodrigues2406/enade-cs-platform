import { Component, computed, input, output, signal } from "@angular/core";
import { AnswerKeyBlocksComponent } from "./answer-key-blocks.component";
import { AnswerKeyInlineComponent } from "./answer-key-inline.component";
import { AnswerKeySheetComponent } from "./answer-key-sheet.component";
import type { MarkChange } from "./answer-key-card.component";
import { hasCaution, questionLabel } from "./answer-key-2026";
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
  readonly meta = computed(() => `${this.question().area} · ${this.question().topic}`);
  private readonly revealedQuestion = signal<number | null>(null);
  readonly keyVisible = computed(() =>
    !this.hideKey() || !!this.mark() || this.revealedQuestion() === this.question().number);
  readonly outcome = computed(() => {
    const mark = this.mark();
    if (!mark || !this.keyVisible()) return null;
    return mark === this.question().answer ? "right" : "wrong";
  });

  private pendingClick?: ReturnType<typeof setTimeout>;

  // O label encaminharia até o primeiro clique de uma seleção ao botão e
  // revelaria o gabarito oculto. Só o mouse no texto precisa aguardar.
  onTextClick(event: MouseEvent, button: HTMLButtonElement) {
    if (!event.detail || (event instanceof PointerEvent && event.pointerType !== "mouse")) return;
    event.preventDefault();
    clearTimeout(this.pendingClick);
    if (event.detail > 1 || document.getSelection()?.type === "Range") return;
    button.focus({ preventScroll: true });
    this.pendingClick = setTimeout(() => button.click(), 300);
  }

  ngOnDestroy() {
    clearTimeout(this.pendingClick);
  }

  toggleMark(letter: Letter) {
    clearTimeout(this.pendingClick);
    const next = this.mark() === letter ? null : letter;
    this.markChange.emit({ number: this.question().number, letter: next });
  }

  reveal() {
    this.revealedQuestion.set(this.question().number);
  }
}
