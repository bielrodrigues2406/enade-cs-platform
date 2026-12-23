import { openEdition } from "./open-edition";
import { HOME_FAN } from "../../api/src/home-fan";
import { DisciplineIndexComponent } from "./discipline-index.component";
import { lessMotion } from "./reading-preferences";
import { ResumeService } from "./resume.service";
import { SavedListComponent } from "./saved-list.component";
import {
  Component,
  ElementRef,
  Injector,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  resource,
  signal,
  viewChild,
} from "@angular/core";
import { requestJson } from "./api-request";
import { CourseExamComponent } from "./course-exam.component";
import { courseKicker, courseLead, latestByDegree, scopePath } from "./course-page";
import { CoverFlight, type FlightBook } from "./cover-flight";
import { CoverShelfComponent } from "./cover-shelf.component";
import { destinationCount, destinations, entryChoices, missingFamily, programDestinations, sharedCourse } from "./discovery";
import { TrackService } from "./track.service";
import { ProgramShelfComponent } from "./program-shelf.component";
import type { ExamTrack, Program } from "./exam-tracks";
import {
  buildShelves,
  countLine,
  editionCourse,
  examChoices,
  fanPaths,
  hitsByEdition,
  questionNumber,
  editionMapUrl,
  searchUrl,
  splitText,
  type CollectionEdition,
  type SearchPage,
  type ShelfIndex,
  type SearchResult,
} from "./landing-collection";
import { MascotService } from "./mascot.service";
import { isPlainClick, parsePublicAddress } from "./public-pages";

/** Espera entre a última tecla e a busca no servidor. */
const SEARCH_DEBOUNCE_MS = 140;
/** O mapa enriquece a retomada. Em rede lenta, o índice já identifica a questão. */
const RESUME_MAP_WAIT_MS = 800;
/** O que a entrada oferece a quem volta. Sem `path`, a questão é do banco e abre pela versão. */
type Bookmark = {
  path: string | null; title: string; reference: string;
  review?: boolean; previous?: CollectionEdition["questions"][number];
};
/** Id do campo de busca: o atalho "/" e o botão "Buscar um assunto" levam a ele. */
export const LANDING_SEARCH_ID = "isso-ja-caiu-assunto";

type LoadState = "loading" | "ready" | "error";

/** Acervo da última visita, enquanto a aba estiver aberta: voltar à página não pisca vazia. */
let cachedCollection: ShelfIndex | null = null;
/** Provas do curso escolhido na entrada, também enquanto a aba estiver aberta. */
let cachedChoice: readonly string[] = [];

/**
 * Apresentação do Caderno (porte do laboratório): a dobra diz o que é, com os
 * cadernos oficiais em leque; ao rolar, as capas pousam na estante da busca
 * "Isso já caiu?". Serve à página inicial (PORT-1d), com uma única estante, e à página de cada curso (PORT-2, `course`), com o
 * acervo da trilha e "Como é a prova.". Só dados reais: estantes de
 * GET /api/collection/index, nomes e contagens de GET /api/tracks e a busca de
 * GET /api/search.
 */
@Component({
  selector: "app-landing",
  imports: [ProgramShelfComponent, DisciplineIndexComponent, SavedListComponent, CourseExamComponent, CoverShelfComponent],
  templateUrl: "./landing.component.html",
  styleUrl: "./landing.component.css",
})
export class LandingComponent implements OnInit, OnChanges, OnDestroy {
  readonly tracks = input.required<readonly ExamTrack[]>();
  /** Trilha da página de curso; null na página inicial. */
  readonly course = input<string | null>(null);
  readonly program = input<Program | null>(null);
  readonly wider = signal(false);
  private readonly selection = inject(TrackService);
  readonly searchedProgram = computed(() => this.wider() ? null : this.program());
  readonly directory = computed(() => !!this.courseTrack()?.programs?.length && !this.program());
  readonly selectedShelf = computed(() => {
    const shelf = this.shelves()[0];
    const program = this.program();
    if (!program || !shelf) return null;
    return { ...shelf, books: shelf.books.filter(b => program.paths.includes(b.path)) };
  });

