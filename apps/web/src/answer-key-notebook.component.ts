import { NgTemplateOutlet } from "@angular/common";
import { Component, DestroyRef, ElementRef, HostListener, computed, inject, input, output, signal, viewChild } from "@angular/core";
import type { MarkChange } from "./answer-key-card.component";
import { AnswerKeyDiscursiveComponent } from "./answer-key-discursive.component";
import { AnswerKeyQuestionComponent } from "./answer-key-question.component";
import { PART_LABEL, answerKeyLeafPath, hasCaution, questionLabel, type Marks, type NotebookLeaf } from "./answer-key-2026";
import type { DiscursiveQuestion, ExamPart, ObjectiveQuestion } from "./answer-key-2026.types";

export type { NotebookLeaf };

export type NotebookFilter = "todas" | ExamPart | "ressalva" | "erradas";

type FilterOption = { id: NotebookFilter; label: string };

const BASE_FILTERS: readonly FilterOption[] = [
  { id: "todas", label: "Todas" },
  { id: "geral", label: PART_LABEL.geral },
  { id: "especifico", label: PART_LABEL.especifico },
  { id: "ressalva", label: "Com ressalva" },
];

const TOTAL_LEAVES = 46;

/**
 * Caderno comentado paginado: exibe uma folha por vez com índice lateral
 * (desktop), gaveta de índice (mobile), modo duas páginas em telas largas,
 * busca/filtros, revisão sem spoiler e virada por teclado (← / →).
 */
@Component({
  selector: "app-answer-key-notebook",
  imports: [NgTemplateOutlet, AnswerKeyQuestionComponent, AnswerKeyDiscursiveComponent],
  templateUrl: "./answer-key-notebook.component.html",
  styleUrl: "./answer-key-notebook.component.css",
})
export class AnswerKeyNotebookComponent {
  readonly bookletCode = input.required<string>();
  readonly questions = input.required<readonly ObjectiveQuestion[]>();
  readonly visibleQuestions = input.required<readonly ObjectiveQuestion[]>();
  readonly discursive = input.required<DiscursiveQuestion>();
  readonly marks = input.required<Marks>();
  readonly filter = input.required<NotebookFilter>();
  readonly query = input.required<string>();
  readonly activeLeaf = input.required<NotebookLeaf>();
  readonly crossReferenceFn = input.required<(q: ObjectiveQuestion) => string>();

  readonly filterChange = output<NotebookFilter>();
  readonly queryChange = output<string>();
  readonly leafChange = output<NotebookLeaf>();
  readonly markChange = output<MarkChange>();

  readonly hideKey = signal(false);
  readonly spread = signal(false);
  readonly turnDirection = signal<"next" | "prev" | null>(null);
  readonly copied = signal(false);

