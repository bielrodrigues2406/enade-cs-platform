import { DisciplinePageComponent, type DisciplinePage } from "./discipline-page.component";
import { DisciplineIndexComponent } from "./discipline-index.component";
import { CatalogPracticeComponent } from "./catalog-practice.component";
import { CatalogScopeComponent } from "./catalog-scope.component";
import { ReadingPanelComponent } from "./reading-panel.component";
import { ReadingPreferences, lessMotion } from "./reading-preferences";
import { type CatalogAnchor, restoreCatalogAnchor } from "./catalog-return";
import { CatalogPreviewComponent } from "./catalog-preview.component";
import { FamilyInk } from "./family-ink.service";
import { SavedQuestions } from "./saved-questions";
import { SavedListComponent } from "./saved-list.component";
import { StudySession } from "./study-session";
import { StudyResultComponent } from "./study-result.component";
import { StudyReaderComponent } from "./study-reader.component";
import { StudyNavigationComponent } from "./study-navigation.component";
import { destinationAvailable, destinationFromPath, libraryPath, sectionPathOf, SECTION_PATHS, type Destination } from "./study-navigation";
import { MascotService } from "./mascot.service";
import { MascotComponent } from "./mascot.component";
import { ApplicationRef, Component, ElementRef, HostListener, Injector, ViewChild, afterNextRender, computed, effect, inject, signal } from "@angular/core";
import { IMAGE_CONFIG, NgTemplateOutlet } from "@angular/common";
import { bootstrapApplication } from "@angular/platform-browser";
import { FormsModule } from "@angular/forms";
import { CurationComponent } from "./curation.component";
import { HomeComponent } from "./home.component";
import { forgetHomeSnapshot } from "./home-snapshot";
import { LandingComponent } from "./landing.component";
import { AdminComponent } from "./admin.component";
import { DiscursiveComponent } from "./discursive.component";
import { ExamComponent } from "./exam.component";
import { ProfileComponent } from "./profile.component";
import { firstName, initials } from "./initials";
import { EngagementService } from "./engagement.service";
import { NewsService, type NewsDestination } from "./news.service";
import { ResumeService } from "./resume.service";
import { NewsDialogComponent } from "./news-dialog.component";
import { ApiRequestError, requestJson } from "./api-request";
import { ServiceNoticeComponent } from "./service-notice.component";
import { GoalRingComponent } from "./goal-ring.component";
import { AchievementToastComponent } from "./achievement-toast.component";
import { ProgressComponent } from "./progress.component";
import { LibraryComponent } from "./library.component";
import { FlashcardsComponent } from "./flashcards.component";
import { AnswerKey2026Component } from "./answer-key-2026.component";
import { ExamShelfComponent } from "./exam-shelf.component";
import { PublicEditionComponent } from "./public-edition.component";
import { PublicMissingComponent } from "./public-missing.component";
import {
  DEFAULT_PAGE_TITLE, MISSING_PAGE_TITLE, isPlainClick, parsePublicAddress, questionEndpoint,
  type KeyFinality, type PublicAddress, type PublicQuestion,
} from "./public-pages";
import { hasPagePreview, revealApp } from "./page-preview";
import { TrackService } from "./track.service";
import { supportsEnade2026Format, trackCapabilities, type ExamTrack } from "./exam-tracks";
import { ChoiceDialogComponent, ChoiceService } from "./choice-dialog";
import { requestPractice, type PracticeRequest } from "./practice-request";
import {
  ReviewComponent,
  type ReviewItem,
  type ReviewPosition,
} from "./review.component";
import {
  AccountComponent,
  type AccountMode,
  type Credentials,
  type SessionStatus,
} from "./account.component";
import { catalogRowLabel, catalogRowMeta, editionHeading, hasEdition } from "./catalog-row";
type Summary = {
  id: string;
  title: string;
  topic: string;
  subject?: string | null;
  origin: string;
  authorCredit?: string | null;
  answered: boolean;
  demonstration: boolean;
  versionNumber: number;
  area?: string | null;
  year?: number | null;
  modality?: string | null;
  questionNumber?: number | null;
};
/** origin: vazio = provas e autorais; "generated" = só as geradas por IA. */
type CatalogFilters = { discipline?: string; tracks?: string; q: string; topic: string; area: string; year: string; origin: string };
type Catalog = {
  discipline?: string;
  overview?: DisciplinePage;
  disciplineMatch?: { id: string; name: string; count: number };
  items: Summary[];
  total: number;
  answeredTotal: number;
  hasOfficial: boolean;
  sources: { name: string; count: number }[];
  offset: number;
  limit: number;
  facets: {
    areas: { name: string; count: number }[];
    unclassified: number;
    topics: string[];
    years: number[];
  };
};
const CATALOG_PAGE_SIZE = 20;
type PublicDocument = {
  id: string;
  title: string;
  officialUrl: string;
  sha256: string;
  year: number;
  area: string;
  modality: string;
  pageCount: number;
  examFamily?: string;
};
type Answer = {
  eventId?: string;
  optionId: string;
  revision: number;
  correct: boolean;
  correctOptionId: string;
  explanation: string;
  explanationCredit?: string;
  reviewNote?: string | null;
  answerKey?: {
    id: string;
    title: string;
    officialUrl: string;
    sha256: string;
    page: number;
    finality?: KeyFinality;
  };
};
type QuestionImage = { url: string; width: number; height: number; page: number };
export type Question = Summary & {
  authorCredit: string;
  prompt: string;
  options: { id: string; text: string }[];
  answer: Answer | null;
  // IMAGE: o recorte da prova é a questão; o texto é transcrição de apoio.
  presentation?: "TEXT" | "IMAGE";
  images?: QuestionImage[];
  reviewOrigin?: "HUMAN" | "ASSISTED";
  provenance: {
    exam: PublicDocument;
    page: number;
    questionNumber: number;
  } | null;
};

@Component({
  selector: "app-root",
  // A página pública ocupa a largura toda, sem o índice lateral; com o
  // cronômetro de uma prova correndo, o índice recolhe para o botão Menu.
  host: {
    "[class.landing-mode]": "landingMode()",
    "[class.reading]": "!!question() && !accountView()",
    "[class.exam-focus]": "examRunning()",
    "[class.account-mode]": "!!accountView()",
    "[attr.data-exam]": "tracks.examSlug()",
    "[attr.data-ink]": "ink.get(tracks.activeTrack()?.family?.id)",
  },
  imports: [
    ReadingPanelComponent,
    CatalogPreviewComponent,
    CatalogScopeComponent,
    DisciplineIndexComponent,
    DisciplinePageComponent,
    CatalogPracticeComponent,
    StudyReaderComponent,
    SavedListComponent,
    StudyResultComponent,
    ServiceNoticeComponent,
    StudyNavigationComponent,
    MascotComponent,
    FormsModule,
    AccountComponent,
    CurationComponent,
    HomeComponent,
    LandingComponent,
    AdminComponent,
    DiscursiveComponent,
    ExamComponent,
    ProfileComponent,
    ChoiceDialogComponent,
    ReviewComponent,
    GoalRingComponent,
    AchievementToastComponent,
    NewsDialogComponent,
    ProgressComponent,
    LibraryComponent,
    FlashcardsComponent,
    AnswerKey2026Component,
    ExamShelfComponent,
    PublicEditionComponent,
    PublicMissingComponent,
    NgTemplateOutlet,
  ],
  templateUrl: "./app.component.html",
  styleUrl: "./app-shell.css",
})
class App {
  readonly reading = inject(ReadingPreferences);
  readonly readingOpen = signal(false);

  @HostListener("document:keydown.alt.0", ["$event"])
  readingShortcut(event: Event) {
    if (document.querySelector("dialog[open], :popover-open")) return;
    event.preventDefault();
    this.readingOpen.set(true);
  }

  readonly mascot = inject(MascotService);
  readonly tracks = inject(TrackService);
  readonly ink = inject(FamilyInk);
  readonly destination = signal<Destination>(destinationFromPath(location.pathname));
  @ViewChild(StudyNavigationComponent) private navigation?: StudyNavigationComponent;
  @ViewChild("accountPopover") private accountPopover?: ElementRef<HTMLElement>;
  @ViewChild("shelf") private shelf?: ExamShelfComponent;
  readonly extraFilters = signal(false);
  /** Destinos que a prova aberta oferece (menu, rodapé e troca de prova). */
  readonly capabilities = computed(() => trackCapabilities(this.tracks.activeTrack()));
  navigationBusy() { return this.saving() || this.authBusy() || this.curationBusy() || this.practiceBusy(); }
  openNavigation() { this.navigation?.open(); }
  openShelf() { this.shelf?.open(); }
  navigate(destination: Destination) {
    this.accountPopover?.nativeElement.hidePopover();
    switch (destination) {
      case "inicio": this.openHome(); break;
      case "questoes": this.back(); break;
      case "caderno": this.openReview(); break;
      case "treino": case "provas": this.openPractice(destination); break;
      case "discursivas": this.openDiscursive(); break;
      case "gabarito": this.openAnswerKey(); break;
      case "biblioteca": case "flashcards": case "conquistas": this.openStudy(destination); break;
      case "perfil": this.openProfile(); break;
      case "curadoria": this.openCuration(); break;
      case "administracao": this.openAdmin(); break;
    }
  }
  accountAction(action: "profile" | "logout" | "progress") {
    this.accountPopover?.nativeElement.hidePopover();
    if (action === "profile") this.openProfile();
    else if (action === "logout") void this.logout();
    else this.openStudy("conquistas");
  }
  advancedFiltersActive() { return [this.origin, this.area, this.topic, this.year].filter(Boolean).length; }
  filtersToggled(event: Event) { this.extraFilters.set((event.target as HTMLDetailsElement).open); }

