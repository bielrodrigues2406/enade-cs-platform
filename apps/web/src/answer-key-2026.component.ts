import { lessMotion } from "./reading-preferences";
import { Component, Injector, afterNextRender, computed, inject, signal } from "@angular/core";
import { AnswerKeyCardComponent, type MarkChange } from "./answer-key-card.component";
import { AnswerKeyNotebookComponent, type NotebookFilter, type NotebookLeaf } from "./answer-key-notebook.component";
import { AnswerKeyPeekComponent } from "./answer-key-peek.component";
import { AnswerKeyTableComponent } from "./answer-key-table.component";
import {
  ANSWER_KEY_EXAM,
  BOOKLETS,
  DISCURSIVE_QUESTION,
  OFFICIAL_KEY,
  PART_LABEL,
  answerKeyLeafPath,
  areaBreakdown,
  bookletByCode,
  divergentQuestionIds,
  hasCaution,
  normalizeForSearch,
  otherBookletNumbers,
  questionLabel,
  scoreMarks,
  searchableText,
  type Booklet,
  type Marks,
} from "./answer-key-2026";
import { readMarks, writeMarks } from "./answer-key-2026.marks";
import type { ObjectiveQuestion } from "./answer-key-2026.types";

// Página pública do gabarito do ENADE 2026 (/gabarito-2026): letras do Inep e resolução comentada.
// Tudo vem de dados estáticos do pacote: não chama a API nem exige conta.
// Caderno (?caderno=3101) e folha aberta (?q=20 ou ?q=discursiva) ficam no endereço.
// Arquitetura A: mesa única de conferência no topo (Folha de gabarito | Marcar minha prova)
// com painel rápido de resolução sem perder a rolagem, seguida pelo Caderno comentado.

type CheckMode = "folha" | "cartao";

const BOOKLET_PARAM = "caderno";
const QUESTION_PARAM = "q";
const DEFAULT_LEAF: NotebookLeaf = { kind: "objective", number: 1 };
const bookletList = new Intl.ListFormat("pt-BR");

@Component({
  selector: "app-answer-key-2026",
  imports: [AnswerKeyCardComponent, AnswerKeyNotebookComponent, AnswerKeyPeekComponent, AnswerKeyTableComponent],
  templateUrl: "./answer-key-2026.component.html",
  styleUrl: "./answer-key-2026.component.css",
})
export class AnswerKey2026Component {
  readonly exam = ANSWER_KEY_EXAM;
  readonly official = OFFICIAL_KEY;
  readonly poolSize = new Set(BOOKLETS.flatMap((b) => b.ids)).size;
  readonly divergentCount = divergentQuestionIds(BOOKLETS).length;
  readonly booklets = BOOKLETS;
  readonly discursive = DISCURSIVE_QUESTION;
  readonly label = questionLabel;
  readonly partLabel = PART_LABEL;

  private readonly injector = inject(Injector);
  private readonly codes = new URLSearchParams(location.search).getAll(BOOKLET_PARAM);
  readonly booklet = signal<Booklet | undefined>(this.codes.length === 1 ? bookletByCode(this.codes[0]) : undefined);
  readonly invalidCode = this.codes.length > 0 && !this.booklet();
  readonly checkMode = signal<CheckMode>("folha");
  readonly activeLeaf = signal<NotebookLeaf>(leafFromAddress());
  /** Folha aberta no painel rápido (espiada a partir da Folha ou do Cartão, sem rolar a página). */
  readonly peekLeaf = signal<NotebookLeaf | null>(null);
  readonly questions = computed(() => this.booklet()?.questions ?? []);
  readonly general = computed(() => this.questions().filter((q) => q.part === "geral"));
  readonly specific = computed(() => this.questions().filter((q) => q.part === "especifico"));
  readonly cautionCount = computed(() => this.questions().filter(hasCaution).length);
  readonly areas = computed(() => areaBreakdown(this.specific()));
  readonly largestArea = computed(() => Math.max(...this.areas().map((a) => a.numbers.length)));
  /** Texto normalizado de cada questão do caderno, montado uma vez por caderno para a busca. */
  private readonly searchIndex = computed(() => new Map(this.questions().map((q) => [q.number, searchableText(q)])));

  readonly marks = signal<Marks>(this.booklet() ? readMarks(this.booklet()!.code) : {});
  readonly filter = signal<NotebookFilter>("todas");
  readonly query = signal("");
  readonly score = computed(() => scoreMarks(this.questions(), this.marks()));
  readonly rightShare = computed(() => this.score().right / this.questions().length);
  readonly wrongShare = computed(() => (this.score().answered - this.score().right) / this.questions().length);
  readonly activeQuestionNumber = computed(() => {
    const leaf = this.peekLeaf() ?? this.activeLeaf();
    return leaf.kind === "objective" ? leaf.number : null;
  });
  readonly activeDiscursive = computed(() => (this.peekLeaf() ?? this.activeLeaf()).kind === "discursive");
  private readonly answerByNumber = computed(() => new Map(this.questions().map((q) => [q.number, q.answer])));
  readonly visibleQuestions = computed(() => {
    const terms = normalizeForSearch(this.query()).split(/\s+/).filter(Boolean);
    const index = this.searchIndex();
    const marks = this.marks();
    const activeFilter = this.filter();
    return this.questions().filter((q) => matchesFilter(q, activeFilter, marks)
      && terms.every((term) => index.get(q.number)!.includes(term)));
  });