  chooseProgram(p: Program | null) {
    const track = this.courseTrack();
    if (!track) return;
    // Voltar deve reconstruir a lista anterior mesmo depois de salvar a escolha.
    const here = new URL(location.href);
    here.searchParams.set("curso", this.program()?.id ?? "todos");
    history.replaceState(history.state, "", here);
    if (p?.paths.length === 1) {
      this.selection.selectProgram(p.id);
      this.navigate.emit(p.paths[0]);
      return;
    }
    const params = new URLSearchParams({ curso: p?.id ?? "todos" });
    if (this.query().trim()) params.set("q", this.query().trim());
    if (this.resolved()) params.set("resolved", "1");
    this.navigate.emit(track.path + "?" + params);
  }

  widenSearch() {
    clearTimeout(this.searchTimer);
    this.wider.update(v => !v);
    this.result.set(null);
    this.suggestions.set([]);
    void this.search(false);
  }
  /** Quem já tem conta não vê o convite para criar uma (página de curso). */
  readonly signedIn = input(false);
  /** Clique comum numa capa, numa prateleira ou num curso: a aplicação navega sem recarregar. */
  readonly navigate = output<string>();
  readonly share = output<string>();
  /** "Abrir o banco de questões". */
  readonly start = output<void>();
  readonly resume = output<string>();
  private readonly history = inject(ResumeService);
  private readonly lastAddress = computed(() => {
    const last = this.history.last();
    if (this.course() || last?.kind !== "question" || typeof last.path !== "string") return null;
    const address = parsePublicAddress(this.tracks(), last.path);
    return address?.kind === "question" ? address : null;
  });
  private readonly lastEdition = resource({
    params: () => this.lastAddress()?.path,
    loader: ({ params, abortSignal }) => requestJson<CollectionEdition>(editionMapUrl(params), {
      signal: AbortSignal.any([abortSignal, AbortSignal.timeout(RESUME_MAP_WAIT_MS)]),
    }),
  });
  readonly bookmark = computed((): Bookmark | null => {
    const last = this.history.last();
    if (this.course() || last?.kind !== "question") return null;
    if (!last.path) return { path: null, title: last.title, review: last.completed, reference: "Banco de questões" };
    const address = this.lastAddress();
    if (!address) return null;
    // Sete cursos dividem o mesmo nome e ano de prova: o curso diz qual delas estava aberta.
    const course = editionCourse(address.track, address.path.replace(/\/q\d+$/, ""), "");
    const reference = (year: number, number: number, final: boolean) =>
      [`${address.track.family.name} ${year}`, course, `Questão ${number}`, final && "Última"].filter(Boolean).join(" · ");
    if (!this.lastEdition.hasValue()) {
      // Uma falha do mapa não esconde um número publicado. O índice não
      // confirma a versão, então não prometemos uma resposta anterior.
      const shelf = this.shelves().find(s => s.track.id === address.track.id);
      const book = shelf?.books.find(b => `${b.path}/q${address.number}` === address.path);
      if (!book?.numbers.includes(address.number)) return null;
      return {
        path: address.path, title: address.track.course.name, review: false,
        reference: reference(book.year, address.number, book.numbers.at(-1) === address.number),
      };
    }
    const edition = this.lastEdition.value();
    const at = edition.questions.findIndex(q => q.versionId === last.id && q.path === last.path);
    if (at < 0) return null;
    // Depois da resposta, a volta segue para a próxima. No fim da prova resta a correção.
    const answered = edition.questions[at];
    const following = last.completed ? edition.questions[at + 1] : undefined;
    const target = following ?? answered;
    return {
      path: target.path, title: target.subject || target.topic, review: last.completed && !following,
      reference: reference(edition.year, target.number, target === edition.questions.at(-1)),
      previous: following && answered,
    };
  });
  continueStudy({ path }: Bookmark) {
    const last = this.history.last();
    if (path) this.navigate.emit(path);
    else if (last?.kind === "question") this.resume.emit(last.id);
  }
  readonly register = output<void>();
  /** Área escolhida em "Como é a prova." (só na página de curso). */
  readonly area = output<string>();
  /** Página de curso desenhada, com o título dela: a aplicação troca a prévia do servidor. */
  readonly settled = output<string>();
  readonly ready = output<void>();

  readonly mascot = inject(MascotService);
  readonly questionNumber = questionNumber;
  readonly searchId = LANDING_SEARCH_ID;
  readonly splitText = splitText;

