import { NgTemplateOutlet } from "@angular/common";
import { Component, computed, input, linkedSignal, output } from "@angular/core";
import { AnswerReflectionComponent } from "./answer-reflection.component";
import { keyLabel, type KeyFinality } from "./public-pages";
import { QuestionConceptsComponent } from "./question-concepts.component";
import { optionLetter } from "./question-options";

/** Resposta confirmada como a API devolve (PUT e GET de /api/questions/:id). */
export type AnswerFeedback = {
  optionId: string;
  revision: number;
  correct: boolean;
  correctOptionId: string;
  explanation: string;
  explanationCredit?: string;
  reviewNote?: string | null;
  answerKey?: {
    id: string;
    title: string;
    officialUrl: string;
    sha256: string;
    page: number;
    finality?: KeyFinality;
  };
};

export type ReflectionState = { dirty: boolean; saving: boolean };

/** Alternativa como a questão traz; o texto pode faltar quando a alternativa é figura. */
export type FeedbackOption = { id: string; text: string };

/**
 * Correção da resolução, em camadas (docs/DESIGN-CADERNO.md §5.4). As
 * alternativas viram uma fileira de letras: a marcada e o gabarito ficam
 * destacados e qualquer letra pode ser tocada para comparar o texto dela com o
 * do gabarito. Depois vêm a resolução, a fonte do gabarito, os conceitos e a
 * reflexão do Dudu (ADR-015). As ações ficam na barra da resolução.
 */
@Component({
  selector: "app-answer-feedback",
  imports: [NgTemplateOutlet, AnswerReflectionComponent, QuestionConceptsComponent],
  templateUrl: "./answer-feedback.component.html",
  styleUrl: "./answer-feedback.component.css",
})
export class AnswerFeedbackComponent {
  readonly answer = input.required<AnswerFeedback>();
  readonly options = input.required<readonly FeedbackOption[]>();
  /** Falso quando as alternativas só existem como figura no recorte. */
  readonly withText = input(true);
  readonly versionId = input.required<string>();
  /** Conferida por agentes: o crédito da explicação já diz isso, sem o prefixo editorial. */
  readonly assisted = input(false);

  readonly openLibrary = output<string>();
  readonly reflectionChange = output<ReflectionState>();

  /** Letra em comparação com o gabarito (pelo id); começa na marcada e volta a ela a cada nova resposta. */
  readonly compared = linkedSignal(() => this.answer().optionId);

  /** Alternativas com a letra impressa, que vem da posição (o id nem sempre é a letra). */
  readonly lettered = computed(() =>
    this.options().map((option, position) => ({ ...option, letter: optionLetter(position) })),
  );

  /** A explicação chega com parágrafos separados por linha em branco. */
  readonly paragraphs = computed(() =>
    this.answer().explanation
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean),
  );

  readonly keyLabel = keyLabel;

  isChoice(optionId: string) {
    return optionId === this.answer().optionId;
  }

  isKey(optionId: string) {
    return optionId === this.answer().correctOptionId;
  }

  /** Legenda sob a letra: só a marcada e o gabarito têm. */
  caption(optionId: string): string | null {
    if (this.isKey(optionId)) return "Gabarito";
    return this.isChoice(optionId) ? "Sua escolha" : null;
  }

  letterOf(optionId: string): string {
    return this.lettered().find((option) => option.id === optionId)?.letter ?? "";
  }

  letterLabel(optionId: string): string {
    const roles = [this.isChoice(optionId) && "sua escolha", this.isKey(optionId) && "gabarito"].filter(Boolean);
    const name = `Alternativa ${this.letterOf(optionId)}`;
    return roles.length ? `${name}, ${roles.join(" e ")}` : name;
  }

  textOf(optionId: string): string {
    return this.options().find((option) => option.id === optionId)?.text ?? "";
  }

  compare(optionId: string) {
    this.compared.set(optionId);
  }
}
