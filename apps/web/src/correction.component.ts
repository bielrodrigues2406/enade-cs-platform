import { Component, computed, input, linkedSignal, signal } from "@angular/core";
import type { Question } from "./main";
import { keyLabel } from "./public-pages";
import { compareValues, optionLetter, hasOptionText } from "./question-options";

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
    return compareValues(options[compare].text, options[this.key()].text);
  });
  readonly difference = computed(() => {
    const names = this.values()?.filter(c => c.different).map(c => c.name);
    if (!names?.length) return "Valores por alternativa";
    const list = new Intl.ListFormat("pt-BR").format(names);
    return names.length === 1 ? "Só " + list + " muda" : "O que muda? " + list;
  });
  readonly published = computed(() => this.question().provenance?.exam.examFamily !== "ENEM");
  readonly paragraphs = computed(() => (this.answer().explanation || "").split(/\n\s*\n/).filter(Boolean));
  readonly guide = computed(() => {
    const guide = this.answer().guide;
    if (!this.published() || guide?.reviewed !== true) return null;
    if (typeof guide.excerpt !== "string" || !guide.excerpt.trim() || !this.question().prompt.includes(guide.excerpt)) return null;
    if (!Array.isArray(guide.steps) || !guide.steps.length || !guide.steps.every(s => typeof s === "string" && s.trim())) return null;
    return guide;
  });

  readonly comment = computed(() => {
    const comments = this.guide()?.comments;
    const id = this.question().options[this.comparing()].id;
    if (!Array.isArray(comments)) return null;
    return comments.find(c => c?.optionId === id && typeof c.text === "string")?.text;
  });
  // Coordenadas editoriais em pixels do recorte da mesma página, nunca do OCR.
  readonly detail = computed(() => {
    const area = this.guide()?.region;
    if (!area || typeof area.description !== "string" || !area.description.trim()) return null;
    const image = this.question().images?.find(i => i.page === area.page);
    const { x, y, width, height } = area;
    if (!image || ![x, y, width, height].every(Number.isInteger)) return null;
    if (x < 0 || y < 0 || width <= 0 || height <= 0 || x + width > image.width || y + height > image.height) return null;
    return { image, description: area.description, box: [x, y, width, height].join(" ") };
  });

  private index(id: string) {
    return this.question().options.findIndex(option => option.id === id);
  }
}
