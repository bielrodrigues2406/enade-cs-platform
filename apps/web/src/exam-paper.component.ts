import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, linkedSignal, output, signal } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type { AnswerMarks } from "./answer-marks";
import { PRINT_SCALE } from "./crop-layout.service";
import { printedSize } from "./crop-sheet";
import { locatesOptions, printedStrips, reflowedStrips } from "./exam-paper";
import type { Question } from "./main";
import { OptionNoteComponent } from "./option-note.component";
import type { PageLayout } from "./page-layout";
import { PaperOptionComponent } from "./paper-option.component";
import { PenMarkComponent, type Pen } from "./pen-mark.component";
import { PrintedBlocksComponent, type FigureTap } from "./printed-blocks.component";
import { READABLE, cropTap, rootSize, type CropImage, type CropTap } from "./question-crop.component";
import { optionLetter } from "./question-options";
import { ReadingPreferences } from "./reading-preferences";

/** Coluna impressa mais estreita que esta fração da folha é recomposta na largura toda. */
const FULL_WIDTH = 0.75;

/**
 * A questão na folha oficial, do enunciado à correção (ADR-024). Marcar,
 * riscar e corrigir acontecem sobre as alternativas impressas. Se o mapa não
 * localizou A–E, as mesmas ações ficam num cartão logo abaixo da folha.
 */
@Component({
  selector: "app-exam-paper",
  imports: [NgTemplateOutlet, OptionNoteComponent, PaperOptionComponent, PenMarkComponent, PrintedBlocksComponent],
  templateUrl: "./exam-paper.component.html",
  styleUrl: "./exam-paper.component.css",
  host: { "[class.printed]": "pages()[0].printed" },
})
export class ExamPaperComponent {
  readonly question = input.required<Question>();
  readonly layouts = input.required<PageLayout[]>();
  readonly marks = input.required<AnswerMarks>();
  readonly selected = input("");
  readonly answer = input<Question["answer"]>(null);
  readonly busy = input(false);
  /** Identificador da alternativa marcada. */
  readonly pick = output<string>();
  readonly zoomed = output<CropTap & { index: number }>();
  readonly failed = output<void>();
  /** Trecho da correção que deve aparecer na tela. */
  readonly reveal = output<HTMLElement>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly preferences = inject(ReadingPreferences).prefs;
  private readonly available = signal(innerWidth);

  readonly options = computed(() => this.question().options.map(({ id, text }, index) => ({ id, text, letter: optionLetter(index) })));
  readonly located = computed(() => locatesOptions(this.layouts(), this.options().length));
  readonly pages = computed(() => this.layouts().map((layout, index) => {
    const image = this.question().images![index];
    const printed = this.showsAsPrinted(layout);
    return {
      image, index, printed,
      source: `url("${image.url}")`,
      width: layout.width / printedSize(layout),
      size: printed ? printedSize(layout) / PRINT_SCALE : null,
      strips: printed ? printedStrips(layout) : reflowedStrips(layout),
    };
  }));

  private readonly chosen = computed(() => this.letterOf(this.answer()?.optionId ?? this.selected()));
  readonly key = computed(() => this.letterOf(this.answer()?.correctOptionId ?? ""));
  /** Abre só a marcada. Sem nota própria para ela, abre também a correta, que tem a explicação publicada. */
  private readonly opened = linkedSignal<ReadonlySet<string>>(() => {
    const answer = this.answer();
    if (!answer) return new Set();
    return new Set(answer.optionNotes?.byLetter[this.chosen()] ? [this.chosen()] : [this.chosen(), this.key()]);
  });

  /** No cartão, as notas abertas ficam sob as letras: a da marcada vem primeiro. */
  readonly openNotes = computed(() => {
    const letters = this.options().map(({ letter }) => letter).filter(letter => this.isOpen(letter));
    return letters.sort((a, b) => Number(b === this.chosen()) - Number(a === this.chosen()));
  });

  constructor() {
    const observer = new ResizeObserver(([{ contentRect: { width } }]) => {
      if (width) this.available.set(width);
    });
    afterNextRender(() => observer.observe(this.host));
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  option(letter: string) {
    return this.options().find(option => option.letter === letter)!;
  }

  pen(letter: string): Pen {
    const chosen = letter === this.chosen();
    if (!this.answer()) return { chosen, verdict: null };
    if (letter === this.key()) return { chosen, verdict: chosen ? "right" : "key" };
    return { chosen, verdict: chosen ? "wrong" : null };
  }

  /** Só a marcada, a correta e as que têm nota abrem a folha. */
  noteId(letter: string): string | null {
    const opens = letter === this.chosen() || letter === this.key() || !!this.answer()?.optionNotes?.byLetter[letter];
    return this.answer() && opens ? "nota-" + letter : null;
  }

  isOpen(letter: string) {
    return this.opened().has(letter);
  }

  toggle(letter: string) {
    const letters = new Set(this.opened());
    if (!letters.delete(letter)) letters.add(letter);
    this.opened.set(letters);
  }

  showKey() {
    this.opened.update(letters => new Set(letters).add(this.key()));
    // A nota pode ter acabado de abrir: espere a folha se redesenhar.
    requestAnimationFrame(() => this.reveal.emit(this.host.querySelector<HTMLElement>(".reason")!));
  }

  zoom(tap: FigureTap, image: CropImage, index: number) {
    this.zoomed.emit({ ...cropTap(tap, image), index });
  }

  alt(index: number) {
    const { provenance } = this.question();
    const parts = this.layouts().length;
    return `Questão ${provenance?.questionNumber ?? ""}${parts > 1 ? `, parte ${index + 1} de ${parts}` : ""}. O texto está em “Ler em texto”.`;
  }

  private letterOf(id: string) {
    return this.options().find(option => option.id === id)?.letter ?? "";
  }

  /** Como impressa quando a letra continua legível e a coluna ocupa a folha. */
  private showsAsPrinted(layout: PageLayout) {
    if (!this.preferences().fit) return true;
    const natural = layout.width / PRINT_SCALE;
    const shown = Math.min(this.available(), natural);
    return printedSize(layout) * shown / layout.width >= rootSize() * READABLE && natural >= this.available() * FULL_WIDTH;
  }
}
