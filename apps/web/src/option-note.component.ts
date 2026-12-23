import { Component, computed, input, output } from "@angular/core";
import type { Question } from "./main";
import type { Pen } from "./pen-mark.component";
import { KeyExplanationComponent, explanationParagraphs } from "./key-explanation.component";

/** O que a folha mostra ao abrir sob uma alternativa: o resultado, a nota da errada ou a explicação da certa. */
@Component({
  selector: "app-option-note",
  imports: [KeyExplanationComponent],
  templateUrl: "./option-note.component.html",
  styleUrl: "./option-note.component.css",
})
export class OptionNoteComponent {
  readonly letter = input.required<string>();
  readonly key = input.required<string>();
  readonly pen = input.required<Pen>();
  readonly question = input.required<Question>();
  readonly answer = input.required<NonNullable<Question["answer"]>>();
  /** A explicação da correta já vem logo abaixo: dispensa o atalho até ela. */
  readonly keyFollows = input(false);
  readonly seeKey = output<void>();

  readonly isKey = computed(() => this.letter() === this.key());
  readonly result = computed(() => this.isKey()
    ? `Você acertou: é a ${this.key()}.` : `Você marcou ${this.letter()}. O gabarito é ${this.key()}.`);
  readonly text = computed(() => this.answer().optionNotes?.byLetter[this.letter()]);
  readonly credit = computed(() => this.answer().optionNotes?.credit);
  readonly explained = computed(() => explanationParagraphs(this.question(), this.answer()).length > 0);
}
