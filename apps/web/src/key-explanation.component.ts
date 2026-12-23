import { Component, computed, input } from "@angular/core";
import type { Question } from "./main";
import { keyLabel } from "./public-pages";

/** Explicação publicada da questão, com a nota da conferência e o gabarito oficial de onde veio a resposta. */
@Component({
  selector: "app-key-explanation",
  templateUrl: "./key-explanation.component.html",
  styleUrl: "./key-explanation.component.css",
})
export class KeyExplanationComponent {
  readonly question = input.required<Question>();
  readonly answer = input.required<NonNullable<Question["answer"]>>();
  readonly keyLabel = keyLabel;
  readonly paragraphs = computed(() => explanationParagraphs(this.question(), this.answer()));
}

/** O ENEM é publicado sem comentário. */
export function explanationParagraphs(question: Question, answer: NonNullable<Question["answer"]>): string[] {
  if (question.provenance?.exam.examFamily === "ENEM") return [];
  return (answer.explanation ?? "").split(/\n\s*\n/).filter(text => text.trim());
}