  questionStatus(number: number): "right" | "wrong" | null {
    const mark = this.marks()[number];
    if (!mark) return null;
    return mark === this.answerByNumber().get(number) ? "right" : "wrong";
  }

  areaPercent(count: number): number {
    const total = this.specific().length;
    return total ? Math.round((count / total) * 100) : 0;
  }

  /** "Também no 3104 (questão 21) e no 3105 (questão 16)", para cruzar com o caderno de um colega. */
  readonly crossReference = (question: ObjectiveQuestion): string => {
    const booklet = this.booklet();
    if (!booklet) return "";
    const matches = otherBookletNumbers(booklet, question.number);
    if (!matches.length) return `Só no caderno ${booklet.code}.`;
    return `Também ${bookletList.format(matches.map((m) => `no ${m.code} (questão ${questionLabel(m.number)})`))}.`;
  };

  selectBooklet(code: string) {
    const booklet = bookletByCode(code);
    if (!booklet || booklet === this.booklet()) return;
    const firstChoice = !this.booklet();
    this.booklet.set(booklet);
    this.marks.set(readMarks(code));
    this.filter.set("todas");
    this.query.set("");
    this.peekLeaf.set(null);
    if (!firstChoice) this.activeLeaf.set(DEFAULT_LEAF);
    writeAddress(code, this.activeLeaf());
    if (firstChoice) {
      afterNextRender(() => document.getElementById(`ak-tab-${code}`)?.focus(), { injector: this.injector });
    }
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

  setCheckMode(mode: CheckMode) {
    this.checkMode.set(mode);
  }

  openPeek(leaf: NotebookLeaf) {
    this.peekLeaf.set(leaf);
  }

  openFromPeek(leaf: NotebookLeaf) {
    this.peekLeaf.set(null);
    if (leaf.kind === "discursive") this.goToDiscursive();
    else this.goToQuestion(leaf.number);
  }

  setLeaf(leaf: NotebookLeaf, behavior: ScrollBehavior = "instant") {
    this.activeLeaf.set(leaf);
    const booklet = this.booklet();
    if (booklet) writeAddress(booklet.code, leaf);
    // Virar pelo rodapé começa no novo título. Só animamos a rolagem nos saltos de outra seção.
    const id = leaf.kind === "discursive" ? "discursiva-title" : `q-${questionLabel(leaf.number)}-title`;
    afterNextRender(() => this.scrollToAndFocus(id, behavior), { injector: this.injector });
  }

  setMark(change: MarkChange) {
    this.marks.update((marks) => {
      const next = { ...marks };
      if (change.letter === null) delete next[change.number];
      else next[change.number] = change.letter;
      return next;
    });
    const booklet = this.booklet();
    if (booklet) writeMarks(booklet.code, this.marks());
  }

  clearMarks() {
    this.marks.set({});
    const booklet = this.booklet();
    if (booklet) writeMarks(booklet.code, {});
    if (this.filter() === "erradas") this.filter.set("todas");
  }

  /** Abre a folha da questão no caderno paginado, rola até o título e move o foco. */
  goToQuestion(number: number) {
    const question = this.questions().find((q) => q.number === number);
    if (question && !this.visibleQuestions().includes(question)) {
      this.filter.set("todas");
      this.query.set("");
    }
    this.setLeaf({ kind: "objective", number }, "smooth");
  }

  goToDiscursive() {
    if (this.filter() !== "todas" || this.query()) {
      this.filter.set("todas");
      this.query.set("");
    }
    this.setLeaf({ kind: "discursive" }, "smooth");
  }

  goToSection(id: string) {
    this.scrollToAndFocus(id);
  }

  printSheet() {
    this.checkMode.set("folha");
    setTimeout(() => window.print(), 0);
  }

  private scrollToAndFocus(id: string, behavior: ScrollBehavior = "smooth") {
    const target = document.getElementById(id);
    if (!target) return;
    const reduced = lessMotion();
    target.scrollIntoView({ behavior: reduced ? "instant" : behavior, block: "start" });
    target.setAttribute("tabindex", "-1");
    // Sem preventScroll o navegador pularia de novo e cortaria a rolagem suave.
    target.focus({ preventScroll: true });
  }
}

function matchesFilter(question: ObjectiveQuestion, filter: NotebookFilter, marks: Marks): boolean {
  if (filter === "todas") return true;
  if (filter === "ressalva") return hasCaution(question);
  if (filter === "erradas") {
    const mark = marks[question.number];
    return !!mark && mark !== question.answer;
  }
  return question.part === filter;
}

/** Folha pedida no endereço (?q=20 ou ?q=discursiva); sem pedido válido, questão 01. */
function leafFromAddress(): NotebookLeaf {
  const raw = (new URLSearchParams(location.search).get(QUESTION_PARAM) ?? "").trim().toLowerCase();
  if (raw === "discursiva") return { kind: "discursive" };
  const num = Number(raw);
  if (Number.isInteger(num) && num >= 1 && num <= 45) return { kind: "objective", number: num };
  return DEFAULT_LEAF;
}

/** Atualiza apenas os parâmetros na URL, sem criar nova entrada no histórico. */
function writeAddress(code: string, leaf: NotebookLeaf) {
  history.replaceState(history.state, "", answerKeyLeafPath(location.pathname, location.search, code, leaf));
}