  readonly state = signal<LoadState>(cachedCollection ? "ready" : "loading");
  private readonly collection = signal<ShelfIndex | null>(cachedCollection);
  /** Uma estante por trilha do acervo; a busca e o escopo usam todas. */
  readonly allShelves = computed(() => {
    const collection = this.collection();
    return collection ? buildShelves(this.tracks(), collection) : [];
  });
  readonly courseTrack = computed(() => this.tracks().find((track) => track.id === this.course()) ?? null);
  /** Estantes desta página: todas, ou só a do curso. */
  readonly shelves = computed(() => {
    const course = this.course();
    return course ? this.allShelves().filter((shelf) => shelf.track.id === course).map(latestByDegree) : this.allShelves();
  });
  readonly exams = computed(() => examChoices(this.shelves()));
  private readonly chosenPaths = signal<readonly string[]>(cachedChoice);
  readonly fan = computed(() => {
    // A volta de quem já está estudando leva direto à atividade.
    if (this.course() || this.bookmark() || this.signedIn()) return [];
    return fanPaths(this.shelves(), [...this.chosenPaths(), ...HOME_FAN]);
  }, { equal: (before, after) => before.join() === after.join() });
  readonly selectedCover = signal<string | null>(null);
  readonly front = computed(() => {
    const selected = this.selectedCover();
    const paths = this.fan();
    const path = selected && paths.includes(selected) ? selected : paths[0];
    if (!path) return null;
    for (const { track, books } of this.shelves()) {
      const book = books.find(item => item.path === path);
      if (!book) continue;
      const name = this.commonCourse() ? track.family.name : track.name;
      return {
        path, edition: `${track.family.name} ${book.year}`,
        label: [name + " " + book.year, book.degree].filter(Boolean).join(" · "),
      };
    }
    return null;
  });
  /** O curso da capa da frente, escolhido na lista ou alcançado ao girar o leque. */
  readonly frontChoice = computed(() => {
    const path = this.front()?.path;
    return path ? this.exams().flatMap(group => group.choices).find(choice => choice.paths.includes(path))?.id : undefined;
  });
  readonly kicker = computed(() => {
    const track = this.courseTrack();
    return track ? courseKicker(track, this.shelves()[0] ?? null) : null;
  });
  readonly choices = computed(() => entryChoices(this.tracks()));
  readonly commonCourse = computed(() => sharedCourse(this.choices()));
  readonly destinationLimit = signal(6);
  /** Na página da prova, só os outros cursos: ela própria já está aberta. */
  readonly destinations = computed(() => {
    if (this.resolved()) return [];
    if (!this.course()) return destinations(this.shelves(), this.query(), this.scope());
    const open = `?curso=${this.program()?.id}`;
    return programDestinations(this.shelves(), this.query(), this.course()).filter(item => !item.path.endsWith(open));
  });
  readonly destinationCount = computed(() => destinationCount(this.destinations()));
  readonly missing = computed(() => !this.course() && !this.scope() ? missingFamily(this.shelves(), this.query()) : null);

  readonly lead = computed(() => {
    const track = this.courseTrack();
    if (track) return courseLead(track);
    const course = this.commonCourse();
    return course
      ? `Questões oficiais de ${course} com gabarito. Grátis, sem cadastro.`
      : "Questões oficiais com gabarito. Grátis, sem cadastro.";
  });
  /** Há provas para escolher: a página inicial e os cursos já publicados. */
  readonly browsable = computed(() => this.courseTrack()?.available ?? true);

  /** Texto digitado, escopo escolhido e o último resultado mostrado. */
  readonly query = signal("");
  readonly resolved = signal(false);
  readonly moreError = signal("");
  readonly scope = signal<string | null>(null);
  readonly result = signal<SearchPage | null>(null);
  /** Assunto da contagem: vazio enquanto a palavra mal começou e ainda não achou nada. */
  readonly shown = signal("");
  readonly pending = signal(false);
  readonly suggestions = signal<SearchResult["suggestions"]>([]);
  readonly searchError = signal("");
  readonly count = computed(() => {
    const shelf = this.searchedProgram() && this.selectedShelf();
    return countLine(shelf ? [shelf] : this.allShelves(), this.scope(), this.shown(), this.result());
  });
  readonly hits = computed(() => (this.shown() && this.result() ? hitsByEdition(this.result()) : null));

  readonly indexOnly = computed(() => !!this.missing() || (this.destinations().length > 0 && this.count().kind !== "found"));
  readonly visibleRows = computed(() => this.indexOnly() ? [] : this.result()?.page.items ?? []);

  private readonly page = viewChild.required<ElementRef<HTMLElement>>("page");
  private readonly pile = viewChild<ElementRef<HTMLElement>>("pile");
  private readonly layer = viewChild.required<ElementRef<HTMLElement>>("layer");
  private readonly ask = viewChild<ElementRef<HTMLElement>>("ask");
  private readonly shelf = viewChild(CoverShelfComponent, { read: ElementRef });

