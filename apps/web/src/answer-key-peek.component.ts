import { Component, ElementRef, HostListener, computed, effect, input, output, viewChild } from "@angular/core";
import type { MarkChange } from "./answer-key-card.component";
import { AnswerKeyDiscursiveComponent } from "./answer-key-discursive.component";
import type { NotebookLeaf } from "./answer-key-notebook.component";
import { AnswerKeyQuestionComponent } from "./answer-key-question.component";
import { questionLabel, type Marks } from "./answer-key-2026";
import type { DiscursiveQuestion, ObjectiveQuestion } from "./answer-key-2026.types";

const TOTAL_LEAVES = 46;

/**
 * Painel rápido de resolução (<dialog> lateral no desktop, gaveta inferior no celular):
 * permite espiar enunciado, gabarito e comentário a partir da Folha ou do Cartão
 * sem deslocar a rolagem da página. Fecha com Esc ou clique fora e oferece salto
 * direto para abrir a mesma folha no Caderno comentado.
 */
@Component({
  selector: "app-answer-key-peek",
  imports: [AnswerKeyQuestionComponent, AnswerKeyDiscursiveComponent],
  templateUrl: "./answer-key-peek.component.html",
  styleUrl: "./answer-key-peek.component.css",
})
export class AnswerKeyPeekComponent {
  readonly leaf = input<NotebookLeaf | null>(null);
  readonly bookletCode = input.required<string>();
  readonly questions = input.required<readonly ObjectiveQuestion[]>();
  readonly discursive = input.required<DiscursiveQuestion>();
  readonly marks = input.required<Marks>();
  readonly crossReferenceFn = input.required<(q: ObjectiveQuestion) => string>();

  readonly closePeek = output<void>();
  readonly leafChange = output<NotebookLeaf>();
  readonly openInNotebook = output<NotebookLeaf>();
  readonly markChange = output<MarkChange>();

  private readonly dialogRef = viewChild<ElementRef<HTMLDialogElement>>("peekDialog");

  readonly sequence = computed<readonly NotebookLeaf[]>(() => {
    const list: NotebookLeaf[] = [];
    for (const q of this.questions()) {
      list.push({ kind: "objective", number: q.number });
      if (q.number === 15) list.push({ kind: "discursive" });
    }
    return list;
  });

  readonly currentIndex = computed(() => {
    const active = this.leaf();
    if (!active) return -1;
    return this.sequence().findIndex((item) => sameLeaf(item, active));
  });

  readonly currentQuestion = computed<ObjectiveQuestion | null>(() => {
    const active = this.leaf();
    if (!active || active.kind !== "objective") return null;
    return this.questions().find((q) => q.number === active.number) ?? null;
  });

  readonly prevLeaf = computed<NotebookLeaf | null>(() => {
    const idx = this.currentIndex();
    return idx > 0 ? this.sequence()[idx - 1] : null;
  });

  readonly nextLeaf = computed<NotebookLeaf | null>(() => {
    const idx = this.currentIndex();
    const seq = this.sequence();
    return idx >= 0 && idx < seq.length - 1 ? seq[idx + 1] : null;
  });

  readonly pageNumber = computed(() => {
    const active = this.leaf();
    if (!active) return 0;
    return active.kind === "discursive" ? 16 : active.number <= 15 ? active.number : active.number + 1;
  });

  readonly pageProgress = computed(() => this.pageNumber() / TOTAL_LEAVES);

  readonly pageLabel = computed(() => {
    const page = this.pageNumber();
    return page ? `Folha ${questionLabel(page)} de ${TOTAL_LEAVES}` : "";
  });

  readonly dialogTitleId = computed(() => {
    const active = this.leaf();
    if (!active) return "peek-title";
    return active.kind === "discursive" ? "peek-discursiva-title" : `peek-q-${questionLabel(active.number)}-title`;
  });

  constructor() {
    effect(() => {
      const active = this.leaf();
      const dialog = this.dialogRef()?.nativeElement;
      if (!dialog) return;
      if (active) {
        if (!dialog.open) dialog.showModal();
        const body = dialog.querySelector(".peek-body");
        if (body) body.scrollTop = 0;
      } else if (dialog.open) {
        dialog.close();
      }
    });
  }

  leafShortLabel(target: NotebookLeaf | null): string {
    if (!target) return "";
    return target.kind === "discursive" ? "Discursiva" : `Questão ${questionLabel(target.number)}`;
  }

  step(direction: "prev" | "next") {
    const target = direction === "prev" ? this.prevLeaf() : this.nextLeaf();
    if (target) this.leafChange.emit(target);
  }

  requestClose() {
    this.closePeek.emit();
  }

  onDialogClose() {
    if (this.leaf()) this.closePeek.emit();
  }

  onBackdropClick(event: MouseEvent) {
    const dialog = this.dialogRef()?.nativeElement;
    if (dialog && event.target === dialog) this.closePeek.emit();
  }

  openFull() {
    const active = this.leaf();
    if (active) this.openInNotebook.emit(active);
  }

  @HostListener("window:keydown", ["$event"])
  onKeydown(event: KeyboardEvent) {
    if (!this.dialogRef()?.nativeElement.open) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const active = document.activeElement as HTMLElement | null;
    if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA")) return;
    const target = event.key === "ArrowLeft" ? this.prevLeaf() : this.nextLeaf();
    if (!target) return;
    event.preventDefault();
    this.leafChange.emit(target);
  }
}

function sameLeaf(a: NotebookLeaf, b: NotebookLeaf): boolean {
  if (a.kind !== b.kind) return false;
  return a.kind === "discursive" || (b.kind === "objective" && a.number === b.number);
}
