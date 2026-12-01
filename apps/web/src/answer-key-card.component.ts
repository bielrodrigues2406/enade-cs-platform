import { Component, computed, input, output } from "@angular/core";
import { questionLabel, type Marks } from "./answer-key-2026";
import { LETTERS, type Letter, type ObjectiveQuestion } from "./answer-key-2026.types";

/** `letter: null` limpa a marcação daquela questão sem apagar o restante do cartão. */
export type MarkChange = { number: number; letter: Letter | null };

type CardColumn = { heading: string; questions: readonly ObjectiveQuestion[] };

/** Cartão-resposta em colunas verticais (01–15, 16–30, 31–45), como na folha da prova. */
@Component({
  selector: "app-answer-key-card",
  templateUrl: "./answer-key-card.component.html",
  styleUrl: "./answer-key-card.component.css",
})
export class AnswerKeyCardComponent {
  readonly questions = input.required<readonly ObjectiveQuestion[]>();
  readonly marks = input.required<Marks>();
  readonly markChange = output<MarkChange>();
  /** Abre a resolução da questão no painel rápido ao clicar no número. */
  readonly open = output<number>();

  readonly letters = LETTERS;
  readonly label = questionLabel;
  readonly columns = computed<CardColumn[]>(() => {
    const all = this.questions();
    return [
      { heading: "01–15 · Formação Geral", questions: all.slice(0, 15) },
      { heading: "16–30 · Específico", questions: all.slice(15, 30) },
      { heading: "31–45 · Específico", questions: all.slice(30) },
    ];
  });

  outcome(question: ObjectiveQuestion): "right" | "wrong" | null {
    const mark = this.marks()[question.number];
    if (!mark) return null;
    return mark === question.answer ? "right" : "wrong";
  }

  select(number: number, letter: Letter) {
    this.markChange.emit({ number, letter });
  }

  /** Clicar na alternativa já marcada limpa só aquela questão. */
  maybeClear(number: number, letter: Letter) {
    if (this.marks()[number] === letter) {
      this.markChange.emit({ number, letter: null });
    }
  }
}
