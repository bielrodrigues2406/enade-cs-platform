import {
  Component,
  ElementRef,
  Injector,
  OnDestroy,
  OnInit,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { requestJson } from "./api-request";
import { CoverFlight, type FlightBook } from "./cover-flight";
import { CoverShelfComponent } from "./cover-shelf.component";
import { ExamIndexComponent } from "./exam-index.component";
import type { ExamTrack } from "./exam-tracks";
import {
  buildShelves,
  collectionFacts,
  countLine,
  fanPaths,
  hitsByEdition,
  leadText,
  searchUrl,
  splitText,
  type Collection,
  type SearchResult,
} from "./landing-collection";
import { MascotService } from "./mascot.service";

/** Espera entre a última tecla e a busca no servidor. */
const SEARCH_DEBOUNCE_MS = 140;
/** Id do campo de busca: o atalho "/" e o botão "Buscar um assunto" levam a ele. */
export const LANDING_SEARCH_ID = "isso-ja-caiu-assunto";

type LoadState = "loading" | "ready" | "error";

/** Acervo da última visita, enquanto a aba estiver aberta: voltar à página não pisca vazia. */
let cachedCollection: Collection | null = null;

/**
 * Página inicial de quem não entrou (PORT-1d, porte da "apresentação" do
 * laboratório): a dobra diz o que é o Caderno, com os cadernos oficiais em
 * leque; ao rolar, as capas pousam na estante da busca "Isso já caiu?". Depois
 * vêm todas as provas e o convite para criar conta. Só dados reais: estantes de
 * GET /api/collection, nomes de GET /api/tracks e a busca de GET /api/search.
 */
@Component({
  selector: "app-landing",
  imports: [CoverShelfComponent, ExamIndexComponent],
  templateUrl: "./landing.component.html",
  styleUrl: "./landing.component.css",
})
export class LandingComponent implements OnInit, OnDestroy {
  readonly tracks = input.required<readonly ExamTrack[]>();
  /** Clique comum numa capa, numa prateleira ou num curso: a aplicação navega sem recarregar. */
  readonly navigate = output<string>();
  readonly start = output<void>();
  readonly register = output<void>();

  readonly mascot = inject(MascotService);
  readonly searchId = LANDING_SEARCH_ID;
  readonly splitText = splitText;

  readonly state = signal<LoadState>(cachedCollection ? "ready" : "loading");
  private readonly collection = signal<Collection | null>(cachedCollection);
  readonly shelves = computed(() => {
    const collection = this.collection();
    return collection ? buildShelves(this.tracks(), collection) : [];
  });
  readonly facts = computed(() => collectionFacts(this.shelves()));
  readonly fan = computed(() => fanPaths(this.shelves()));
  readonly lead = computed(() => leadText(this.tracks()));

  /** Texto digitado, escopo escolhido e o último resultado mostrado. */
  readonly query = signal("");
  readonly scope = signal<string | null>(null);
  private readonly result = signal<SearchResult | null>(null);
  /** Assunto da contagem: vazio enquanto a palavra mal começou e ainda não achou nada. */
  readonly shown = signal("");
  readonly suggestions = signal<SearchResult["suggestions"]>([]);
  readonly searchError = signal("");
  readonly count = computed(() => countLine(this.shelves(), this.scope(), this.shown(), this.result()));
  readonly hits = computed(() => (this.shown() ? hitsByEdition(this.result()) : null));

  private readonly page = viewChild.required<ElementRef<HTMLElement>>("page");
  private readonly pile = viewChild<ElementRef<HTMLElement>>("pile");
  private readonly layer = viewChild.required<ElementRef<HTMLElement>>("layer");
  private readonly ask = viewChild.required<ElementRef<HTMLElement>>("ask");
  private readonly shelf = viewChild(CoverShelfComponent, { read: ElementRef });

  private readonly injector = inject(Injector);
  private flight: CoverFlight | null = null;
  private searchTimer: ReturnType<typeof setTimeout> | undefined;
  private searchRequest = 0;
  private searchAbort: AbortController | null = null;
  private readonly loadAbort = new AbortController();

  ngOnInit() {
    if (cachedCollection) this.afterRender(() => this.startFlight());
    void this.load();
    void this.search(false);
    document.addEventListener("keydown", this.onKey);
  }

  ngOnDestroy() {
    document.removeEventListener("keydown", this.onKey);
    clearTimeout(this.searchTimer);
    this.searchAbort?.abort();
    this.loadAbort.abort();
    this.flight?.destroy();
  }

  async load() {
    this.state.set(this.collection() ? "ready" : "loading");
    try {
      const collection = await requestJson<Collection>("/api/collection", { signal: this.loadAbort.signal });
      const first = !this.collection();
      cachedCollection = collection;
      this.collection.set(collection);
      this.state.set("ready");
      if (first) this.afterRender(() => this.startFlight());
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      if (!this.collection()) this.state.set("error");
    }
  }

  onType(value: string) {
    this.query.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => void this.search(true), SEARCH_DEBOUNCE_MS);
  }

  pickSuggestion(term: string) {
    this.query.set(term);
    void this.search(false);
  }

  retrySearch() {
    void this.search(false);
  }

  pickScope(scope: string | null) {
    this.scope.set(scope);
    void this.search(false);
    // As prateleiras escondidas mudam as vagas das capas.
    this.afterRender(() => this.flight?.invalidate());
  }

  /** "Escolher uma prova": desce até a estante. */
  goToShelf() {
    this.ask().nativeElement.scrollIntoView({ behavior: scrollBehavior() });
  }

  /** "Buscar um assunto": desce até a busca e põe o cursor nela. */
  goToSearch() {
    this.goToShelf();
    this.searchInput()?.focus({ preventScroll: true });
  }

  /** "árvore, 32 questões": o número da sugestão não cola na palavra para o leitor de tela. */
  chipLabel(suggestion: SearchResult["suggestions"][number]): string {
    return `${suggestion.term}, ${suggestion.total === 1 ? "1 questão" : `${this.number(suggestion.total)} questões`}`;
  }

  /** Números no formato brasileiro: 1.239 questões. */
  number(value: number): string {
    return value.toLocaleString("pt-BR");
  }

  private async search(typing: boolean) {
    const typed = this.query().trim();
    const request = ++this.searchRequest;
    this.searchAbort?.abort();
    this.searchAbort = new AbortController();
    try {
      const result = await requestJson<SearchResult>(searchUrl(typed, this.scope()), { signal: this.searchAbort.signal });
      if (request !== this.searchRequest) return;
      this.searchError.set("");
      this.suggestions.set(result.suggestions);
      // Enquanto a palavra começa ("ár" de "árvore"), fica o último resultado.
      const partial = typing && !result.total && result.partial;
      if (partial && this.result()?.total) return;
      this.result.set(result);
      this.shown.set(partial ? "" : typed);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      if (request !== this.searchRequest) return;
      this.searchError.set(error instanceof Error ? error.message : "Não foi possível buscar agora.");
    }
  }

  private startFlight() {
    this.flight?.destroy();
    this.flight = null;
    const pile = this.pile()?.nativeElement;
    const shelf = this.shelf()?.nativeElement as HTMLElement | undefined;
    const fan = this.fan();
    if (!pile || !shelf || !fan.length) return;
    const covers = new Map(this.shelves().flatMap((item) => item.books).map((book) => [book.path, book.cover]));
    const books: FlightBook[] = [...shelf.querySelectorAll<HTMLElement>(".vt-book")].flatMap((el) => {
      const path = el.dataset["path"] ?? "";
      const cover = covers.get(path);
      const slot = el.querySelector<HTMLElement>(".vt-cover");
      return cover && slot ? [{ el, cover: slot, path, small: cover.small, large: cover.large }] : [];
    });
    this.flight = new CoverFlight({
      page: this.page().nativeElement,
      pile,
      layer: this.layer().nativeElement,
      shelf,
      target: this.ask().nativeElement,
      books,
      fan,
    });
    this.flight.start();
  }

  /** "/" ou Ctrl/⌘+K levam à busca; seta para baixo leva da busca à primeira capa acesa. */
  private readonly onKey = (event: KeyboardEvent) => {
    if (document.querySelector("dialog[open], :popover-open")) return;
    const target = event.target as HTMLElement | null;
    const typing = !!target?.closest("input, textarea, select, [contenteditable='true']");
    const shortcut = (event.key === "/" && !typing) || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k");
    if (shortcut) {
      event.preventDefault();
      this.goToSearch();
      this.searchInput()?.select();
      return;
    }
    if (event.key === "ArrowDown" && target?.id === LANDING_SEARCH_ID) {
      event.preventDefault();
      const shelf = this.shelf()?.nativeElement as HTMLElement | undefined;
      shelf?.querySelector<HTMLElement>(".vt-book.is-hit, .vt-shelf:not([hidden]) .vt-book")?.focus();
    }
  };

  private searchInput(): HTMLInputElement | null {
    return this.page().nativeElement.querySelector<HTMLInputElement>(`#${LANDING_SEARCH_ID}`);
  }

  private afterRender(callback: () => void) {
    afterNextRender(callback, { injector: this.injector });
  }
}

const scrollBehavior = (): ScrollBehavior =>
  matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
