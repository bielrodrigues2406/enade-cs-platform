import { EliminationComponent } from "./elimination.component";
import { QuestionGesturesDirective, type LetterKey } from "./question-gestures.directive";
import { AnswerMarks } from "./answer-marks";
import { NgTemplateOutlet } from "@angular/common";
import { SavedQuestions } from "./saved-questions";
import { Component, ElementRef, afterNextRender, afterRenderEffect, computed, inject, input, model, output, signal, viewChild } from "@angular/core";
import type { Question } from "./main";
import { questionEndpoint, type PublicQuestion } from "./public-pages";
import { requestJson } from "./api-request";
import { QuestionContentComponent } from "./question-content.component";
import { AnswerReflectionComponent } from "./answer-reflection.component";
import { QuestionConceptsComponent } from "./question-concepts.component";
import { PublicQuestionComponent } from "./public-question.component";
import { CorrectionComponent } from "./correction.component";
import { optionLetter, hasOptionText } from "./question-options";

@Component({
  selector: "app-study-reader",
  imports: [EliminationComponent, QuestionGesturesDirective, NgTemplateOutlet, QuestionContentComponent, AnswerReflectionComponent, QuestionConceptsComponent, PublicQuestionComponent, CorrectionComponent],
  templateUrl: "./study-reader.component.html",
  styleUrl: "./study-reader.component.css",
})
export class StudyReaderComponent {
  readonly saved = inject(SavedQuestions);
  readonly question = input.required<Question>();
  readonly context = input<PublicQuestion | null>(null);
  readonly position = input<{ index: number; total: number } | null>();
  readonly currentVersion = input<string | null>();
  readonly review = input(false);
  readonly discipline = input("");
  readonly editing = input(false);
  readonly saving = input(false);
  readonly loading = input(false);
  readonly nextTitle = input<string>();
  readonly error = input("");
  readonly marks = input.required<AnswerMarks>();
  readonly previous = input(false);
  readonly retreat = output<void>();
  readonly selected = model("");

  choose(id: string) {
    this.marks().choose(id);
    this.selected.set(id);
  }

  shortcut({ index, strike }: LetterKey) {
    const option = this.question().options[index];
    if (!option || this.answer()) return;
    const marks = this.marks();
    if (strike || marks.active()) {
      if (option.id !== this.selected()) marks.toggle(option.id);
    } else {
      this.choose(option.id);
      this.confirm()?.nativeElement.focus({ preventScroll: true });
    }
  }

  enter() {
    if (this.answer()) this.dock().nativeElement.querySelector("button")?.click();
    else if (!this.marks().active()) this.confirm()?.nativeElement.click();
  }

  readonly selectedLetter = computed(() => {
    const index = this.question().options.findIndex(option => option.id === this.selected());
    return index < 0 ? "" : optionLetter(index);
  });
  readonly confirmAnswer = output<void>();
  readonly finish = output<void>();
  readonly canFinish = input(false);
  readonly exitReader = output<void>();
  readonly advance = output<void>();
  readonly reopen = output<void>();
  readonly shown = output<void>();
  readonly navigate = output<string>();
  readonly library = output<string>();
  readonly reflection = output<{ dirty: boolean; saving: boolean }>();
  readonly letter = optionLetter;
  readonly text = computed(() => hasOptionText(this.question()));
  readonly answer = computed(() => this.editing() ? null : this.question().answer);
  readonly segments = computed(() => {
    const count = this.position()?.total || 1;
    return Array.from({length: count <= 12 ? count : 1});
  });
  readonly backLabel = computed(() => this.discipline() ? "Voltar para " + this.discipline() : this.context() ? "Voltar à prova" : this.review() ? "Voltar ao caderno de erros" : "Voltar ao banco");
  readonly title = computed(() => {
    const q = this.question();
    return q.provenance ? "Questão " + q.provenance.questionNumber : q.title;
  });
  private readonly page = viewChild.required<ElementRef<HTMLElement>>("page");
  private readonly dock = viewChild.required<ElementRef<HTMLElement>>("dock");
  readonly dockHeight = signal(0);
  private readonly confirm = viewChild<ElementRef<HTMLButtonElement>>("confirm");

  constructor() {
    afterNextRender(() => this.shown.emit());
    afterRenderEffect(cleanup => {
      const page = this.context();
      const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
      if (!page?.next || !this.question().images?.length || connection?.saveData) return;
      const url = questionEndpoint(page.track.id, page.edition.segment, page.next.number);
      const controller = new AbortController();
      const timer = setTimeout(() => {
        if (!document.hidden) void warmOriginal(url, controller.signal);
      }, 900);
      cleanup(() => { clearTimeout(timer); controller.abort(); });
    });
    // A ação precede os links da prova na ordem de Tab. Reserve sua altura real
    // fora da rolagem, inclusive com texto ampliado ou área segura no celular.
    afterRenderEffect(cleanup => {
      const dock = this.dock().nativeElement;
      const measure = () => this.dockHeight.set(dock.offsetHeight);
      const observer = new ResizeObserver(measure);
      observer.observe(dock);
      measure();
      cleanup(() => observer.disconnect());
    });
    afterRenderEffect(onCleanup => {
      const page = this.page().nativeElement;
      const correction = this.answer();
      const changing = this.editing();
      const failure = this.error();
      const target = failure ? "[role=alert]" : changing ? "input" : correction ? ".verdict" : "h1";
      const focus = changing && !failure ? page.querySelector<HTMLElement>("input:checked") : null;
      page.scrollTop = 0;
      const element = focus ?? page.querySelector<HTMLElement>(target);
      // Deixe o navegador publicar a nova árvore acessível antes de anunciar o
      // veredito. Preserve a navegação se a pessoa já tiver movido o foco.
      const before = document.activeElement;
      const focusTarget = () => {
        if (document.activeElement === before) element?.focus({ preventScroll: !changing && !failure });
      };
      if (correction && !failure) {
        const timer = setTimeout(focusTarget, 180);
        onCleanup(() => clearTimeout(timer));
      } else {
        const frame = requestAnimationFrame(focusTarget);
        onCleanup(() => cancelAnimationFrame(frame));
      }
    });
  }

  navigateCorrection(target: HTMLElement, start: boolean) {
    // scrollIntoView também deslocaria a página externa e esconderia a barra.
    const page = this.page().nativeElement;
    target.focus({ preventScroll: true });
    const padding = parseFloat(getComputedStyle(page).scrollPaddingTop) || 0;
    page.scrollTop = start ? 0 : page.scrollTop + target.getBoundingClientRect().top - page.getBoundingClientRect().top - padding;
  }

  submit(event: Event) {
    event.preventDefault();
    if (this.loading() || this.saving() || this.marks().active() || !this.selected() || this.answer()) return;
    if (event.currentTarget instanceof HTMLFormElement) event.currentTarget.closest("dialog")?.close();
    this.confirm()?.nativeElement.focus({ preventScroll: true });
    this.confirmAnswer.emit();
  }
}

// Só o primeiro recorte público. A resposta do estudante sempre vem da sessão atual.
async function warmOriginal(url: string, signal: AbortSignal) {
  try {
    const page = await requestJson<Pick<Question, "images">>(url, { signal, priority: "low" });
    const src = page.images?.[0]?.url;
    if (!src || signal.aborted) return;
    const image = new Image();
    image.fetchPriority = "low";
    image.src = src;
    await image.decode();
  } catch { /* Pré-carga opcional. O leitor trata falhas quando a questão é aberta. */ }
}
