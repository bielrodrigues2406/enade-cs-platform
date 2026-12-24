import { Component, DestroyRef, ElementRef, Injector, afterNextRender, afterRenderEffect, computed, inject, input, output, signal, viewChild } from "@angular/core";
import { requestJson } from "./api-request";
import { openingAt, pagesLabel, visiblePages, type Booklet, type ExamMark } from "./booklet";
import { BookletDesk, type BookletCover } from "./booklet-desk";
import { BookletLeafComponent } from "./booklet-leaf.component";
import { BookletPageComponent, type QuestionClick } from "./booklet-page.component";
import { BookletPages } from "./booklet-pages";
import { questionNumber } from "./landing-collection";
import { PageGrip } from "./page-grip";
import { isPlainClick } from "./public-pages";
import { lessMotion } from "./reading-preferences";

/** Duas páginas lado a lado só onde as duas ficam legíveis. */
const SPREAD = "(min-width: 800px) and (min-aspect-ratio: 1/1)";
/** Quanto a abertura espera a capa grande antes de seguir sem ela. */
const COVER_WAIT_MS = 500;

/** O caderno da prova aberto na tela: folhear as páginas impressas e entrar numa questão (ADR-025). */
@Component({
  selector: "app-booklet-reader",
  imports: [BookletPageComponent, BookletLeafComponent],
  templateUrl: "./booklet-reader.component.html",
  styleUrl: "./booklet-reader.component.css",
})
export class BookletReaderComponent {
  readonly booklet = input.required<BookletCover>();
  /** Questão em que o caderno abre. */
  readonly question = input<number | null>(null);
  /** A capa na página da prova, de onde o caderno sai. Sem ela, o caderno já aparece aberto. */
  readonly cover = input<HTMLElement | null>(null);
  /** Questão escolhida e a página de onde ela sai. */
  readonly solve = output<{ path: string; page: HTMLElement }>();
  /** Questão que ficou à vista: quem navega pode adiantá-la. */
  readonly look = output<number>();
  readonly closed = output<void>();
  readonly failed = output<void>();

  readonly pages = new BookletPages(lessMotion, () => this.prepare());
  readonly grip = new PageGrip(this.pages, () => this.pageWidth(), lessMotion);
  readonly marks = signal<ReadonlyMap<number, ExamMark>>(new Map());
  readonly label = computed(() => pagesLabel(this.pages.destination(), this.pages.total()));
  readonly visible = computed(() => {
    const shown = visiblePages(this.pages.destination());
    return this.pages.booklet()?.questions.filter(({ areas }) => areas.some(({ page }) => shown.includes(page))) ?? [];
  });
  readonly questionNumber = questionNumber;

  private readonly desk = inject(BookletDesk);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>("dialog");
  private readonly book = viewChild<ElementRef<HTMLElement>>("book");
  private readonly index = viewChild<ElementRef<HTMLElement>>("index");

  constructor() {
    this.followScreen();
    afterRenderEffect(() => {
      if (this.visible().length) this.centerIndex();
    });
  }

  private followScreen() {
    const query = matchMedia(SPREAD);
    const update = () => {
      this.pages.turn.finish();
      this.pages.spread.set(query.matches);
    };
    update();
    query.addEventListener("change", update);
    this.destroyRef.onDestroy(() => query.removeEventListener("change", update));
  }

  /** No celular o índice não cabe inteiro: a questão à vista fica no meio dele. */
  private centerIndex() {
    const list = this.index()?.nativeElement;
    const current = list?.querySelector<HTMLElement>("[aria-current]");
    if (list && current) list.scrollTo({ left: current.offsetLeft - list.offsetLeft - (list.clientWidth - current.offsetWidth) / 2 });
  }

  async ngOnInit() {
    void this.loadMarks();
    const booklet = await this.desk.load(this.booklet().source).catch(() => null);
    if (this.destroyRef.destroyed) return;
    if (!booklet) return this.failed.emit();
    this.pages.booklet.set(booklet);
    afterNextRender(() => void this.show(booklet), { injector: this.injector });
  }

