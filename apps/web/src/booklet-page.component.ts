import { Component, computed, input, output } from "@angular/core";
import { writingOn, zonesOn, type Booklet, type BookletQuestion, type Box, type ExamMark } from "./booklet";
import { questionNumber } from "./landing-collection";
import { PenMarkComponent } from "./pen-mark.component";

export type QuestionClick = { event: MouseEvent; question: BookletQuestion };

/** Uma página impressa, com o que a pessoa já escreveu nela. */
@Component({
  selector: "app-booklet-page",
  imports: [PenMarkComponent],
  templateUrl: "./booklet-page.component.html",
  styleUrl: "./booklet-page.component.css",
})
export class BookletPageComponent {
  readonly booklet = input.required<Booklet>();
  /** null é o verso em branco. */
  readonly page = input.required<number | null>();
  readonly marks = input.required<ReadonlyMap<number, ExamMark>>();
  /** Só a página parada leva às questões. */
  readonly linked = input(false);
  readonly pick = output<QuestionClick>();

  readonly source = computed(() => this.booklet().pages[(this.page() ?? 0) - 1]);
  readonly writing = computed(() => writingOn(this.booklet().questions, this.marks(), this.page() ?? 0));
  readonly zones = computed(() => this.linked() ? zonesOn(this.booklet().questions, this.page() ?? 0) : []);

  readonly questionNumber = questionNumber;
  readonly percent = (value: number) => `${value * 100}%`;
  readonly edges = ([left, top, width, height]: Box) =>
    ({ left: this.percent(left), top: this.percent(top), width: this.percent(width), height: this.percent(height) });

  label({ number, subject }: BookletQuestion): string {
    const mark = this.marks().get(number);
    const state = mark ? (mark.letter === mark.answer ? ", você acertou" : ", você errou") : "";
    return `Questão ${questionNumber(number)}, ${subject}${state}`;
  }
}
