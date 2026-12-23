import { ReadingChoiceComponent } from "./reading-choice.component";
import { ReadingLayout } from "./question-reading";
import { EliminationComponent } from "./elimination.component";
import { QuestionGesturesDirective, type LetterKey } from "./question-gestures.directive";
import { AnswerMarks } from "./answer-marks";
import { NgTemplateOutlet } from "@angular/common";
import { SavedQuestions } from "./saved-questions";
import { Component, ElementRef, HostListener, afterNextRender, afterRenderEffect, computed, effect, inject, input, model, output, signal, viewChild } from "@angular/core";
import type { Question } from "./main";
import { PublicQuestionLoader } from "./public-question-loader.service";
import type { PublicQuestion } from "./public-pages";
import { QuestionContentComponent } from "./question-content.component";
import { AnswerReflectionComponent } from "./answer-reflection.component";
import { QuestionConceptsComponent } from "./question-concepts.component";
import { PublicQuestionComponent } from "./public-question.component";
import { CorrectionComponent } from "./correction.component";
import { ExamPaperComponent } from "./exam-paper.component";
import { PageMapService } from "./page-map.service";
import { lessMotion } from "./reading-preferences";
import { optionLetter, hasOptionText } from "./question-options";

/** Folga entre o trecho mostrado e a borda da área de leitura. */
const MARGIN = 20;

@Component({
  selector: "app-study-reader",
  imports: [ReadingChoiceComponent, EliminationComponent, QuestionGesturesDirective, NgTemplateOutlet, QuestionContentComponent, AnswerReflectionComponent, QuestionConceptsComponent, PublicQuestionComponent, CorrectionComponent, ExamPaperComponent],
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
  private readonly loader = inject(PublicQuestionLoader);
  readonly opening = computed(() => this.loading() && (!this.context() || this.loader.waiting()));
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
  private readonly layout = inject(ReadingLayout);
  readonly inline = computed(() => this.layout.inline(this.question()));
  private readonly maps = inject(PageMapService);
  /** Questão cuja imagem não carregou na folha: volta à tela anterior, que tem o aviso e o PDF. */
  readonly unreadable = signal("");
  /** Mapa dos recortes. Sem ele, a questão aparece como antes da Mesa de prova (ADR-024). */
  readonly paper = computed(() => {
    const { id, images } = this.question();
    return id === this.unreadable() ? null : this.maps.of(images) ?? null;
  });
  readonly content = viewChild(QuestionContentComponent);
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
  /** Última questão exibida sem resposta: distingue responder agora de reabrir uma questão respondida. */
  private unanswered = "";
  private readonly page = viewChild.required<ElementRef<HTMLElement>>("page");
  private readonly dock = viewChild.required<ElementRef<HTMLElement>>("dock");
  readonly dockHeight = signal(0);
  private readonly confirm = viewChild<ElementRef<HTMLButtonElement>>("confirm");

  @HostListener("window:blur", ["$event"])
  @HostListener("window:focus", ["$event"])
  @HostListener("document:visibilitychange", ["$event"])
  onTabChange(event: Event) {
    if (event.type === "blur" || document.hidden) this.loader.discardNext();
    else this.preparePreview();
  }

  private preparePreview() {
    const page = this.context();
    if (page && !this.loading() && document.hasFocus()) this.loader.prepareNext(page, !!this.answer());
  }

  constructor() {
    afterNextRender(() => this.shown.emit());
    effect(() => void this.maps.load(this.question().images ?? []));
    afterRenderEffect(() => this.preparePreview());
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
      // Na folha, a correção aparece onde a pessoa marcou: a página não volta ao começo.
      const inPlace = !!this.paper() && !!correction && !failure && this.unanswered === this.question().id;
      if (!correction) this.unanswered = this.question().id;
      const target = failure ? "[role=alert]" : changing ? "input" : correction ? ".verdict" : "h1";
      const focus = changing && !failure ? page.querySelector<HTMLElement>("input:checked") : null;
      if (!inPlace) page.scrollTop = 0;
      const element = focus ?? page.querySelector<HTMLElement>(target);
      // Deixe o navegador publicar a nova árvore acessível antes de anunciar o
      // veredito. Preserve a navegação se a pessoa já tiver movido o foco.
      const before = document.activeElement;
      const focusTarget = () => {
        if (document.activeElement === before) element?.focus({ preventScroll: !changing && !failure });
        if (inPlace && element) this.showNote(element);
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

  reveal(target: HTMLElement) {
    target.focus({ preventScroll: true });
    this.showNote(target);
  }

  /** Rola o mínimo para a alternativa e a nota dela aparecerem acima do botão; se não couberem, começa pela alternativa. */
  private showNote(target: HTMLElement) {
    const note = target.closest("app-option-note") ?? target;
    const start = note.previousElementSibling ?? note;
    const page = this.page().nativeElement.getBoundingClientRect();
    const above = start.getBoundingClientRect().top - page.top - MARGIN;
    const below = note.getBoundingClientRect().bottom - page.bottom + MARGIN;
    const distance = below > 0 ? Math.min(above, below) : Math.min(0, above);
    this.page().nativeElement.scrollBy({ top: distance, behavior: lessMotion() ? "instant" : "smooth" });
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