  private readonly injector = inject(Injector);
  private flight: CoverFlight | null = null;
  private searchTimer: ReturnType<typeof setTimeout> | undefined;
  private searchRequest = 0;
  private searchAbort: AbortController | null = null;
  private readonly loadAbort = new AbortController();
  /** Título da página de curso, guardado até o acervo chegar. */
  private courseTitle: string | null = null;
  /** O assunto ou a âncora do endereço ainda não foram mostrados nesta entrada de página. */
  private revealPending = false;

  constructor() {
    // A prévia continua navegável até sabermos qual é a primeira ação.
    // Revelar o leque antes do mapa deslocava a busca na volta do visitante.
    effect(() => {
      if (this.course() || this.state() === "loading" || this.lastEdition.isLoading()) return;
      if (this.fan().length) this.afterRender(() => this.startFlight());
      this.ready.emit();
      this.revealWhenShown();
    });
  }

  ngOnInit() {
    document.addEventListener("keydown", this.onKey);
    void this.load();
    this.enterPage();
  }

  ngOnChanges(changes: SimpleChanges) {
    // De um curso para outro, o componente fica: a página recomeça com o novo acervo.
    const course = changes["course"];
    if ((course && !course.firstChange) || (changes["program"] && !changes["program"].firstChange)) this.enterPage();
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
      const collection = await requestJson<ShelfIndex>("/api/collection/index", { signal: this.loadAbort.signal });
      cachedCollection = collection;
      this.collection.set(collection);
      this.state.set("ready");
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      if (!this.collection()) this.state.set("error");
    }
    this.settleCourse();
  }

  showDestinations() {
    const start = this.destinationLimit();
    this.destinationLimit.update(n => n + 6);
    this.afterRender(() => this.page().nativeElement.querySelectorAll<HTMLAnchorElement>(".in-direct a")[start]?.focus());
  }

  onType(value: string) {
    this.destinationLimit.set(6);
    this.query.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => void this.search(true), SEARCH_DEBOUNCE_MS);
  }

  toggleResolved(checked: boolean) {
    this.resolved.set(checked);
    this.result.set(null);
    this.suggestions.set([]);
    void this.search(false);
  }

  followQuestion(event: MouseEvent, path: string) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    this.openResult(path);
  }

  private openResult(path: string) {
    const url = new URL(location.href);
    url.searchParams.set("q", this.query().trim());
    if (this.wider()) url.searchParams.set("abrangencia", "computacao");
    else url.searchParams.delete("abrangencia");
    if (this.resolved()) url.searchParams.set("resolved", "1");
    else url.searchParams.delete("resolved");
    if (this.scope()) url.searchParams.set("track", this.scope()!);
    else url.searchParams.delete("track");
    history.replaceState(history.state, "", url);
    this.navigate.emit(path);
  }

  showMore() {
    const previous = this.result();
    if (!previous?.page.next || this.pending()) return;
    if (previous.query !== this.query().trim() || previous.track !== this.scope()) {
      void this.search(false);
      return;
    }
    void this.search(false, previous);
  }

  pickSuggestion(term: string) {
    this.query.set(term);
    void this.search(false);
  }

  retrySearch() {
    void this.search(false);
  }

  /** Outro escopo: na página inicial, filtra a estante; na de um curso, leva à página do escopo, com o assunto. */
  pickScope(scope: string | null) {
    if (this.course()) {
      if (scope === this.course()) return;
      const path = this.tracks().find((track) => track.id === scope)?.path ?? "/";
      const url = scopePath(path, this.query());
      const suffix = this.resolved() ? `${url.includes("?") ? "&" : "?"}resolved=1` : "";
      this.navigate.emit(url + suffix);
      return;
    }
    this.scope.set(scope);
    void this.search(false);
    // As prateleiras escondidas mudam as vagas das capas.
    this.afterRender(() => this.flight?.invalidate());
  }

  readonly filtered = computed(() => !!this.query().trim() || this.scope() !== this.course() || this.resolved());

  goToShelf() {
    if (this.filtered()) {
      this.scope.set(this.course());
      this.query.set("");
      this.shown.set("");
      this.resolved.set(false);
      this.result.set(null);
      void this.search(false);
      this.afterRender(() => this.focusShelf());
      return;
    }
    this.focusShelf();
  }

  private focusShelf() {
    const shelf = this.shelf()?.nativeElement as HTMLElement | undefined;
    const title = this.page().nativeElement.querySelector<HTMLElement>("#todas-as-provas");
    const target = title ?? shelf;
    if (!target) return this.goToSearch();
    target.scrollIntoView({ behavior: scrollBehavior() });
    (shelf?.querySelector<HTMLAnchorElement>("a") ?? title)?.focus({ preventScroll: true });
  }

  private touchStart: Touch | null = null;

  beginSwipe(event: TouchEvent) {
    this.touchStart = event.touches.length === 1 ? event.touches[0] : null;
  }

  endSwipe(event: TouchEvent) {
    const start = this.touchStart;
    this.touchStart = null;
    const end = event.changedTouches[0];
    if (!start || !end || start.identifier !== end.identifier) return;
    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (event.cancelable) event.preventDefault();
    this.turnCover(dx < 0 ? 1 : -1);
  }

  chooseExam(id: string) {
    const choice = this.exams().flatMap(group => group.choices).find(item => item.id === id);
    if (!choice) return;
    const before = this.fan();
    cachedChoice = choice.paths;
    this.chosenPaths.set(cachedChoice);
    // Um leque diferente recomeça sozinho. O mesmo leque pode ter sido girado e volta à primeira capa.
    if (this.fan() === before) this.startFlight();
  }

  turnCover(direction: number, event?: Event) {
    event?.preventDefault();
    const path = this.flight?.turn(direction);
    if (path) this.selectedCover.set(path);
  }

  openCover(event: MouseEvent, path: string) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    const cover = this.layer().nativeElement.querySelector<HTMLImageElement>(".in-card.is-front.has-cover img");
    openEdition(cover, () => this.navigate.emit(path));
  }

  /** Ao tocar na busca no fim da tela, deixe espaço para a resposta acima do teclado. */
  showSearchField() {
    const field = this.searchInput();
    if (field && field.getBoundingClientRect().bottom > innerHeight / 2) {
      field.scrollIntoView({ block: "start", behavior: scrollBehavior() });
    }
  }

  /** Enter abre o que é único. "Redes" é curso e assunto: nesse caso, a pessoa escolhe. */
  openSingleResult(event: Event) {
    if (!(event instanceof KeyboardEvent) || event.isComposing || this.pending() || this.shown() !== this.query().trim()) return;
    const path = this.singlePath();
    if (!path) return;
    event.preventDefault();
    this.openResult(path);
  }

  private singlePath(): string | null {
    const found = this.destinations();
    if (found.length) return found.length === 1 && this.indexOnly() ? found[0].path : null;
    return this.result()?.total === 1 ? this.visibleRows()[0]?.question.path ?? null : null;
  }

  /** "Buscar um assunto": desce até a busca e põe o cursor nela. */
  goToSearch() {
    this.searchInput()?.focus({ preventScroll: true });
    this.ask()?.nativeElement.scrollIntoView({ behavior: scrollBehavior() });
  }

  /** O dossiê do curso (GET /api/tracks/:id) chegou com o título da página. */
  courseSettled(title: string) {
    this.courseTitle = title;
    this.settleCourse();
  }

  /** Números no formato brasileiro: 1.239 questões. */
  number(value: number): string {
    return value.toLocaleString("pt-BR");
  }

  /**
   * Começo de página: o escopo é o curso (ou o acervo), o assunto vem do
   * endereço (?q=, de quem trocou de curso pela busca) e o leque recomeça.
   */
  private enterPage() {
    clearTimeout(this.searchTimer);
    this.courseTitle = null;
    const params = new URLSearchParams(location.search);
    this.wider.set(params.get("abrangencia") === "computacao");
    this.suggestions.set([]);
    this.scope.set(this.course());
    const track = params.get("track");
    if (!this.course() && this.tracks().some(t => t.id === track)) this.scope.set(track);
    this.query.set(params.get("q") ?? "");
    this.resolved.set(params.get("resolved") === "1");
    this.result.set(null);
    this.shown.set("");
    if (this.browsable()) void this.search(false);
    this.revealPending = true;
  }

  /**
   * Leva ao que o endereço pede depois de a aplicação aparecer e do foco da
   * troca de tela (focusMain, num setTimeout), que volta ao topo; antes disso,
   * a busca escondida atrás da prévia não recebe foco.
   */
  private revealWhenShown() {
    if (!this.revealPending) return;
    this.revealPending = false;
    this.afterRender(() => setTimeout(() => this.revealAddressTarget()));
  }

  /** Assunto no endereço leva à busca; "#todas-as-provas" (o "Provas" do topo, de outra página), à estante. */
  private revealAddressTarget() {
    if (this.query() || this.resolved()) {
      this.ask()?.nativeElement.scrollIntoView();
      this.searchInput()?.focus({ preventScroll: true });
      return;
    }
    const anchor = location.hash.slice(1);
    const target = anchor ? this.page().nativeElement.querySelector<HTMLElement>(`#${CSS.escape(anchor)}`) : null;
    if (!target) return;
    target.scrollIntoView();
    target.focus({ preventScroll: true });
  }

  /** A página de curso só sai da prévia com o acervo e o título; antes, o texto mudaria na frente de quem lê. */
  private settleCourse() {
    if (!this.course() || !this.courseTitle || this.state() === "loading") return;
    this.settled.emit(this.program() ? this.selection.programName() + " · ENADE · Caderno" : this.courseTitle);
    this.courseTitle = null;
    this.revealWhenShown();
  }

  private async search(typing: boolean, previous?: SearchPage) {
    clearTimeout(this.searchTimer);
    const typed = this.query().trim();
    const request = ++this.searchRequest;
    this.searchAbort?.abort();
    this.searchAbort = new AbortController();
    this.pending.set(true);
    this.moreError.set("");
    try {
      const program = this.searchedProgram();
      const url = searchUrl(typed, this.scope(), this.resolved(), previous?.page.next ?? undefined)
        + (program ? "&program=" + encodeURIComponent(program.id) : "");
      const result = await requestJson<SearchPage>(url, { signal: this.searchAbort.signal });
      if (request !== this.searchRequest) return;
      this.searchError.set("");
      this.suggestions.set(result.suggestions);
      // Enquanto a palavra começa ("ár" de "árvore"), fica o último resultado.
      const partial = typing && !result.total && result.partial;
      if (partial && this.result()?.total) return;
      if (previous) {
        const first = previous.page.items.length;
        result.page.items = [...previous.page.items, ...result.page.items];
        this.afterRender(() => this.page().nativeElement.querySelectorAll<HTMLAnchorElement>(".in-results a")[first]?.focus());
      }
      this.result.set(result);
      this.shown.set(partial ? "" : typed);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      if (request !== this.searchRequest) return;
      if (previous) {
        this.moreError.set("Não foi possível continuar esta lista.");
        return;
      }
      this.result.set(null);
      this.shown.set("");
      this.searchError.set(error instanceof Error ? error.message : "Não foi possível buscar agora.");
    } finally {
      if (request === this.searchRequest) this.pending.set(false);
    }
  }

  private startFlight() {
    this.flight?.destroy();
    this.flight = null;
    this.selectedCover.set(null);
    const pile = this.pile()?.nativeElement;
    const shelf = this.shelf()?.nativeElement as HTMLElement | undefined;
    const target = this.ask()?.nativeElement;
    const fan = this.fan();
    if (!pile || !shelf || !target || !fan.length) return;
    const covers = new Map(this.shelves().flatMap((item) => item.books).map((book) => [book.path, book.cover]));
    const books: FlightBook[] = [...shelf.querySelectorAll<HTMLElement>(".vt-book")].flatMap((el) => {
      const path = el.dataset["path"] ?? "";
      const cover = covers.get(path);
      const slot = el.querySelector<HTMLElement>(".vt-cover");
      return cover && slot ? [{ el, cover: slot, path, small: cover.small, large: cover.large }] : [];
    });
    this.flight = new CoverFlight({ page: this.page().nativeElement, pile, layer: this.layer().nativeElement, shelf, target, books, fan });
    this.flight.start();
  }

  /** "/" ou Ctrl/⌘+K levam à busca; seta para baixo leva da busca à primeira capa acesa. */
  private readonly onKey = (event: KeyboardEvent) => {
    if (document.querySelector("dialog[open], :popover-open") || !this.searchInput()) return;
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
      const direct = this.page().nativeElement.querySelector<HTMLAnchorElement>(".in-direct a");
      if (direct) return direct.focus();
      const shelf = this.shelf()?.nativeElement as HTMLElement | undefined;
      const first = this.hits() ? ".vt-shelf:not([hidden]) .vt-book.is-hit" : ".vt-shelf:not([hidden]) .vt-book";
      shelf?.querySelector<HTMLElement>(first)?.focus();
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
  lessMotion() ? "auto" : "smooth";