  private readonly drawerRef = viewChild<ElementRef<HTMLDialogElement>>("indexDrawer");
  private copiedTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.copiedTimer) clearTimeout(this.copiedTimer);
    });
  }

  readonly generalQuestions = computed(() => this.questions().slice(0, 15));
  readonly specificQuestions = computed(() => this.questions().slice(15));
  readonly wrongCount = computed(() =>
    this.questions().filter((q) => {
      const mark = this.marks()[q.number];
      return !!mark && mark !== q.answer;
    }).length);
  readonly filters = computed<readonly FilterOption[]>(() => {
    const wrong = this.wrongCount();
    if (!wrong && this.filter() !== "erradas") return BASE_FILTERS;
    return [...BASE_FILTERS, { id: "erradas", label: `Erradas (${wrong})` }];
  });

  readonly isFiltered = computed(() => this.filter() !== "todas" || this.query().trim().length > 0);
  readonly visibleSet = computed(() => new Set(this.visibleQuestions().map((q) => q.number)));

  /** Sequência de folhas navegáveis por Anterior / Próxima. */
  readonly sequence = computed<readonly NotebookLeaf[]>(() => {
    if (this.isFiltered()) {
      return this.visibleQuestions().map((q): NotebookLeaf => ({ kind: "objective", number: q.number }));
    }
    const leaves: NotebookLeaf[] = [];
    for (const q of this.questions()) {
      leaves.push({ kind: "objective", number: q.number });
      if (q.number === 15) leaves.push({ kind: "discursive" });
    }
    return leaves;
  });

  /** Folha efetivamente exibida: se o filtro esconde a atual, cai no primeiro resultado. */
  readonly currentLeaf = computed<NotebookLeaf | null>(() => {
    const seq = this.sequence();
    if (!seq.length) return null;
    const requested = this.activeLeaf();
    const match = seq.find((item) => sameLeaf(item, requested));
    return match ?? seq[0];
  });

  readonly currentIndex = computed(() => {
    const current = this.currentLeaf();
    if (!current) return -1;
    return this.sequence().findIndex((item) => sameLeaf(item, current));
  });

  readonly currentQuestion = computed<ObjectiveQuestion | null>(() => {
    const leaf = this.currentLeaf();
    if (!leaf || leaf.kind !== "objective") return null;
    return this.questions().find((q) => q.number === leaf.number) ?? null;
  });

  readonly prevLeaf = computed<NotebookLeaf | null>(() => {
    const index = this.currentIndex();
    return index > 0 ? this.sequence()[index - 1] : null;
  });

  readonly nextLeaf = computed<NotebookLeaf | null>(() => {
    const index = this.currentIndex();
    const seq = this.sequence();
    return index >= 0 && index < seq.length - 1 ? seq[index + 1] : null;
  });

  readonly pageNumber = computed(() => {
    const leaf = this.currentLeaf();
    if (!leaf) return 0;
    return leaf.kind === "discursive" ? 16 : leaf.number <= 15 ? leaf.number : leaf.number + 1;
  });

  readonly pageProgress = computed(() => this.pageNumber() / TOTAL_LEAVES);

  readonly pageLabel = computed(() => {
    const page = this.pageNumber();
    return page ? `Folha ${questionLabel(page)} de ${TOTAL_LEAVES}` : "";
  });

  readonly activeTopic = computed(() => {
    const leaf = this.currentLeaf();
    if (!leaf) return "";
    if (leaf.kind === "discursive") return `Discursiva · ${this.discursive().area}`;
    const q = this.currentQuestion();
    return q ? `Q${questionLabel(q.number)} · ${q.topic}` : "";
  });

  readonly mobileLeafTitle = computed(() => {
    const leaf = this.currentLeaf();
    if (!leaf) return "Sem resultados";
    return leaf.kind === "discursive" ? "Discursiva" : `Questão ${questionLabel(leaf.number)}`;
  });

  readonly label = questionLabel;
  readonly hasCaution = hasCaution;

  leafShortLabel(leaf: NotebookLeaf | null): string {
    if (!leaf) return "";
    return leaf.kind === "discursive" ? "Discursiva" : `Questão ${questionLabel(leaf.number)}`;
  }

  itemStatus(q: ObjectiveQuestion): "right" | "wrong" | null {
    const mark = this.marks()[q.number];
    if (!mark) return null;
    return mark === q.answer ? "right" : "wrong";
  }

  isCurrentObjective(number: number): boolean {
    const current = this.currentLeaf();
    return !!current && current.kind === "objective" && current.number === number;
  }

  isCurrentDiscursive(): boolean {
    return this.currentLeaf()?.kind === "discursive";
  }

  onSearch(event: Event) {
    this.queryChange.emit((event.target as HTMLInputElement).value);
  }

  clearSearchAndFilters() {
    this.filterChange.emit("todas");
    this.queryChange.emit("");
  }

  pickFromIndex(leaf: NotebookLeaf) {
    // Se a folha escolhida estava fora do recorte ativo, limpa o filtro antes de abrir.
    const hiddenByFilter = this.isFiltered()
      && (leaf.kind === "discursive" || !this.visibleSet().has(leaf.number));
    if (hiddenByFilter) this.clearSearchAndFilters();
    this.turnDirection.set(null);
    this.leafChange.emit(leaf);
    this.closeDrawer();
  }

  step(direction: "prev" | "next") {
    const target = direction === "prev" ? this.prevLeaf() : this.nextLeaf();
    if (!target) return;
    this.turnDirection.set(direction);
    this.leafChange.emit(target);
  }

  toggleHideKey(event: Event) {
    this.hideKey.set((event.target as HTMLInputElement).checked);
  }

  toggleSpread() {
    this.spread.update((v) => !v);
  }

  openDrawer() {
    const dialog = this.drawerRef()?.nativeElement;
    if (dialog && !dialog.open) dialog.showModal();
  }

  closeDrawer() {
    const dialog = this.drawerRef()?.nativeElement;
    if (dialog?.open) dialog.close();
  }

  onDrawerBackdropClick(event: MouseEvent) {
    const dialog = this.drawerRef()?.nativeElement;
    if (dialog && event.target === dialog) dialog.close();
  }

  async copyLeafLink() {
    const leaf = this.currentLeaf();
    if (!leaf) return;
    const targetUrl = new URL(
      answerKeyLeafPath(location.pathname, location.search, this.bookletCode(), leaf),
      location.origin,
    ).toString();
    try {
      await navigator.clipboard.writeText(targetUrl);
      this.copied.set(true);
      if (this.copiedTimer) clearTimeout(this.copiedTimer);
      this.copiedTimer = setTimeout(() => this.copied.set(false), 2200);
    } catch {
      // Área de transferência indisponível: o endereço na barra já está atualizado.
    }
  }

  /** Setas ← e → viram a folha quando o foco não está em campo de texto, aba ou rádio. */
  @HostListener("window:keydown", ["$event"])
  onKeydown(event: KeyboardEvent) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const active = document.activeElement as HTMLElement | null;
    if (active) {
      const tag = active.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (active.getAttribute("role") === "tab" || active.isContentEditable) return;
    }
    if (document.querySelector("dialog[open]")) return;
    const target = event.key === "ArrowLeft" ? this.prevLeaf() : this.nextLeaf();
    if (!target) return;
    event.preventDefault();
    this.step(event.key === "ArrowLeft" ? "prev" : "next");
  }
}

function sameLeaf(a: NotebookLeaf, b: NotebookLeaf): boolean {
  if (a.kind !== b.kind) return false;
  return a.kind === "discursive" || (b.kind === "objective" && a.number === b.number);
}
