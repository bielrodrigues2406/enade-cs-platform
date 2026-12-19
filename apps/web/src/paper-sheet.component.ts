import {
  Component, DestroyRef, ElementRef, Injector, OnInit, afterNextRender,
  computed, effect, inject, input, output, signal, viewChild,
} from "@angular/core";
import { requestJson } from "./api-request";
import { editionEndpoint, type PublicEdition } from "./public-pages";
import { questionNumber } from "./landing-collection";
import { SavedQuestions } from "./saved-questions";

type Item = { number: number; path: string; versionId: string; letters: string; answer: string };
type Sheet = { editionId: string; items: Item[] };

@Component({
  selector: "app-paper-sheet",
  templateUrl: "./paper-sheet.component.html",
  styleUrl: "./paper-sheet.component.css",
})
export class PaperSheetComponent implements OnInit {
  readonly edition = input.required<PublicEdition>();
  readonly visible = input.required<boolean>();
  readonly close = output<void>();
  readonly questionNumber = questionNumber;
  readonly items = signal<Item[]>([]);
  readonly block = signal(0);
  readonly blocks = computed(() => {
    // Numerar pelo original. Uma questão ausente nunca desloca a próxima dezena.
    const groups = new Map<number, Item[]>();
    for (const item of this.items()) {
      const key = Math.floor((item.number - 1) / 10);
      const group = groups.get(key) ?? [];
      group.push(item);
      groups.set(key, group);
    }
    return [...groups.values()];
  });
  readonly failed = signal(false);
  readonly checked = signal(false);
  readonly marks = signal<ReadonlyMap<string, string>>(new Map());
  readonly marked = computed(() => this.items().filter(item => this.marks().has(item.versionId)));
  readonly mistakes = computed(() => this.marked().filter(item => item.answer !== this.marks().get(item.versionId)));
  readonly saved = inject(SavedQuestions);
  readonly unsaved = computed(() => this.mistakes().map(item => item.versionId).filter(id => !this.saved.has(id)));
  readonly blanks = computed(() => this.items().length - this.marks().size);
  private readonly title = viewChild.required<ElementRef<HTMLElement>>("title");
  private readonly sheet = viewChild<ElementRef<HTMLElement>>("sheet");
  private readonly injector = inject(Injector);
  private readonly controller = new AbortController();

  constructor() {
    effect(() => {
      if (this.visible()) this.focusTitle();
    });
    inject(DestroyRef).onDestroy(() => this.controller.abort());
  }

  ngOnInit() {
    void this.load();
  }

  async load() {
    this.failed.set(false);
    const edition = this.edition();
    try {
      const path = editionEndpoint(edition.track.id, edition.segment);
      const sheet = await requestJson<Sheet>(path + "/answer-sheet", { signal: this.controller.signal });
      // Não conferir uma folha antiga contra a lista de outra edição.
      if (sheet.editionId !== edition.editionId || !sheet.items.length
        || sheet.items.length !== edition.questions.length
        || sheet.items.some((item, index) => item.path !== edition.questions[index].path)) {
        this.failed.set(true);
        return;
      }
      this.items.set(sheet.items);
    } catch {
      if (!this.controller.signal.aborted) this.failed.set(true);
    }
  }

  mark(item: Item, letter: string) {
    const marks = new Map(this.marks());
    if (marks.get(item.versionId) === letter) marks.delete(item.versionId);
    else marks.set(item.versionId, letter);
    this.marks.set(marks);
  }

  /** Digitar o cartão em sequência sem precisar tabular por todas as letras. */
  type(event: KeyboardEvent, item: Item) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const letter = event.key.toUpperCase();
    if (letter.length !== 1 || !item.letters.includes(letter)) return;
    event.preventDefault();
    this.marks.set(new Map(this.marks()).set(item.versionId, letter));
    const row = event.currentTarget as HTMLElement;
    if (row.nextElementSibling?.classList.contains("row")) {
      row.nextElementSibling.querySelector("button")?.focus();
    } else if (this.block() + 1 < this.blocks().length) {
      this.go(this.block() + 1);
    } else {
      this.sheet()?.nativeElement.querySelector<HTMLButtonElement>(".check")?.focus();
    }
  }

  go(index: number) {
    this.block.set(index);
    afterNextRender(() => {
      const first = this.sheet()?.nativeElement.querySelector<HTMLButtonElement>(".row button");
      first?.scrollIntoView({ block: "start" });
      first?.focus({ preventScroll: true });
    }, { injector: this.injector });
  }

  review(checked: boolean) {
    if (!this.marks().size) return;
    this.checked.set(checked);
    this.focusTitle();
  }

  private focusTitle() {
    afterNextRender(() => {
      if (!this.visible()) return;
      const heading = this.title().nativeElement;
      heading.scrollIntoView({ block: "start" });
      heading.focus({ preventScroll: true });
    }, { injector: this.injector });
  }
}
