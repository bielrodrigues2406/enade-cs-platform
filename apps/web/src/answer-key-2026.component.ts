import { Component, computed, signal } from "@angular/core";
import { MascotComponent } from "./mascot.component";
import { AnswerKeyCardComponent, type MarkChange } from "./answer-key-card.component";
import { AnswerKeyDiscursiveComponent } from "./answer-key-discursive.component";
import { AnswerKeyQuestionComponent } from "./answer-key-question.component";
import { AnswerKeyTableComponent } from "./answer-key-table.component";
import {
  ANSWER_KEY_EXAM,
  BOOKLETS,
  DEFAULT_BOOKLET,
  DISCURSIVE_QUESTION,
  PART_LABEL,
  areaBreakdown,
  bookletByCode,
  normalizeForSearch,
  otherBookletNumbers,
  questionLabel,
  scoreMarks,
  searchableText,
  type Booklet,
  type Marks,
} from "./answer-key-2026";
import { readMarks, writeMarks } from "./answer-key-2026.marks";
import type { ExamPart, ObjectiveQuestion } from "./answer-key-2026.types";

// Página pública do gabarito extraoficial do ENADE 2026 (/gabarito-2026).
// Tudo vem de dados estáticos do pacote: não chama a API nem exige conta.
// O caderno aberto fica no endereço (?caderno=3104) para o link ser compartilhável.

type Filter = "todas" | ExamPart | "ressalva";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "geral", label: PART_LABEL.geral },
  { id: "especifico", label: PART_LABEL.especifico },
  { id: "ressalva", label: "Com ressalva" },
];
const BOOKLET_PARAM = "caderno";
const bookletList = new Intl.ListFormat("pt-BR");

@Component({
  selector: "app-answer-key-2026",
  imports: [MascotComponent, AnswerKeyCardComponent, AnswerKeyQuestionComponent, AnswerKeyDiscursiveComponent, AnswerKeyTableComponent],
  templateUrl: "./answer-key-2026.component.html",
  styleUrl: "./answer-key-2026.component.css",
})
export class AnswerKey2026Component {
  readonly exam = ANSWER_KEY_EXAM;
  readonly booklets = BOOKLETS;
  readonly bookletCodes = bookletList.format(BOOKLETS.map((b) => b.code));
  readonly discursive = DISCURSIVE_QUESTION;
  readonly filters = FILTERS;
  readonly label = questionLabel;
  readonly partLabel = PART_LABEL;

  readonly booklet = signal<Booklet>(bookletFromAddress());
  readonly questions = computed(() => this.booklet().questions);
  readonly general = computed(() => this.questions().filter((q) => q.part === "geral"));
  readonly specific = computed(() => this.questions().filter((q) => q.part === "especifico"));
  readonly cautionCount = computed(() => this.questions().filter((q) => q.confidence === "media").length);
  readonly areas = computed(() => areaBreakdown(this.specific())
    .map((row) => ({ ...row, numbersLabel: row.numbers.map(questionLabel).join(", ") })));
  readonly largestArea = computed(() => Math.max(...this.areas().map((a) => a.numbers.length)));
  /** Texto normalizado de cada questão do caderno, montado uma vez por caderno para a busca. */
  private readonly searchIndex = computed(() => new Map(this.questions().map((q) => [q.number, searchableText(q)])));

  readonly marks = signal<Marks>(readMarks(this.booklet().code));
  readonly filter = signal<Filter>("todas");
  readonly query = signal("");
  readonly score = computed(() => scoreMarks(this.questions(), this.marks()));
  readonly visibleQuestions = computed(() => {
    const terms = normalizeForSearch(this.query()).split(/\s+/).filter(Boolean);
    const index = this.searchIndex();
    return this.questions().filter((q) => matchesFilter(q, this.filter())
      && terms.every((term) => index.get(q.number)!.includes(term)));
  });

  /** "Também no 3104 (21) e no 3105 (16)", para quem confere com o caderno de um colega. */
  crossReference(question: ObjectiveQuestion): string {
    const matches = otherBookletNumbers(this.booklet(), question.number);
    if (!matches.length) return `Só no caderno ${this.booklet().code}.`;
    return `Também ${bookletList.format(matches.map((m) => `no ${m.code} (questão ${questionLabel(m.number)})`))}.`;
  }

  selectBooklet(code: string) {
    const booklet = bookletByCode(code);
    if (!booklet || booklet === this.booklet()) return;
    this.booklet.set(booklet);
    this.marks.set(readMarks(code));
    this.filter.set("todas");
    this.query.set("");
    writeBookletToAddress(code);
  }

  /** Abas no padrão WAI: setas, Home e End movem o foco e já abrem o caderno. */
  bookletKeydown(event: KeyboardEvent, index: number) {
    const last = BOOKLETS.length - 1;
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const target = next < 0 ? last : next > last ? 0 : next;
    this.selectBooklet(BOOKLETS[target].code);
    document.getElementById(`ak-tab-${BOOKLETS[target].code}`)?.focus();
  }

  search(event: Event) {
    this.query.set((event.target as HTMLInputElement).value);
  }

  setMark(change: MarkChange) {
    this.marks.update((marks) => ({ ...marks, [change.number]: change.letter }));
    writeMarks(this.booklet().code, this.marks());
  }

  clearMarks() {
    this.marks.set({});
    writeMarks(this.booklet().code, {});
  }

  /** Vai até a folha da questão; se o filtro a esconde, mostra todas antes. */
  goToQuestion(number: number) {
    const question = this.questions().find((q) => q.number === number);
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

/** Caderno pedido no endereço ou o caderno padrão (3103). */
function bookletFromAddress(): Booklet {
  const code = new URLSearchParams(location.search).get(BOOKLET_PARAM) ?? "";
  return bookletByCode(code) ?? DEFAULT_BOOKLET;
}

/** Troca só o parâmetro, sem nova entrada no histórico: a aba não é uma seção nova. */
function writeBookletToAddress(code: string) {
  const params = new URLSearchParams(location.search);
  if (code === DEFAULT_BOOKLET.code) params.delete(BOOKLET_PARAM);
  else params.set(BOOKLET_PARAM, code);
  const query = params.toString();
  history.replaceState(history.state, "", location.pathname + (query ? `?${query}` : ""));
}
