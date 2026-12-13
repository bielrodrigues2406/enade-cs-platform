import { Component, computed, input, linkedSignal, signal } from "@angular/core";
import type { Question } from "./main";
import { keyLabel } from "./public-pages";
import { compareWording, compareValues, optionLetter, hasOptionText } from "./question-options";

type ConfirmedAnswer = NonNullable<Question["answer"]>;

@Component({
  selector: "app-correction",
  templateUrl: "./correction.component.html",
  styleUrl: "./correction.component.css",
})
export class CorrectionComponent {
  readonly question = input.required<Question>();
  readonly answer = input.required<ConfirmedAnswer>();
  readonly keyLabel = keyLabel;
  readonly letter = optionLetter;
  readonly text = computed(() => hasOptionText(this.question()));
  readonly choice = computed(() => this.index(this.answer().optionId));
  readonly key = computed(() => this.index(this.answer().correctOptionId));
  readonly comparing = linkedSignal(this.choice);
  readonly announcement = signal("");

  inspect(index: number) {
    this.comparing.set(index);
    this.announcement.set("Comparando " + optionLetter(index) + " com o gabarito " + optionLetter(this.key()) + ". Sua resposta continua " + optionLetter(this.choice()) + ".");
  }
  readonly values = computed(() => {
    const options = this.question().options;
    const compare = this.comparing() === this.key() ? this.choice() : this.comparing();
    return options[compare] && options[this.key()] ? compareValues(options[compare].text, options[this.key()].text) : null;
  });
  readonly difference = computed(() => {
    const names = this.values()?.filter(c => c.different).map(c => c.name);
    if (!names?.length) return "Valores por alternativa";
    const list = new Intl.ListFormat("pt-BR").format(names);
    return names.length === 1 ? "Só " + list + " muda" : "O que muda? " + list;
  });
  readonly published = computed(() => this.question().provenance?.exam.examFamily !== "ENEM");
  readonly paragraphs = computed(() => (this.answer().explanation || "").split(/\n\s*\n/).filter(Boolean));
  readonly wording = computed(() => {
    const options = this.question().options;
    const left = options[this.comparing()], right = options[this.key()];
    return left && right ? compareWording(left.text, right.text) : null;
  });

  private index(id: string) {
    return this.question().options.findIndex(option => option.id === id);
  }
}
