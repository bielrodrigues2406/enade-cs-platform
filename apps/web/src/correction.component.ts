import { ReadingLayout } from "./question-reading";
import { ReadingBlocksComponent } from "./reading-blocks.component";
import { NgTemplateOutlet } from "@angular/common";
import { QuestionContentComponent } from "./question-content.component";
import { Component, computed, inject, input, linkedSignal, output } from "@angular/core";
import type { Question } from "./main";
import { keyLabel } from "./public-pages";
import { compareWording, compareValues, optionLetter, hasOptionText } from "./question-options";

type ConfirmedAnswer = NonNullable<Question["answer"]>;

@Component({
  selector: "app-correction",
  imports: [NgTemplateOutlet, QuestionContentComponent, ReadingBlocksComponent],
  templateUrl: "./correction.component.html",
  styleUrl: "./correction.component.css",
})
export class CorrectionComponent {
  readonly question = input.required<Question>();
  readonly answer = input.required<ConfirmedAnswer>();
  readonly keyLabel = keyLabel;
  readonly letter = optionLetter;
  private readonly layout = inject(ReadingLayout);
  readonly inline = computed(() => this.layout.inline(this.question()));
  readonly canCompare = computed(() => !!this.inline() ||
    (this.question().origin === "AI_GENERATED" && hasOptionText(this.question())));
  readonly choice = computed(() => this.index(this.answer().optionId));
  readonly key = computed(() => this.index(this.answer().correctOptionId));
  // O leitor de tela recebe uma frase em vez de concatenar os cinco rótulos.
  readonly answerSummary = computed(() => this.answer().correct
    ? `Você marcou a alternativa correta, ${this.letter(this.key())}.`
    : `Você marcou ${this.letter(this.choice())}. O gabarito é ${this.letter(this.key())}.`);
  readonly comparing = linkedSignal(() => this.inline() && !this.answer().correct ? this.choice() : -1);

  readonly navigate = output<{ target: HTMLElement; start: boolean }>();

  inspect(index: number) {
    this.comparing.update(current => current === index ? -1 : index);
  }

  /** Só compare texto literal. Uma figura, tabela ou código continua no seu bloco. */
  private plainOption(index: number): string | undefined {
    const reading = this.inline();
    if (!reading) return this.question().options[index]?.text;
    const blocks = reading.options[index]?.blocks;
    return blocks?.length === 1 && blocks[0].kind === "paragraph" ? blocks[0].text : undefined;
  }

  readonly values = computed(() => {
    const left = this.plainOption(this.comparing() === this.key() ? this.choice() : this.comparing());
    const right = this.plainOption(this.key());
    return left && right ? compareValues(left, right) : null;
  });
  readonly difference = computed(() => {
    const names = this.values()?.filter(c => c.different).map(c => c.name);
    if (!names?.length) return "Valores por alternativa";
    const list = new Intl.ListFormat("pt-BR").format(names);
    return names.length === 1 ? "Só " + list + " muda" : "O que muda? " + list;
  });
  readonly paragraphs = computed(() => {
    if (this.question().provenance?.exam.examFamily === "ENEM") return [];
    return (this.answer().explanation ?? "").split(/\n\s*\n/).filter(text => text.trim());
  });
  readonly wording = computed(() => {
    const left = this.plainOption(this.comparing()), right = this.plainOption(this.key());
    return left && right ? compareWording(left, right) : null;
  });

  private index(id: string) {
    return this.question().options.findIndex(option => option.id === id);
  }
}
