import { Component, computed, signal } from "@angular/core";
import { MascotComponent } from "./mascot.component";
import { AnswerKeyCardComponent, type MarkChange } from "./answer-key-card.component";
import { AnswerKeyDiscursiveComponent } from "./answer-key-discursive.component";
import { AnswerKeyQuestionComponent } from "./answer-key-question.component";
import {
  ANSWER_KEY_EXAM,
  DISCURSIVE_QUESTION,
  OBJECTIVE_QUESTIONS,
  PART_LABEL,
  areaBreakdown,
  normalizeForSearch,
  questionLabel,
  scoreMarks,
  searchableText,
  type Marks,
} from "./answer-key-2026";
import { readMarks, writeMarks } from "./answer-key-2026.marks";
import type { ExamPart, ObjectiveQuestion } from "./answer-key-2026.types";

// Página pública do gabarito extraoficial do ENADE 2026 (/gabarito-2026).
// Tudo vem de dados estáticos do pacote: não chama a API nem exige conta.

type Filter = "todas" | ExamPart | "ressalva";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "geral", label: PART_LABEL.geral },
  { id: "especifico", label: PART_LABEL.especifico },
  { id: "ressalva", label: "Com ressalva" },
];

@Component({
  selector: "app-answer-key-2026",
  imports: [MascotComponent, AnswerKeyCardComponent, AnswerKeyQuestionComponent, AnswerKeyDiscursiveComponent],
  templateUrl: "./answer-key-2026.component.html",
  styleUrl: "./answer-key-2026.component.css",
})
export class AnswerKey2026Component {
  readonly exam = ANSWER_KEY_EXAM;
  readonly questions = OBJECTIVE_QUESTIONS;
  readonly discursive = DISCURSIVE_QUESTION;
  readonly filters = FILTERS;
  readonly label = questionLabel;
  readonly partLabel = PART_LABEL;

  readonly general = this.questions.filter((q) => q.part === "geral");
  readonly specific = this.questions.filter((q) => q.part === "especifico");
  /** Formação Geral e componente específico, nesta ordem, para a grade do gabarito. */
  readonly groups = [this.general, this.specific];
  readonly cautionCount = this.questions.filter((q) => q.confidence === "media").length;
  readonly areas = areaBreakdown(this.specific).map((row) => ({ ...row, numbersLabel: row.numbers.map(questionLabel).join(", ") }));
  readonly largestArea = Math.max(...this.areas.map((a) => a.numbers.length));
  /** Texto normalizado de cada questão, montado uma vez para a busca. */
  private readonly searchIndex = new Map(this.questions.map((q) => [q.number, searchableText(q)]));

  readonly marks = signal<Marks>(readMarks());
  readonly filter = signal<Filter>("todas");
  readonly query = signal("");
  readonly score = computed(() => scoreMarks(this.questions, this.marks()));
  readonly visibleQuestions = computed(() => {
    const terms = normalizeForSearch(this.query()).split(/\s+/).filter(Boolean);
    return this.questions.filter((q) => matchesFilter(q, this.filter())
      && terms.every((term) => this.searchIndex.get(q.number)!.includes(term)));
  });

  search(event: Event) {
    this.query.set((event.target as HTMLInputElement).value);
  }

  setMark(change: MarkChange) {
    this.marks.update((marks) => ({ ...marks, [change.number]: change.letter }));
    writeMarks(this.marks());
  }

  clearMarks() {
    this.marks.set({});
    writeMarks({});
  }

  /** Vai até a folha da questão; se o filtro a esconde, mostra todas antes. */
  goToQuestion(number: number) {
    const question = this.questions.find((q) => q.number === number);
    if (question && !this.visibleQuestions().includes(question)) {
      this.filter.set("todas");
      this.query.set("");
    }
    // Espera o Angular desenhar a lista nova antes de rolar.
    setTimeout(() => this.scrollToAndFocus(`q-${questionLabel(number)}-title`), 0);
  }

  goToSection(id: string) {
    this.scrollToAndFocus(id);
  }

  private scrollToAndFocus(id: string) {
    const target = document.getElementById(id);
    if (!target) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "start" });
    target.setAttribute("tabindex", "-1");
    // Sem preventScroll o navegador pularia de novo e cortaria a rolagem suave.
    target.focus({ preventScroll: true });
  }
}

function matchesFilter(question: ObjectiveQuestion, filter: Filter): boolean {
  if (filter === "todas") return true;
  if (filter === "ressalva") return question.confidence === "media";
  return question.part === filter;
}