  readonly reflectionState = signal({ dirty: false, saving: false });
  readonly discursiveState = signal({ dirty: false, saving: false });

  private leavePersonalDraft(then: () => void) {
    const reflection = this.reflectionState(), discursive = this.discursiveState();
    if (reflection.saving || discursive.saving) return false;
    if (!reflection.dirty && !discursive.dirty) return true;
    void this.choice.confirm({
      title: discursive.dirty ? "Sair sem guardar o rascunho?" : "Sair sem guardar a reflexão?",
      message: discursive.dirty ? "O texto da discursiva ainda não foi confirmado no servidor." : "O texto que você escreveu ainda não foi guardado no caderno.",
      cancel: "Continuar escrevendo", confirm: "Descartar e sair",
    }).then(ok => {
      if (!ok) return;
      this.reflectionState.set({ dirty: false, saving: false });
      this.discursiveState.set({ dirty: false, saving: false });
      then();
    });
    return false;
  }

  rows = signal<Summary[]>([]);
  readonly previewId = signal<string | null>(null);
  catalogTopics = signal<string[]>([]);
  catalogAreas = signal<{ name: string; count: number }[]>([]);
  catalogYears = signal<number[]>([]);
  catalogUnclassified = signal(0);
  catalogTotal = signal(0);
  catalogAnswered = signal(0);
  readonly catalogOfficial = signal(false);
  readonly pendingHeadingHeight = signal<number | null>(null);
  readonly catalogSources = signal<Catalog["sources"]>([]);
  catalogOffset = signal(0);
  readonly catalogPageSize = CATALOG_PAGE_SIZE;
  private appliedFilters: CatalogFilters = { q: "", topic: "", area: "", year: "", origin: "" };
  private currentAddress = location.pathname + location.search;
  private lastCatalogRequest: { filters: CatalogFilters; offset: number; navigation: "push" | "replace" | "none" } | null = null;
  question = signal<Question | null>(null);
  readonly stepDirection = signal(1);