  /** O caderno não espera as marcas. Se elas não chegarem, ele fica em branco. */
  private async loadMarks() {
    const path = encodeURIComponent(this.booklet().editionPath);
    const { marks } = await requestJson<{ marks: ExamMark[] }>(`/api/me/exams/marks?path=${path}`).catch(() => ({ marks: [] }));
    this.marks.set(new Map(marks.map((mark) => [mark.number, mark])));
  }

  /** Só depois de o caderno estar desenhado: a capa precisa de onde pousar. */
  private async show(booklet: Booklet) {
    const start = this.pageOf(this.question());
    const cover = this.cover();
    if (!cover || lessMotion() || !document.startViewTransition) {
      this.pages.place(start ?? 1);
      this.dialog().nativeElement.showModal();
      return;
    }
    await Promise.race([decoded(booklet.pages[0]), new Promise((resolve) => setTimeout(resolve, COVER_WAIT_MS))]);
    if (this.destroyRef.destroyed) return;
    await this.land(cover);
    this.pages.goTo(start ?? 2);
  }

  /** A capa sai da página da prova e pousa no centro da mesa. */
  private async land(cover: HTMLElement) {
    const book = this.book()!.nativeElement;
    cover.classList.add("opening-cover");
    const flight = document.startViewTransition(() => {
      cover.classList.remove("opening-cover");
      book.classList.add("opening-cover");
      this.dialog().nativeElement.showModal();
    });
    this.prepare();
    // Girar a tela cancela só o voo da capa.
    void flight.ready.catch(() => undefined);
    await flight.finished.catch(() => undefined);
    book.classList.remove("opening-cover");
  }

  private pageOf(number: number | null) {
    return this.pages.booklet()?.questions.find((question) => question.number === number)?.areas[0].page ?? null;
  }

  goToQuestion(number: number) {
    const page = this.pageOf(number);
    if (page) this.pages.goTo(page);
  }

  /** Adianta a questão à vista e as páginas vizinhas, para a folha não virar em branco. */
  private prepare() {
    const [question] = this.visible();
    if (question) this.look.emit(question.number);
    const near = [this.pages.previous(), this.pages.next()].filter((page) => page !== null)
      .flatMap((page) => visiblePages(openingAt(page, this.pages.total(), this.pages.spread())));
    for (const page of near) void decoded(this.pages.booklet()!.pages[page - 1]);
  }

  private pageWidth() {
    return this.book()!.nativeElement.offsetWidth / (this.pages.spread() ? 2 : 1);
  }

  key(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const actions: Record<string, () => void> = {
      ArrowRight: () => this.pages.step(1),
      ArrowLeft: () => this.pages.step(-1),
      Home: () => this.pages.goTo(1),
      End: () => this.pages.goTo(this.pages.total()),
    };
    if (!actions[event.key]) return;
    event.preventDefault();
    actions[event.key]();
  }

  /** Fora das questões, tocar num lado do caderno vira a folha daquele lado. */
  tap(event: MouseEvent) {
    if (this.grip.dragged || (event.target as Element).closest("a")) return;
    const { left, width } = this.book()!.nativeElement.getBoundingClientRect();
    this.pages.step(event.clientX > left + width / 2 ? 1 : -1);
  }

  open({ event, question }: QuestionClick) {
    if (!this.grip.dragged && !isPlainClick(event)) return;
    event.preventDefault();
    if (this.grip.dragged) return;
    const page = (event.currentTarget as HTMLElement).closest<HTMLElement>("app-booklet-page");
    this.solve.emit({ path: question.path, page: page ?? this.book()!.nativeElement });
  }

  close() { this.dialog().nativeElement.close(); }
}

/** Baixa e decodifica uma página. A falha aparece na própria página, não aqui. */
function decoded(url: string): Promise<void> {
  const image = new Image();
  image.src = url;
  return image.decode().catch(() => undefined);
}