  // Só na troca: conservar a questão atual enquanto o navegador prepara a primeira imagem.
  private async prepareOriginal(q: Question) {
    const url = q.images?.[0]?.url;
    if (!url || !this.question() || q.id === this.question()?.id) return;
    const image = new Image();
    image.src = url;
    await Promise.race([image.decode().catch(() => undefined), new Promise(resolve => setTimeout(resolve, 350))]);
  }
  booting = signal(true);
  bootError = signal("");
  loading = signal(false);
  saving = signal(false);
  error = signal("");
  editing = signal(false);
  search = "";
  topic = "";
  area = "";
  year = "";
  origin = "";
  catalogScope = "";
  discipline = "";
  readonly disciplineName = signal("");
  readonly overview = signal<DisciplinePage | null>(null);
  readonly fromDiscipline = signal(false);
  readonly disciplineMatch = signal<Catalog["disciplineMatch"]>(undefined);
  readonly studySession = new StudySession();
  selected = "";
  session = signal<SessionStatus>({ mode: "guest" });
  accountView = signal<AccountMode | null>(null);
  authBusy = signal(false);
  authError = signal("");
  accountNotice = signal("");
  sessionError = signal("");
  canCurate = signal(false);
  // Papéis da conta (ROLE-1); o servidor confere de novo em cada rota.
  roles = signal<string[]>([]);
  adminView = signal(false);
  discursiveView = signal(false);
  /** Gabarito extraoficial do ENADE 2026: página pública, aberta também a visitantes. */
  answerKeyView = signal(false);
  /** Página pública de uma trilha (/enade/computacao, /poscomp, /pnd/computacao…). */
  trackView = signal<string | null>(null);
  readonly openingTrack = computed(() => this.tracks.tracks().find(track => track.id === this.trackView()));
  /** Página pública abaixo de uma trilha: edição, questão ou endereço inexistente (ADR-019). */
  publicPage = signal<PublicAddress | null>(null);
  /** Contexto da questão aberta por uma página pública: prova, posição, vizinhas e gabarito oficial. */
  publicQuestion = signal<PublicQuestion | null>(null);
  /** Falha de rede ao abrir a questão pública; a prévia do servidor, se houver, continua à vista. */
  publicError = signal("");
  /** Título informado pela página pública carregada (trilha ou edição). */
  private settledTitle = signal<string | null>(null);
  /** A prévia do servidor (page-preview.ts) fica à vista até a página equivalente estar pronta. */
  private previewShown = hasPagePreview();
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly injector = inject(Injector);
  /** Seções de estudo complementar: conquistas, biblioteca e flashcards. */
  studyView = signal<StudyView | null>(null);
  /** Caminho dentro da Biblioteca (área, lição ou ficha); a Biblioteca só o lê (R9). */
  libraryAddress = signal(location.pathname);
  profileView = signal(false);
  curationView = signal(false);
  curationBusy = signal(false);
  reviewView = signal(false);
  practiceView = signal(isPracticePath(location.pathname));
  /** Treino parcial (/treino) ou provas completas (/provas): o mesmo componente, seleções diferentes. */
  practiceSection = signal<PracticeSection>(location.pathname === "/provas" ? "provas" : "treino");
  practiceAttemptId = signal<string | null>(null);
  practiceItemPosition = signal(1);
  practiceBusy = signal(false);
  /** Prova completa com o cronômetro correndo: sair pede confirmação e pausa. */
  examRunning = signal(false);
  // A página inicial fica em "/" e o banco de questões em "/questoes".
  homeView = signal(location.pathname === "/");
  reviewReturn = signal(false);
  reviewCurrentVersion = signal<string | null>(null);
  reviewPosition: ReviewPosition = { topic: "", offset: 0 };
  private appRef = inject(ApplicationRef);
  private choice = inject(ChoiceService);
  readonly engagement = inject(EngagementService);
  readonly news = inject(NewsService);
  readonly saved = inject(SavedQuestions);
  @HostListener("window:storage")
  refreshBookmarks() { this.saved.reload(); }
  readonly resume = inject(ResumeService);
  /** "Continuar de onde parou" acompanha quem está na sessão: conta ou visitante deste navegador. */
  private readonly resumeOwner = effect(() => {
    const session = this.session();
    const owner = session.mode === "account" ? `account:${session.email}` : "guest";
    this.resume.scope(owner);
    this.saved.scope(owner);
  });
  private identityGeneration = 0;
  private identityTransition = 0;
  private requestNumber = 0;
  private sectionGeneration = 0;
  private identityChannel =
    typeof BroadcastChannel === "undefined"
      ? null
      : new BroadcastChannel("enade-identity");
  private lastSection = "";
  constructor() {
    // O título acompanha a página pública à vista. Até a aplicação abrir, vale
    // o do servidor: um robô sem sessão fica com o título da prévia.
    effect(() => {
      if (this.booting() || this.bootError()) return;
      const title = this.pageTitle();
      if (title) document.title = title;
    });
    // Trocou de seção, começa do topo. Voltar da questão para a lista mantém
    // a posição, para a pessoa continuar de onde estava.
    effect(() => {
      const section = this.sectionLabel();
      const backToList = this.lastSection === "Resolução" && section === "Banco de questões";
      if (this.lastSection && section !== this.lastSection && !backToList)
        window.scrollTo({ top: 0, behavior: "instant" });
      this.lastSection = section;
    });
    this.readCatalogAddress();
    this.readPracticeAddress();
    if (this.identityChannel) {
      this.identityChannel.onmessage = (event) => {
        if (event.data?.type === "identity-changed")
          void this.refreshIdentity(true);
      };
    }
    effect(() => {
      if (this.news.nudge() && !this.calmMoment()) this.news.dismissNudge();
    });
    void this.boot();
  }
  ngOnDestroy() {
    this.identityChannel?.close();
  }
  async api<T>(path: string, init?: RequestInit): Promise<T> {
    return requestJson<T>("/api/" + path, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  }
  async boot() {
    await this.refreshIdentity(false);
  }
  private async refreshIdentity(fromOtherTab: boolean) {
    const transition = ++this.identityTransition;
    this.clearStudyState();
    this.booting.set(true);
    this.authBusy.set(true);
    this.bootError.set("");
    this.authError.set("");
    this.accountView.set(null);
    this.accountNotice.set("");
    try {
      const session = await this.api<SessionStatus>("session", {
        method: "POST",
      });
      if (transition !== this.identityTransition) return;
      this.session.set(session);
      void this.mascot.sync(session.mode);
      void this.engagement.refresh();
      const newsLoaded = this.news.refresh();
      await Promise.all([this.loadCurationAccess(transition), this.tracks.load()]);
      if (transition !== this.identityTransition) return;
      if (fromOtherTab) this.setPath("/questoes", "replace");
      this.readSectionAddress();
      if (!this.awaitingPublicPage()) this.pageSettled();
      // O aviso de novidades abre sozinho uma vez, para quem já estudou, fora de questão, treino, prova e
      // páginas de prova; por isso só depois de ler o endereço.
      void newsLoaded.then(() => { if (transition === this.identityTransition && this.calmMoment()) this.news.offerOnce(); });
      await this.loadCatalog(true, this.catalogOffset(), "replace", this.appliedFilters);
      if (fromOtherTab && transition === this.identityTransition)
        this.accountNotice.set("Sua sessão foi atualizada em outra aba.");
    } catch (err) {
      if (transition === this.identityTransition)
        this.bootError.set(this.message(err));
    } finally {
      if (transition === this.identityTransition) {
        this.booting.set(false);
        this.authBusy.set(false);
      }
    }
  }
  private async loadCurationAccess(transition: number) {
    if (this.session().mode !== "account") {
      this.canCurate.set(false);
      this.roles.set([]);
      return;
    }
    const [roles, curation] = await Promise.allSettled([
      this.api<{ roles: string[] }>("access"),
      this.api<{ canCurate: boolean }>("curation/access"),
    ]);
    if (transition !== this.identityTransition) return;
    this.roles.set(roles.status === "fulfilled" ? roles.value.roles : []);
    this.canCurate.set(curation.status === "fulfilled" && curation.value.canCurate);
  }

  openCuration() {
    if (
      !this.canCurate() ||
      this.saving() ||
      this.authBusy() ||
      this.curationBusy() || this.practiceBusy() || !this.leaveExam(() => this.openCuration())
    )
      return;
    this.beginSectionChange();
    this.homeView.set(false);
    this.reviewView.set(false);
    this.reviewReturn.set(false);
    this.question.set(null);
    this.accountView.set(null);
    this.accountNotice.set("");
    this.error.set("");
    this.practiceView.set(false);
    this.adminView.set(false);
    this.discursiveView.set(false);    this.studyView.set(null);
    this.leavePublicPages();
    this.requestedEditionId.set(null);
    this.profileView.set(false);
    this.curationView.set(true);
    this.setPath("/curadoria");
    this.focusMain();
  }
  openHome(event?: Event) {
    event?.preventDefault();
    if (this.saving() || this.authBusy() || this.curationBusy() || this.practiceBusy() || !this.leaveExam(() => this.openHome())) return;
    this.beginSectionChange();
    this.swapView(() => {
      this.question.set(null);
      this.accountView.set(null);
      this.curationView.set(false);
      this.reviewView.set(false);
      this.reviewReturn.set(false);
      this.reviewCurrentVersion.set(null);
      this.authError.set("");
      this.accountNotice.set("");
      this.error.set("");
      this.practiceView.set(false);
      this.homeView.set(true);
    });
    this.setPath("/");
    this.focusMain();
  }
  /**
   * Apresentação para quem ainda não entrou: a página inicial e as de curso,
   * com o topo público e sem o menu de estudo. Quem tem conta vê o painel.
   */
  landingMode() {
    return (this.homeView() || this.trackView() !== null) && !this.accountView() && this.session().mode !== "account" && !this.booting();
  }
  /**
   * O gabarito extraoficial de 2026 aparece no topo público quando o exame dele
   * é servido, mesmo antes de haver questões no banco: a página não depende delas.
   */
  readonly publicAnswerKey = computed(() => this.tracks.tracks().some((track) => supportsEnade2026Format(track.id)));
  /** Link do topo público: clique comum navega na aplicação; Ctrl/⌘ e botão do meio abrem outra aba. */
  followSection(event: MouseEvent, destination: Destination) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    this.navigate(destination);
  }
  /**
   * "Provas" no topo público: na página inicial, desce até o sumário e leva o
   * foco para lá; numa página de curso, abre a inicial no sumário (a página
   * lê o "#" do endereço quando desenha).
   */
  scrollToSection(event: MouseEvent, id: string) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    const target = document.getElementById(id);
    if (!target) {
      this.openHome();
      if (location.pathname === "/") history.replaceState(null, "", `/#${id}`);
      return;
    }
    target.scrollIntoView({ behavior: lessMotion() ? "auto" : "smooth" });
    target.focus({ preventScroll: true });
  }
  /** Momento em que um aviso não atrapalha: nem apresentação, nem questão, treino, prova ou áreas de gestão. */
  private calmMoment() {
    // A resposta de /news pode chegar antes do fim do boot da apresentação.
    const publicEntry = this.session().mode !== "account" && (this.homeView() || this.trackView() !== null);
    return !publicEntry && !this.homeView() && !this.reviewView() && !this.accountView() && !this.adminView() && !this.curationView()
      && !this.question() && !this.practiceAttemptId() && !this.examRunning()
      // Prova ou questão aberta por uma página pública: quem chega da busca está lendo a prova.
      && !this.publicPage()
      // No boot, a questão do endereço pode ainda não ter carregado.
      && !/^\/questoes\/./.test(location.pathname);
  }
  /** "Continuar de onde parou" numa lição: a Biblioteca abre a área e a lição. */
  continueLesson(target: { slug: string; concept: string }) {
    this.openStudy("biblioteca", libraryPath({ area: target.slug, lesson: target.concept, sheet: null }));
  }
  /** A correção de uma questão leva à lição (ou área) do conceito cobrado. */
  openLibraryPath(path: string) {
    if (sectionPathOf(path) === "/biblioteca") this.openStudy("biblioteca", path);
  }
  /** A Biblioteca pede outro ponto dela: vira uma entrada no histórico do navegador. */
  libraryNavigate(target: { path: string; replace?: boolean }) {
    if (this.studyView() !== "biblioteca" || sectionPathOf(target.path) !== "/biblioteca") return;
    this.setPath(target.path, target.replace ? "replace" : "push");
  }
  /** Ação de uma novidade: abre a seção; "geradas" é o banco filtrado pelas questões geradas. */
  followNews(destination: NewsDestination) {
    if (destination !== "geradas") return this.navigate(destination);
    if (this.navigationBusy()) return;
    this.studyView.set(null);
    history.pushState(null, "", "/questoes?origin=generated");
    void this.restoreCatalogNavigation();
  }
  /** Banco filtrado nas questões geradas por IA de uma área (a partir do núcleo). */
  browseGenerated(area: string) {
    if (this.saving() || this.authBusy() || this.curationBusy() || this.practiceBusy()) return;
    this.studyView.set(null);
    history.pushState(null, "", `/questoes?${new URLSearchParams({ origin: "generated", area })}`);
    void this.restoreCatalogNavigation();
  }
  /** Nome da seção atual (o banco de questões usa para saber se está ativo). */
  sectionLabel() {
    if (this.accountView()) return "Conta";
    if (this.profileView()) return "Meu perfil";
    if (this.adminView()) return "Administração";
    if (this.discursiveView()) return "Discursivas";
    if (this.trackView()) return "Trilha de exame";
    if (this.publicPage()) return "Prova oficial";
    if (this.answerKeyView()) return "Gabarito ENADE 2026";
    if (this.studyView()) return STUDY_LABELS[this.studyView()!];
    if (this.curationView()) return "Curadoria";
    if (this.practiceView()) return this.practiceSection() === "provas" ? "Provas completas" : "Treino parcial";
    if (this.reviewView()) return "Caderno de erros";
    if (this.homeView()) return "Início";
    return this.question() ? "Resolução" : "Banco de questões";
  }
  /** O banco de questões (lista ou resolução) é a seção atual. */
  onCatalog() {
    const label = this.sectionLabel();
    return (label === "Banco de questões" || label === "Resolução") && !this.reviewReturn();
  }
  onHome() {
    return this.sectionLabel() === "Início";
  }
  openReview() {
    if (this.saving() || this.authBusy() || this.curationBusy() || this.practiceBusy() || !this.leaveExam(() => this.openReview())) return;
    this.beginSectionChange();
    this.swapView(() => {
      this.question.set(null);
      this.accountView.set(null);
      this.curationView.set(false);
      this.homeView.set(false);
      this.reviewReturn.set(false);
      this.reviewCurrentVersion.set(null);
      this.accountNotice.set("");
      this.error.set("");
      this.practiceView.set(false);
      this.reviewView.set(true);
    });
    this.setPath("/caderno");
    this.focusMain();
  }
  /**
   * Sair de uma prova em andamento pede confirmação; a prova fica pausada (o
   * componente do treino pausa ao sair) e as respostas já estão salvas.
   */
  leaveExam(then: () => void) {
    if (!this.leavePersonalDraft(then)) return false;
    if (!this.examRunning()) return true;
    // Pergunta no modal; se a pessoa confirmar, refaz a navegação pedida.
    void this.choice.confirm({
      eyebrow: "Cronômetro correndo",
      title: "Sair agora?",
      message: "O cronômetro fica pausado e suas respostas estão salvas. Você continua depois em Treino parcial.",
      cancel: "Continuar respondendo",
      confirm: "Pausar e sair",
    }).then((ok) => {
      if (!ok) return;
      this.examRunning.set(false);
      then();
    });
    return false;
  }
  openPractice(section: PracticeSection = "treino") {
    if (this.saving() || this.authBusy() || this.curationBusy() || this.practiceBusy() || !this.leaveExam(() => this.openPractice(section))) return;
    this.practiceSection.set(section);
    this.beginSectionChange();
    this.question.set(null);
    this.accountView.set(null);
    this.curationView.set(false);
    this.reviewView.set(false);
    this.reviewReturn.set(false);
    this.reviewCurrentVersion.set(null);
    this.homeView.set(false);
    this.adminView.set(false);
    this.discursiveView.set(false);    this.studyView.set(null);
    this.leavePublicPages();
    this.requestedEditionId.set(null);
    this.profileView.set(false);
    this.error.set("");
    this.practiceAttemptId.set(null);
    this.practiceItemPosition.set(1);
    this.practiceView.set(true);
    this.writePracticeAddress("push");
    this.focusMain();
  }
  /** Cria um treino (área, erros) e abre-o direto na primeira questão. */
  async startPractice(request: PracticeRequest) {
    if (this.saving() || this.authBusy() || this.practiceBusy()) return;
    this.practiceBusy.set(true);
    this.error.set("");
    let attemptId: string | null = null;
    try {
      const track = this.tracks.activeTrackId();
      attemptId = (await requestPractice({ ...request, ...(track && !request.track ? { track } : {}) })).id;
    } catch (err) {
      this.error.set(this.message(err));
    } finally {
      this.practiceBusy.set(false);
    }
    if (attemptId) this.openPracticeAttempt(attemptId);
  }
  /** Abre um treino existente (por exemplo, o em andamento da página inicial). */
  openPracticeAttempt(attemptId: string) {
    this.openPractice(this.practiceSection());
    if (!this.practiceView()) return;
    this.practiceAttemptId.set(attemptId);
    this.writePracticeAddress("replace");
  }
  practiceLocationChanged(location_: { attemptId: string | null; position: number }) {
    if (!this.practiceView() || this.authBusy() || !isPracticePath(location.pathname)) return;
    this.practiceAttemptId.set(location_.attemptId);
    this.practiceItemPosition.set(location_.position);
    this.writePracticeAddress("replace");
  }
  private readPracticeAddress() {
    const params = new URLSearchParams(location.search);
    const id = params.getAll("attempt").length === 1 ? params.get("attempt") : null;
    const valid = isPracticePath(location.pathname) && id && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id);
    this.practiceAttemptId.set(valid ? id.toLowerCase() : null);
    const position = params.getAll("item").length === 1 ? params.get("item") ?? "1" : "1";
    this.practiceItemPosition.set(valid && /^([1-9]|[1-9][0-9]|1[0-9]{2}|200)$/.test(position) ? Number(position) : 1);
  }
  private writePracticeAddress(mode: "push" | "replace") {
    const params = new URLSearchParams();
    if (this.practiceAttemptId()) {
      params.set("attempt", this.practiceAttemptId()!);
      if (this.practiceItemPosition() > 1) params.set("item", String(this.practiceItemPosition()));
    }
    this.destination.set(this.practiceSection());
    const address = "/" + this.practiceSection() + (params.size ? "?" + params.toString() : "");
    if (location.pathname + location.search !== address) {
      if (mode === "push") history.pushState(null, "", address);
      else history.replaceState(this.practiceAttemptId() ? history.state : null, "", address);
    }
    this.currentAddress = address;
  }
  async openReviewQuestion(item: ReviewItem) {
    if (this.loading() || this.authBusy()) return;
    this.reviewReturn.set(true);
    this.reviewCurrentVersion.set(item.currentVersionId);
    await this.open(item.id, item.ready);
  }
  openCatalogPractice(id: string) {
    history.replaceState({ filtersOpen: this.extraFilters() }, "");
    this.practiceSection.set("treino");
    this.openPracticeAttempt(id);
    if (this.practiceAttemptId() === id) history.replaceState({ fromBank: true }, "");
  }

  fromBank() { return history.state?.fromBank === true; }
  returnToBank() { if (this.fromBank()) history.back(); else this.back(); }

  practiceSearch() {
    const applied = this.appliedFilters;
    if (this.loading() || this.error() || !this.catalogOfficial() || applied.origin ||
        this.search !== applied.q || this.topic !== applied.topic || this.area !== applied.area || this.year !== applied.year || this.origin) return null;
    return "/api/" + this.catalogUrl(applied, null);
  }

  private catalogUrl(filters: CatalogFilters, offset: number | null) {
    const { tracks, ...fields } = filters;
    const params = new URLSearchParams(fields);
    if (offset !== null) {
      params.set("limit", String(CATALOG_PAGE_SIZE));
      params.set("offset", String(offset));
    }
    const current = this.tracks.activeTrackId();
    if (!tracks && current) params.set("track", current);
    if (tracks && tracks !== "all") params.set("tracks", tracks);
    return (offset === null ? "catalog/practice?" : "catalog?") + params;
  }
  matchingDiscipline() {
    if (this.loading() || this.error() || this.search !== this.appliedFilters.q || this.advancedFiltersActive()) return;
    return this.disciplineMatch();
  }
  matchingArea() {
    const term = this.search.trim();
    if (!term || this.area || this.loading() || this.error() || term !== this.appliedFilters.q.trim()) return null;
    return this.catalogAreas().find(area => area.name.localeCompare(term, "pt-BR", { sensitivity: "base" }) === 0)?.name;
  }
  async restrictToArea(area: string) {
    this.area = area;
    this.search = "";
    await this.loadCatalog();
    afterNextRender(() => document.getElementById("catalog-results")?.focus(), { injector: this.injector });
  }
  changeCatalogScope(value: string) {
    this.catalogScope = value;
    void this.loadCatalog();
  }

  async loadCatalog(
    duringTransition = false,
    offset = 0,
    navigation: "push" | "replace" | "none" = "push",
    filters: CatalogFilters = this.filterValues(),
  ): Promise<Catalog | null> {
    if (this.authBusy() && !duringTransition) return null;
    const request = ++this.requestNumber;
    this.previewId.set(null);
    this.lastCatalogRequest = { filters: { ...filters }, offset, navigation };
    if (filters.discipline !== this.appliedFilters.discipline) this.overview.set(null);
    // A lista anterior permanece clicável enquanto a nova busca chega.
    const heading = document.getElementById("catalog-results")?.parentElement;
    this.pendingHeadingHeight.set(heading?.getBoundingClientRect().height ?? null);
    this.loading.set(true);
    this.error.set("");
    try {
      const catalog = await this.api<Catalog>(this.catalogUrl(filters, offset));
      if (request !== this.requestNumber) return null;
      this.applyCatalog(catalog, filters, navigation);
      return catalog;
    } catch (err) {
      if (request === this.requestNumber) {
        this.overview.set(null);
        this.error.set(this.message(err));
      }
      return null;
    } finally {
      if (request === this.requestNumber) this.loading.set(false);
    }
  }
  private applyCatalog(catalog: Catalog, filters: CatalogFilters, navigation: "push" | "replace" | "none") {
    this.rows.set(catalog.items);
    this.catalogTopics.set(catalog.facets.topics);
    this.catalogAreas.set(catalog.facets.areas);
    this.catalogYears.set(catalog.facets.years);
    this.catalogUnclassified.set(catalog.facets.unclassified);
    const leftPage = this.overview() && !catalog.overview && !this.question() && navigation === "push";
    this.overview.set(catalog.total ? catalog.overview ?? null : null);
    this.disciplineName.set(catalog.discipline ?? "");
    if (leftPage) this.focusMain();
    this.disciplineMatch.set(catalog.disciplineMatch);
    this.catalogTotal.set(catalog.total);
    this.catalogAnswered.set(catalog.answeredTotal);
    this.catalogOfficial.set(catalog.hasOfficial);
    this.catalogSources.set(filters.tracks && !filters.origin ? catalog.sources ?? [] : []);
    this.catalogOffset.set(catalog.offset);
    this.appliedFilters = { ...filters };
    if (location.pathname === "/questoes") this.writeCatalogAddress(navigation);
  }
  private filterValues(): CatalogFilters {
    return { tracks: this.catalogScope, ...(this.discipline ? { discipline: this.discipline } : {}),
      q: this.search, topic: this.topic, area: this.area, year: this.year, origin: this.origin };
  }
  async retryCatalog() {
    const pending = this.lastCatalogRequest;
    if (await this.loadCatalog(false, pending?.offset ?? this.catalogOffset(), pending?.navigation ?? "replace", pending?.filters ?? this.appliedFilters)) {
      this.restoreFilterFields(true);
    }
  }
  hasCatalogArea(area: string) {
    return this.catalogAreas().some((entry) => entry.name === area);
  }
  hasCatalogYear(year: string) {
    return this.catalogYears().includes(Number(year));
  }
  catalogPage() {
    return Math.floor(this.catalogOffset() / CATALOG_PAGE_SIZE) + 1;
  }
  catalogPages() {
    return Math.max(1, Math.ceil(this.catalogTotal() / CATALOG_PAGE_SIZE));
  }
  async changeCatalogPage(direction: number) {
    if (this.loading() || this.authBusy()) return;
    const offset = Math.max(0, this.catalogOffset() + direction * CATALOG_PAGE_SIZE);
    if (await this.loadCatalog(false, offset, "push", this.appliedFilters)) {
      this.restoreFilterFields(true);
      setTimeout(() => document.getElementById("catalog-results")?.focus(), 0);
    }
  }
  async finishSession() {
    if (this.loading() || !this.leavePersonalDraft(() => void this.finishSession())) return;
    const request = ++this.requestNumber;
    this.loading.set(true);
    this.error.set("");
    try {
      await this.studySession.finish();
    } catch {
      if (request === this.requestNumber) this.error.set("Não foi possível carregar o resultado. Sua resposta está salva. Toque em “Ver resultado” para tentar de novo.");
    } finally {
      if (request === this.requestNumber) this.loading.set(false);
    }
  }

  reviewFromResult(id: string) {
    const number = this.studySession.review(id);
    const edition = this.publicQuestion()?.edition.path;
    if (edition && number) this.openPublicPath(edition + "/q" + number);
    else void this.open(id);
  }

  exitReader() {
    const context = this.publicQuestion();
    if (context) this.openPublicPath(context.edition.path);
    else if (this.reviewReturn()) this.openReview();
    else this.back();
  }
  rememberChoice(id: string, option: string) {
    this.selected = option;
    this.studySession.drafts.set(id, option);
  }

  previousQuestion() {
    const q = this.question();
    if (!q || this.fromDiscipline() || this.reviewReturn() || this.studySession.reviewing(q.id)) return null;
    const context = this.publicQuestion();
    if (context) return context.previous;
    const index = this.rows().findIndex(row => row.id === q.id);
    return index > 0 ? this.rows()[index - 1] : null;
  }

  openPrevious() {
    const previous = this.previousQuestion();
    if (!previous || this.loading() || this.saving()) return;
    if ("id" in previous) void this.open(previous.id);
    else this.openPublicPath(previous.path);
  }

  async openNext() {
    const publicNext = this.publicQuestion()?.next;
    if (this.loading()) return;
    if (publicNext) {
      this.openPublicPath(publicNext.path);
      return;
    }
    if (!this.leavePersonalDraft(() => void this.openNext())) return;
    if (this.loading() || this.saving() || this.authBusy()) return;
    const next = this.nextQuestion();
    if (!next) return;
    if (next.id) { await this.open(next.id); return; }
    const request = ++this.requestNumber;
    const filters = { ...this.appliedFilters };
    const offset = this.catalogOffset() + CATALOG_PAGE_SIZE;
    this.loading.set(true);
    this.error.set("");
    try {
      const catalog = await this.api<Catalog>(this.catalogUrl(filters, offset));
      if (request !== this.requestNumber) return;
      if (!catalog.items[0] || catalog.offset < offset) {
        this.error.set("Esta seleção foi atualizada. Volte ao banco para conferir as questões disponíveis.");
        return;
      }
      const question = await this.api<Question>("questions/" + encodeURIComponent(catalog.items[0].id));
      if (request !== this.requestNumber) return;
      await this.prepareOriginal(question);
      if (request !== this.requestNumber) return;
      this.stepDirection.set(1);
      // Commit the new page only after its question is available. A network
      // failure keeps the answered question and its original position intact.
      this.applyCatalog(catalog, filters, "push");
      this.showQuestion(question, false, request);
    } catch (err) {
      if (request === this.requestNumber) this.error.set(this.message(err));
    } finally {
      if (request === this.requestNumber) this.loading.set(false);
    }
  }
  private showQuestion(q: Question, retry: boolean, request: number) {
    this.swapView(() => {
      this.reviewView.set(false);
      this.homeView.set(false);
      this.practiceView.set(false);
      this.studyView.set(null);
      if (!this.question()) this.studySession.reset();
      this.question.set(q);
      if (retry) this.studySession.drafts.delete(q.id);
      this.selected = retry ? "" : q.answer?.optionId || this.studySession.drafts.get(q.id) || "";
      this.editing.set(retry);
    }, () => request === this.requestNumber);
    this.leaveHomePath();
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  private catalogAnchor?: CatalogAnchor;

  openDisciplineQuestion(id: string) {
    if (this.loading() || this.overview()?.next?.id !== id) return;
    this.catalogAnchor = undefined;
    void this.open(id, true, true);
  }

  openFromCatalog(id: string, button: HTMLButtonElement) {
    this.catalogAnchor = { id, top: button.getBoundingClientRect().top };
    void this.open(id);
  }

  async open(id: string, retry = false, fromDiscipline = false) {
    if (!this.leavePersonalDraft(() => void this.open(id, retry, fromDiscipline))) return;
    if (this.authBusy()) return;
    const request = ++this.requestNumber;
    this.loading.set(true);
    this.error.set("");
    try {
      const q = await this.api<Question>("questions/" + encodeURIComponent(id));
      if (request !== this.requestNumber) return;
      await this.prepareOriginal(q);
      if (request !== this.requestNumber) return;
      const previous = this.previousQuestion();
      this.stepDirection.set(previous && "id" in previous && previous.id === id ? -1 : 1);
      this.fromDiscipline.set(fromDiscipline);
      this.showQuestion(q, retry, request);
      this.resume.record({ kind: "question", id: q.id, title: q.title, completed: !retry && !!q.answer, trackId: this.appliedFilters.tracks ? null : this.tracks.activeTrackId() });
    } catch (err) {
      if (request === this.requestNumber) this.error.set(this.message(err));
    } finally {
      if (request === this.requestNumber) this.loading.set(false);
    }
  }
  async save() {
    const q = this.question();
    if (!q || this.loading() || (q.answer && !this.editing()) || !this.selected || this.saving() || this.authBusy()) return;
    const identity = this.identityGeneration;
    this.saving.set(true);
    this.error.set("");
    try {
      const answer = await this.api<Answer>(`questions/${q.id}/answer`, {
        method: "PUT",
        headers: { "X-Study-Event": "1" },
        body: JSON.stringify({
          optionId: this.selected,
          baseRevision: q.answer?.revision || 0,
        }),
      });
      if (
        identity === this.identityGeneration &&
        this.question()?.id === q.id
      ) {
        this.studySession.drafts.delete(q.id);
        if (answer.eventId) this.studySession.record(answer.eventId);
        const page = this.publicQuestion();
        if (page) this.rememberEdition({ ...q, answer }, page);
        else this.resume.record({ kind: "question", id: q.id, title: q.title, completed: true, trackId: this.appliedFilters.tracks ? null : this.tracks.activeTrackId() });
        this.question.set({ ...q, answer });
        this.editing.set(false);
        // Meta, sequência e conquistas mudam a cada resposta.
        void this.engagement.refresh();
      }
    } catch (err) {
      if (identity === this.identityGeneration)
        this.error.set(this.message(err));
    } finally {
      if (identity === this.identityGeneration) this.saving.set(false);
    }
  }
  back() {
    if (this.saving() || this.authBusy() || this.curationBusy() || this.practiceBusy() || !this.leaveExam(() => this.back())) return;
    this.fromDiscipline.set(false);
    const anchor = this.catalogAnchor;
    const currentId = this.question()?.id;
    this.beginSectionChange();
    this.swapView(() => {
      this.homeView.set(false);
      this.practiceView.set(false);
      this.curationView.set(false);
      this.reviewView.set(false);
      this.reviewReturn.set(false);
      this.reviewCurrentVersion.set(null);
      this.accountView.set(null);
      this.authError.set("");
      this.accountNotice.set("");
      this.question.set(null);
      this.error.set("");
    });
    this.restoreFilterFields(!!anchor && !!currentId);
    this.setPath("/questoes");
    this.writeCatalogAddress("replace");
    const request = this.loadCatalog(false, this.catalogOffset(), "replace", this.appliedFilters);
    if (!anchor || !currentId) return this.focusMain();

    const generation = this.requestNumber;
    void request.then(catalog => {
      afterNextRender(() => {
        if (generation !== this.requestNumber) return;
        if (catalog) restoreCatalogAnchor(anchor, currentId);
        else document.getElementById("content")?.focus();
      }, { injector: this.injector });
    });
  }
  private setPath(path: string, mode: "push" | "replace" = "push") {
    if (location.pathname !== path) {
      if (mode === "push") history.pushState(null, "", path);
      else history.replaceState(null, "", path);
    }
    this.destination.set(destinationFromPath(path));
    this.libraryAddress.set(location.pathname);
    this.currentAddress = location.pathname + location.search;
  }
  private leaveHomePath() {
    if (location.pathname !== "/questoes" && !this.reviewReturn()) {
      this.setPath("/questoes");
      this.writeCatalogAddress("replace");
    }
  }
  /** O endereço é revalidado após obter a sessão e os papéis do servidor. */
  private readSectionAddress() {
    const matchedTrack = this.tracks.matchPath(location.pathname);
    if (matchedTrack) {
      this.enterPublicArea(matchedTrack, matchedTrack.path);
      this.trackView.set(matchedTrack.id);
      return;
    }
    const address = parsePublicAddress(this.tracks.tracks(), location.pathname);
    if (address) {
      this.enterPublicArea(address.track, address.path);
      this.publicPage.set(address);
      if (address.kind === "question") void this.loadPublicQuestion(address);
      return;
    }
    this.leavePublicPages();
    this.requestedEditionId.set(null);
    if (!Object.values(SECTION_PATHS).includes(sectionPathOf(location.pathname))) this.setPath("/questoes", "replace");
    this.libraryAddress.set(location.pathname);
    let destination = destinationFromPath(location.pathname);
    const accountRequired = ["perfil", "curadoria", "administracao"].includes(destination);
    const denied = (destination === "administracao" && !this.roles().includes("ADMIN")) ||
      (destination === "curadoria" && !this.canCurate());
    this.accountView.set(null);
    if (accountRequired && this.session().mode !== "account") {
      this.accountView.set("login");
    } else if (denied) {
      this.accountNotice.set("Esta seção não está disponível para sua conta.");
      this.setPath("/questoes", "replace");
      destination = "questoes";
    }
    this.destination.set(destination);
    this.homeView.set(destination === "inicio");
    this.practiceView.set(destination === "treino" || destination === "provas");
    this.reviewView.set(destination === "caderno");
    this.adminView.set(destination === "administracao" && !this.accountView());
    this.curationView.set(destination === "curadoria" && !this.accountView());
    this.profileView.set(destination === "perfil" && !this.accountView());
    this.discursiveView.set(destination === "discursivas");
    this.answerKeyView.set(destination === "gabarito");
    this.studyView.set(destination === "biblioteca" || destination === "flashcards" || destination === "conquistas" ? destination : null);
    if (this.practiceView()) {
      this.practiceSection.set(destination === "provas" ? "provas" : "treino");
      this.readPracticeAddress();
    }
    this.currentAddress = location.pathname + location.search;
  }
  private restoreFilterFields(keepPanel = false) {
    this.search = this.appliedFilters.q;
    this.topic = this.appliedFilters.topic;
    this.area = this.appliedFilters.area;
    this.year = this.appliedFilters.year;
    this.discipline = this.appliedFilters.discipline ?? "";
    this.catalogScope = this.appliedFilters.tracks ?? "";
    this.origin = this.appliedFilters.origin;
    if (!keepPanel) this.extraFilters.set(this.advancedFiltersActive() > 0 && !this.discipline);
  }
  private readCatalogAddress() {
    const params = new URLSearchParams(location.search);
    const value = (key: string, max: number) => {
      const entry = params.get(key) ?? "";
      return params.getAll(key).length === 1 && entry.length <= max ? entry : "";
    };
    const year = value("year", 4);
    const discipline = value("discipline", 64);
    if (discipline !== this.appliedFilters.discipline) this.overview.set(null);
    this.appliedFilters = location.pathname === "/questoes"
      ? { tracks: value("tracks", 1524) || (discipline ? "all" : ""), ...(discipline ? { discipline } : {}),
          q: value("q", 120), topic: value("topic", 80), area: value("area", 80), year: /^(20[0-9]{2}|2100)$/.test(year) ? year : "",
          origin: value("origin", 12) === "generated" ? "generated" : "" }
      : { q: "", topic: "", area: "", year: "", origin: "" };
    this.restoreFilterFields();
    if (typeof history.state?.filtersOpen === "boolean") this.extraFilters.set(history.state.filtersOpen);
    const page = value("page", 6);
    const number = /^[1-9][0-9]{0,5}$/.test(page) ? Number(page) : 1;
    this.catalogOffset.set(number <= 50001 ? (number - 1) * CATALOG_PAGE_SIZE : 0);
  }
  private writeCatalogAddress(mode: "push" | "replace" | "none") {
    if (mode === "none") return;
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(this.appliedFilters)) if (value) params.set(key, value);
    if (this.catalogPage() > 1) params.set("page", String(this.catalogPage()));
    const address = "/questoes" + (params.size ? "?" + params.toString() : "");
    if (location.pathname + location.search !== address) {
      if (mode === "push") history.pushState(null, "", address);
      else history.replaceState(null, "", address);
    }
    this.currentAddress = address;
  }
  @HostListener("window:popstate")
  async restoreCatalogNavigation() {
    const target = location.pathname + location.search;
    const resume = () => {
      history.replaceState(null, "", target);
      void this.restoreCatalogNavigation();
    };
    if (this.saving() || this.authBusy() || this.curationBusy() || this.practiceBusy() || !this.leaveExam(resume)) {
      history.pushState(null, "", this.currentAddress);
      return;
    }
    const previous = this.publicQuestion()?.edition.path;
    const address = parsePublicAddress(this.tracks.tracks(), location.pathname);
    if (previous && address?.kind === "question" && address.path.startsWith(previous + "/q")) {
      // Mesma prova: a folha atual fica até a outra chegar, inclusive ao voltar.
      this.beginSectionChange();
      this.error.set("");
      this.currentAddress = target;
      this.studySession.results.set(null);
      this.publicPage.set(address);
      this.loading.set(true);
      await this.loadPublicQuestion(address);
      if (this.publicPage() === address) this.loading.set(false);
      return;
    }
    this.studySession.reset();
    this.fromDiscipline.set(false);
    this.beginSectionChange();
    this.error.set("");
    this.question.set(null);
    this.selected = "";
    this.editing.set(false);
    this.reviewReturn.set(false);
    this.reviewCurrentVersion.set(null);
    this.readSectionAddress();
    // As páginas públicas carregam os próprios dados; o banco só quando é ele o destino.
    if (this.destination() === "questoes" && !this.trackView() && !this.publicPage()) {
      this.readCatalogAddress();
      await this.loadCatalog(false, this.catalogOffset(), "replace", this.appliedFilters);
    }
    this.focusMain();
  }

  clearFilters() {
    if (this.authBusy()) return;
    this.search = "";
    this.discipline = "";
    this.topic = "";
    this.area = "";
    this.year = "";
    this.origin = "";
    void this.loadCatalog();
  }
  accountEmail() {
    const session = this.session();
    return session.mode === "account" ? session.email : "";
  }
  /** Nome no topo; contas antigas sem nome mostram o e-mail. */
  accountName() {
    const session = this.session();
    return session.mode === "account" ? firstName(session.name) || session.email : "";
  }
  accountLabel() {
    const session = this.session();
    return session.mode === "account" ? session.name || session.email : "";
  }
  accountInitials() {
    const session = this.session();
    return session.mode === "account" ? initials(session.name, session.email) : "";
  }
  openAccount(mode: AccountMode) {
    if (this.saving() || this.authBusy() || this.practiceBusy() || this.session().mode === "account" || !this.leaveExam(() => this.openAccount(mode)))
      return;
    this.accountView.set(mode);
    this.authError.set("");
    this.accountNotice.set("");
    this.focusMain();
  }
  changeAccountMode(mode: AccountMode) {
    if (this.authBusy()) return;
    this.accountView.set(mode);
    this.authError.set("");
    this.focusMain();
  }
  closeAccount() {
    if (this.authBusy()) return;
    if (["perfil", "curadoria", "administracao"].includes(this.destination()) && this.session().mode !== "account") {
      this.setPath("/questoes", "replace");
      this.readSectionAddress();
    }
    this.accountView.set(null);
    this.authError.set("");
    if (!this.question() && !this.reviewView() && !this.practiceView()) void this.loadCatalog(false, this.catalogOffset(), "replace", this.appliedFilters);
    this.focusMain();
  }
  openAdmin() {
    if (!this.roles().includes("ADMIN") || this.saving() || this.authBusy() || this.curationBusy() || this.practiceBusy() || !this.leaveExam(() => this.openAdmin()))
      return;
    this.beginSectionChange();
    this.swapView(() => {
      this.question.set(null);
      this.accountView.set(null);
      this.curationView.set(false);
      this.reviewView.set(false);
      this.reviewReturn.set(false);
      this.practiceView.set(false);
      this.adminView.set(true);
    });
    this.setPath("/administracao");
    this.focusMain();
  }
  openDiscursive() {
    if (this.saving() || this.authBusy() || this.curationBusy() || this.practiceBusy() || !this.leaveExam(() => this.openDiscursive())) return;
    this.beginSectionChange();
    this.swapView(() => {
      this.question.set(null);
      this.accountView.set(null);
      this.curationView.set(false);
      this.reviewView.set(false);
      this.reviewReturn.set(false);
      this.practiceView.set(false);
      this.discursiveView.set(true);
    });
    this.setPath("/discursivas");
    this.focusMain();
  }
  openAnswerKey(event?: Event) {
    event?.preventDefault();
    if (this.saving() || this.authBusy() || this.curationBusy() || this.practiceBusy() || !this.leaveExam(() => this.openAnswerKey())) return;
    this.beginSectionChange();
    this.swapView(() => {
      this.question.set(null);
      this.accountView.set(null);
      this.curationView.set(false);
      this.reviewView.set(false);
      this.reviewReturn.set(false);
      this.practiceView.set(false);
      // Sai da apresentação: sem isto, um visitante vindo de "/" ficaria no modo da página pública.
      this.homeView.set(false);
      this.answerKeyView.set(true);
    });
    this.setPath(SECTION_PATHS.gabarito);
    this.focusMain();
  }
  /** Abre a página pública de um curso (/enade/computacao, /poscomp, /pnd/computacao…). */
  openCoursePage(track: ExamTrack) {
    if (this.saving() || this.authBusy() || this.curationBusy() || this.practiceBusy() || !this.leaveExam(() => this.openCoursePage(track))) return;
    if (track.available) {
      this.tracks.select(track.id);
      forgetHomeSnapshot();
    }
    this.beginSectionChange();
    this.swapView(() => {
      this.question.set(null);
      this.accountView.set(null);
      this.curationView.set(false);
      this.reviewView.set(false);
      this.reviewReturn.set(false);
      this.practiceView.set(false);
      this.homeView.set(false);
      this.trackView.set(track.id);
    });
    if (location.pathname !== track.path) history.pushState(null, "", track.path);
    this.destination.set("questoes");
    this.currentAddress = track.path;
    this.focusMain();
  }
  /** Trilha, edição ou questão pública no endereço: as outras seções saem de cena e o caminho fica sem barra final. */
  private enterPublicArea(track: ExamTrack, path: string) {
    if (track.available) this.tracks.select(track.id);
    this.accountView.set(null);
    this.homeView.set(false);
    this.practiceView.set(false);
    this.reviewView.set(false);
    this.adminView.set(false);
    this.curationView.set(false);
    this.profileView.set(false);
    this.discursiveView.set(false);
    this.answerKeyView.set(false);
    this.studyView.set(null);
    this.leavePublicPages();
    this.destination.set("questoes");
    if (location.pathname !== path) history.replaceState(null, "", path + location.search);
    this.currentAddress = location.pathname + location.search;
  }
  /** Sai das páginas públicas (trilha, edição, questão); toda troca de tela passa por aqui. */
  private leavePublicPages() {
    this.trackView.set(null);
    this.publicPage.set(null);
    this.publicQuestion.set(null);
    this.publicError.set("");
    this.settledTitle.set(null);
  }
  resumeEdition(id: string) {
    const last = this.resume.last();
    if (last?.kind !== "question" || last.id !== id) return;
    if (typeof last.path !== "string") return void this.open(id);
    const address = parsePublicAddress(this.tracks.tracks(), last.path);
    if (address?.kind === "question") this.openPublicPath(address.path);
    else void this.open(id);
  }

  private rememberEdition(question: Question, page: PublicQuestion) {
    // O destino já é a correção, mesmo quando a resposta não bateu com o gabarito.
    this.resume.record({ kind: "question", id: question.id, title: question.title, path: page.path, completed: !!question.answer,
      trackId: page.track.id, coverUrl: page.coverUrl, eventIds: this.studySession.events() });
  }

  /** Link de página pública seguido dentro da aplicação: vira uma entrada no histórico. */
  openPublicPath(path: string) {
    if (this.navigationBusy() || !this.leaveExam(() => this.openPublicPath(path))) return;
    history.pushState(null, "", path);
    void this.restoreCatalogNavigation();
  }
  /**
   * Questão de uma página pública: o endereço dá a versão e o contexto da
   * prova; a questão vem da sessão, como no banco, para guardar a resposta.
   * O carregamento do banco no início não a cancela: só outra página.
   */
  private async loadPublicQuestion(address: Extract<PublicAddress, { kind: "question" }>) {
    this.publicError.set("");
    try {
      const context = await requestJson<PublicQuestion>(questionEndpoint(address.track.id, address.segment, address.number));
      const question = await this.api<Question>("questions/" + encodeURIComponent(context.versionId));
      if (this.publicPage() !== address) return;
      await this.prepareOriginal(question);
      if (this.publicPage() !== address) return;
      this.stepDirection.set(context.position < (this.publicQuestion()?.position ?? 0) ? -1 : 1);
      const last = this.resume.edition(address.track);
      if (last?.id === question.id && last.path === context.path) {
        this.studySession.restore(last.eventIds);
      }
      this.question.set(question);
      this.selected = question.answer?.optionId || this.studySession.drafts.get(question.id) || "";
      this.editing.set(false);
      this.publicQuestion.set(context);
      this.rememberEdition(question, context);
    } catch (err) {
      if (this.publicPage() !== address) return;
      this.loading.set(false);
      this.question.set(null);
      this.publicQuestion.set(null);
      if (err instanceof ApiRequestError && err.status === 404) {
        this.publicPage.set({ kind: "missing", track: address.track, path: address.path });
      } else {
        this.publicError.set(this.message(err));
      }
    }
  }
  retryPublicQuestion() {
    const page = this.publicPage();
    if (page?.kind === "question") void this.loadPublicQuestion(page);
  }
  /** Reabrir depois de um conflito: a questão pública volta pelo endereço dela; a do banco, pelo id. */
  reopenQuestion() {
    const page = this.publicPage();
    if (page?.kind === "question") {
      this.error.set("");
      void this.loadPublicQuestion(page);
    } else {
      void this.open(this.question()!.id);
    }
  }
  /** A página da trilha ou da edição terminou de carregar, com o título dela. */
  publicPageSettled(title: string) {
    this.settledTitle.set(title);
    this.pageSettled();
  }
  /** A moldura da questão ou a página não encontrada já desenhou o conteúdo (os títulos vêm do estado). */
  publicPageShown() {
    this.pageSettled();
  }
  /**
   * Curso, edição e questão pública esperam os próprios dados antes de trocar
   * a prévia: avisam quando o conteúdo está desenhado; até lá fica a do servidor.
   */
  private awaitingPublicPage() {
    return !!this.trackView() || !!this.publicPage();
  }
  /** A página está pronta: depois de desenhada, a prévia do servidor dá lugar à aplicação. */
  private pageSettled() {
    if (!this.previewShown) return;
    this.previewShown = false;
    afterNextRender(() => revealApp(this.host.nativeElement), { injector: this.injector });
  }
  /** Título da tela atual; null enquanto a página pública ainda carrega (fica o anterior). */
  private pageTitle(): string | null {
    const context = this.publicQuestion();
    if (context) return context.pageTitle;
    const page = this.publicPage();
    if (page?.kind === "missing") return MISSING_PAGE_TITLE;
    if (page || this.trackView()) return this.settledTitle();
    if (this.overview() && this.sectionLabel() === "Banco de questões") return this.disciplineName() + " · Caderno";
    return DEFAULT_PAGE_TITLE;
  }
  /** Link de prova no rodapé: abre a página dentro do app; com modificador, deixa o navegador abrir. */
  followTrackLink(event: MouseEvent, track: ExamTrack) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    this.openCoursePage(track);
  }
  /** Troca a trilha ativa pelo seletor do topo e recarrega a visão atual no novo contexto. */
  onSelectTrack(track: ExamTrack) {
    if (this.saving() || this.authBusy() || this.curationBusy() || this.practiceBusy() || !this.leaveExam(() => this.onSelectTrack(track))) return;
    const changed = this.tracks.select(track.id);
    if (!changed) return;
    forgetHomeSnapshot();
    if (this.trackView() || this.publicPage()) {
      this.openCoursePage(track);
      return;
    }
    if (!destinationAvailable(this.destination(), this.capabilities())) {
      this.back();
      return;
    }
    this.appliedFilters = { q: "", topic: "", area: "", year: "", origin: this.appliedFilters.origin };
    this.restoreFilterFields();
    this.catalogOffset.set(0);
    if (this.question()) {
      this.back();
      return;
    }
    if (this.onCatalog()) {
      void this.loadCatalog(false, 0, "replace", this.appliedFilters);
    }
  }
  /** "Abrir o banco de questões" ou uma área na página do curso: entra no banco filtrado pela trilha. */
  studyFromTrack(target: { trackId: string; area?: string }) {
    this.tracks.select(target.trackId);
    forgetHomeSnapshot();
    this.appliedFilters = { q: "", topic: "", area: target.area ?? "", year: "", origin: "" };
    this.restoreFilterFields();
    this.catalogOffset.set(0);
    this.back();
  }
  /** Edição pedida em "Fazer a prova" da página da edição; abre a confirmação dela direto. */
  requestedEditionId = signal<string | null>(null);
  openEditionsForTrack(target: { trackId: string; editionId?: string }) {
    this.tracks.select(target.trackId);
    forgetHomeSnapshot();
    this.openPractice("provas");
    // openPractice pode esperar confirmação (prova em andamento); só marca se a troca aconteceu.
    if (this.practiceView()) this.requestedEditionId.set(target.editionId ?? null);
  }
  /** Área cujo baralho os flashcards abrem direto; só vale para a abertura vinda da Biblioteca. */
  flashcardsArea = signal<string | null>(null);
  openFlashcards(area: string | null) {
    this.openStudy("flashcards");
    // openStudy pode esperar uma confirmação (prova em andamento); só marca a área se a troca aconteceu.
    if (location.pathname === SECTION_PATHS.flashcards) this.flashcardsArea.set(area);
  }
  /** Conquistas, biblioteca e flashcards: mesmo fluxo das discursivas. */
  openStudy(view: StudyView, path: string = SECTION_PATHS[view]) {
    if (this.saving() || this.authBusy() || this.curationBusy() || this.practiceBusy() || !this.leaveExam(() => this.openStudy(view, path))) return;
    this.flashcardsArea.set(null);
    this.beginSectionChange();
    this.swapView(() => {
      this.question.set(null);
      this.accountView.set(null);
      this.curationView.set(false);
      this.reviewView.set(false);
      this.reviewReturn.set(false);
      this.practiceView.set(false);
      this.studyView.set(view);
    });
    this.setPath(path);
    this.focusMain();
  }
  /** Questão oficial aberta a partir do núcleo por área: sai da Biblioteca para o banco. */
  openQuestionFromStudy(id: string) {
    if (this.saving() || this.authBusy() || this.curationBusy() || this.practiceBusy()) return;
    void this.open(id);
  }
  /** Meu perfil: dados e senha da própria conta. */
  openProfile() {
    if (this.session().mode !== "account" || this.saving() || this.authBusy() || this.curationBusy() || this.practiceBusy() || !this.leaveExam(() => this.openProfile()))
      return;
    this.beginSectionChange();
    this.swapView(() => {
      this.question.set(null);
      this.accountView.set(null);
      this.curationView.set(false);
      this.reviewView.set(false);
      this.reviewReturn.set(false);
      this.practiceView.set(false);
      this.homeView.set(false);
      this.profileView.set(true);
    });
    this.setPath("/perfil");
    this.focusMain();
  }
  profileAccountChanged(account: { email: string; name: string | null }) {
    this.session.set({ mode: "account", ...account });
  }
  private clearStudyState() {
    this.overview.set(null);
    this.fromDiscipline.set(false);
    this.studySession.reset();
    this.sessionError.set("");
    this.reflectionState.set({ dirty: false, saving: false });
    this.discursiveState.set({ dirty: false, saving: false });
    forgetHomeSnapshot();
    this.engagement.clear();
    this.adminView.set(false);
    this.profileView.set(false);
    this.discursiveView.set(false);    this.studyView.set(null);
    this.leavePublicPages();
    this.requestedEditionId.set(null);
    if (this.identityGeneration > 0 && this.practiceView()) {
      this.practiceAttemptId.set(null);
      this.practiceItemPosition.set(1);
      this.writePracticeAddress("replace");
    }
    this.practiceBusy.set(false);
    this.reviewView.set(false);
    this.reviewReturn.set(false);
    this.reviewCurrentVersion.set(null);
    this.reviewPosition = { topic: "", offset: 0 };
    this.curationView.set(false);
    this.canCurate.set(false);
    this.curationBusy.set(false);
    this.identityGeneration++;
    this.requestNumber++;
    this.rows.set([]);
    this.catalogTopics.set([]);
    this.catalogAreas.set([]);
    this.catalogYears.set([]);
    this.catalogUnclassified.set(0);
    this.catalogTotal.set(0);
    this.catalogAnswered.set(0);
    this.catalogOfficial.set(false);
    this.catalogSources.set([]);
    this.lastCatalogRequest = null;
    this.question.set(null);
    this.selected = "";
    this.restoreFilterFields();
    this.error.set("");
    this.editing.set(false);
    this.loading.set(false);
    this.saving.set(false);
  }
  async authenticate(credentials: Credentials) {
    const mode = this.accountView();
    if (!mode || this.authBusy() || this.saving()) return;
    const transition = ++this.identityTransition;
    this.authBusy.set(true);
    this.authError.set("");
    this.accountNotice.set("");
    this.clearStudyState();
    try {
      const session = await this.api<SessionStatus>(`auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(credentials),
      });
      this.identityChannel?.postMessage({ type: "identity-changed" });
      if (transition !== this.identityTransition) {
        await this.refreshIdentity(false);
        return;
      }
      this.clearStudyState();
      this.session.set(session);
      void this.mascot.sync(session.mode);
      void this.engagement.refresh();
      await this.loadCurationAccess(transition);
      if (transition !== this.identityTransition) return;
      this.readSectionAddress();
      this.accountNotice.set(
        mode === "register"
          ? "Conta criada. Suas respostas confirmadas foram mantidas."
          : "Você entrou na sua conta. Seu histórico está disponível.",
      );
      await this.loadCatalog(true, this.catalogOffset(), "replace", this.appliedFilters);
      this.focusMain();
    } catch (err) {
      if (transition !== this.identityTransition) {
        await this.refreshIdentity(false);
        return;
      }
      this.authError.set(this.message(err));
      // A lost response may have applied its cookie. Reconcile before showing study data.
      await this.reconcileSession(transition);
    } finally {
      credentials.password = "";
      if (transition === this.identityTransition) this.authBusy.set(false);
    }
  }
  async logout() {
    if (this.authBusy() || this.saving() || this.curationBusy() || this.practiceBusy() || !this.leaveExam(() => void this.logout())) return;
    const transition = ++this.identityTransition;
    this.authBusy.set(true);
    this.authError.set("");
    this.accountNotice.set("");
    this.clearStudyState();
    try {
      const session = await this.api<SessionStatus>("auth/logout", {
        method: "POST",
      });
      this.identityChannel?.postMessage({ type: "identity-changed" });
      if (transition !== this.identityTransition) {
        await this.refreshIdentity(false);
        return;
      }
      this.clearStudyState();
      this.session.set(session);
      void this.mascot.sync(session.mode);
      void this.engagement.refresh();
      await this.loadCurationAccess(transition);
      if (transition !== this.identityTransition) return;
      this.setPath(isPracticePath(location.pathname) ? location.pathname : "/questoes", "replace");
      this.readSectionAddress();
      this.accountNotice.set(
        "Você saiu da conta. Seu histórico continua guardado para o próximo acesso.",
      );
      await this.loadCatalog(true, this.catalogOffset(), "replace", this.appliedFilters);
      this.focusMain();
    } catch (err) {
      if (transition !== this.identityTransition) {
        await this.refreshIdentity(false);
        return;
      }
      const message = this.message(err);
      await this.reconcileSession(transition);
      if (transition === this.identityTransition && !this.bootError()) {
        if (this.session().mode === "account") this.sessionError.set(message);
        else
          this.accountNotice.set(
            "Você saiu da conta. Seu histórico continua guardado para o próximo acesso.",
          );
      }
    } finally {
      if (transition === this.identityTransition) this.authBusy.set(false);
    }
  }
  private async reconcileSession(transition: number) {
    const previous = this.session();
    try {
      const session = await this.api<SessionStatus>("session", {
        method: "POST",
      });
      if (transition !== this.identityTransition) return;
      this.session.set(session);
      void this.mascot.sync(session.mode);
      void this.engagement.refresh();
      await this.loadCurationAccess(transition);
      if (transition !== this.identityTransition) return;
      if (
        previous.mode !== session.mode ||
        (previous.mode === "account" &&
          session.mode === "account" &&
          previous.email !== session.email)
      ) {
        // Only an auth operation's reconciliation can broadcast a newly discovered change.
        // refreshIdentity never rebroadcasts, so receiving tabs cannot form a loop.
        this.identityChannel?.postMessage({ type: "identity-changed" });
      }
      if (session.mode === "account") {
        this.readSectionAddress();
        this.authError.set("");
      } else if (!this.accountView()) {
        this.setPath(isPracticePath(location.pathname) ? location.pathname : "/questoes", "replace");
        this.readSectionAddress();
      }
      if (!this.accountView()) await this.loadCatalog(true, this.catalogOffset(), "replace", this.appliedFilters);
    } catch {
      if (transition !== this.identityTransition) return;
      this.session.set({ mode: "guest" });
      this.bootError.set(
        "Não foi possível confirmar sua sessão. Tente abrir o caderno novamente.",
      );
    }
  }
  readonly editionHeading = editionHeading;
  readonly hasEdition = hasEdition;
  readonly rowLabel = catalogRowLabel;
  readonly rowMeta = catalogRowMeta;
  /** Gabarito definitivo ou o único publicado, sem atribuir a banca (vale para Inep, SBC e Fundatec). */
  // Posição só faz sentido quando a questão veio do catálogo atual.
  position() {
    const q = this.question();
    if (!q || this.fromDiscipline() || this.reviewReturn()) return null;
    const context = this.publicQuestion();
    if (context) return {index: context.position - 1, total: context.total};
    const index = this.rows().findIndex((row) => row.id === q.id);
    return index < 0 ? null : { index: this.catalogOffset() + index, total: this.catalogTotal() };
  }
  nextQuestion() {
    const q = this.question();
    if (!q || this.fromDiscipline() || this.reviewReturn() || this.studySession.reviewing(q.id)) return null;
    // Na página pública, a próxima é a seguinte da prova (openNext segue o endereço dela).
    const context = this.publicQuestion();
    if (context) return context.next ? { id: "", title: context.next.title } : null;
    const index = this.rows().findIndex((row) => row.id === q.id);
    if (index < 0) return null;
    return this.rows()[index + 1] ?? (this.catalogOffset() + index + 1 < this.catalogTotal() ? { id: "", title: "da próxima página" } : null);
  }
  private message(err: unknown) {
    return err instanceof Error
      ? err.message
      : "Falha de conexão. Tente novamente.";
  }
  // Troca de tela com View Transition quando disponível. O estado muda dentro
  // do callback e é renderizado na hora, para o navegador capturar o "depois".
  // O callback roda um quadro depois: se a identidade ou a requisição mudaram
  // nesse intervalo, o estado antigo não é aplicado.
  private beginSectionChange() {
    this.catalogAnchor = undefined;
    this.sessionError.set("");
    this.requestNumber++;
    this.sectionGeneration++;
    this.loading.set(false);
  }
  private swapView(update: () => void, stillCurrent = () => true) {
    const generation = this.identityGeneration;
    const section = this.sectionGeneration;
    const apply = () => {
      if (generation !== this.identityGeneration || section !== this.sectionGeneration || !stillCurrent()) return;
      this.adminView.set(false);
      this.discursiveView.set(false);
      this.answerKeyView.set(false);
      this.leavePublicPages();
      this.requestedEditionId.set(null);
      this.studyView.set(null);
      this.profileView.set(false);
      update();
    };
    if (this.question() || !document.startViewTransition || lessMotion()) {
      apply();
      return;
    }
    const transition = document.startViewTransition(() => {
      apply();
      this.appRef.tick();
    });
    // Se a janela mudar de tamanho, o navegador pula a animação.
    void transition?.ready?.catch(() => undefined);
  }
  /** Nova seção começa do topo: o foco sozinho não rola se o rodapé já estava à vista. */
  private focusMain() {
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: "instant" });
      document.getElementById("content")?.focus({ preventScroll: true });
    }, 0);
  }
  skipToContent(event: Event) {
    event.preventDefault();
    this.focusMain();
  }
}
type PracticeSection = "treino" | "provas";
type StudyView = "conquistas" | "biblioteca" | "flashcards";
const STUDY_LABELS: Record<StudyView, string> = { conquistas: "Conquistas", biblioteca: "Biblioteca", flashcards: "Flashcards" };
function isPracticePath(path: string) {
  return path === "/treino" || path === "/provas";
}

bootstrapApplication(App, {
  // Os recortes das questões vêm em 200 dpi de propósito: a mesma imagem
  // serve à leitura e à ampliação. O aviso de imagem maior que a exibida
  // não se aplica a eles.
  providers: [
    { provide: IMAGE_CONFIG, useValue: { disableImageSizeWarning: true } },
  ],
}).catch(console.error);
