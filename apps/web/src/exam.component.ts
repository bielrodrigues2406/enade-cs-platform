import { TrackService } from "./track.service";
import { ReadingChoiceComponent } from "./reading-choice.component";
import { ReadingLayout } from "./question-reading";
import { EliminationComponent } from "./elimination.component";
import { QuestionGesturesDirective, type LetterKey } from "./question-gestures.directive";
import { Scratchpad } from "./answer-marks";
import { ResumeService } from "./resume.service";
import { CatalogReviewComponent } from "./catalog-review.component";
import type { RetryPart } from "./exam.types";
import { optionLetter, hasOptionText } from "./question-options";
import { QuestionConceptsComponent } from "./question-concepts.component";
import { requestJson, ApiRequestError as PracticeError } from "./api-request";
import { MascotComponent } from "./mascot.component";
import {
  afterNextRender, Component, ElementRef, EventEmitter, HostListener, Injector, Input, Output,
  ViewChild, computed, inject, signal, type SimpleChanges,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NgTemplateOutlet } from "@angular/common";
import { ChoiceService } from "./choice-dialog";
import { EngagementService } from "./engagement.service";
import { QuestionContentComponent } from "./question-content.component";
import { DiscursiveComponent } from "./discursive.component";
import type {
  Edition, EditionList, FormatAvailability, PracticeAvailability, PracticeView, PracticeItem, PracticeAnswer, PracticeSource,
} from "./exam.types";
import { formatMinutesLabel, courseLabel, supportsEnade2026Format, withTrackParam } from "./exam-tracks";
import { AREA_SIMULATION_LIMIT, attemptLabel, chooseAreaSimulation, type PracticeRequest } from "./practice-request";
import { keyLabel } from "./public-pages";

/** Folga para o servidor encerrar a prova depois do prazo (igual à da API). */
const DEADLINE_GRACE_MS = 16000;
/** A partir daqui o cronômetro pede atenção. */
const WARNING_MS = 15 * 60000;
/** Acima desta largura a folha de respostas fica ao lado da questão; abaixo, vira folha de baixo. */
const SIDE_SHEET_MIN_WIDTH = 1000;


/** Tempo restante em h:mm:ss. */
export function clock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${Math.floor(total / 3600)}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
}


@Component({
  selector: "app-exam",
  imports: [ReadingChoiceComponent, EliminationComponent, QuestionGesturesDirective, CatalogReviewComponent, MascotComponent, FormsModule, NgTemplateOutlet, QuestionContentComponent, DiscursiveComponent, QuestionConceptsComponent],
  templateUrl: "./exam.component.html",
  styleUrl: "./exam.component.css",
})
export class ExamComponent {
  readonly selection = inject(TrackService);
  private readonly bookmarks = inject(ResumeService);
  readonly optionLetter = optionLetter;
  private readonly scratchpad = new Scratchpad();
  readonly marks = computed(() => this.scratchpad.forQuestion(this.current()?.question.id ?? ""));

  shortcut({ index, strike }: LetterKey) {
    const item = this.current();
    const option = item?.question.options[index];
    if (!item || !option || this.isWithdrawn(item) || this.attempt()?.state !== "IN_PROGRESS") return;
    const marks = this.marks();
    if (strike || marks.active()) {
      if (option.id !== this.draftOption()) marks.toggle(option.id);
    } else {
      this.selectOption(option.id);
    }
  }
  private readonly layout = inject(ReadingLayout);
  readonly inline = computed(() => {
    const item = this.current();
    return item && !this.isWithdrawn(item) ? this.layout.inline(item.question) : null;
  });
  readonly hasOptionText = hasOptionText;
  /** Treino parcial ou provas completas: muda só a tela de escolha. */
  @Input() section: "treino" | "provas" = "treino";
  @Input() fromBank = false;
  @Output() returnToBank = new EventEmitter<void>();
  @Input() trackId: string | null = null;
  @Input() requestedEditionId: string | null = null;
  @Input() attemptId: string | null = null;
  @Input() itemPosition = 1;
  @Output() locationChange = new EventEmitter<{ attemptId: string | null; position: number }>();
  @Output() requestedEditionHandled = new EventEmitter<void>();
  @Output() busyChange = new EventEmitter<boolean>();
  @Output() browse = new EventEmitter<void>();
  /** Caminho da Biblioteca (lição ou área) pedido pela correção. */
  @Output() library = new EventEmitter<string>();
  /** Depois da prova completa: ver o padrão de resposta e se autoavaliar. */
  @Output() discursiveStudy = new EventEmitter<void>();
  /** Prova completa com o cronômetro correndo (o shell pede confirmação para sair). */
  @Output() examRunningChange = new EventEmitter<boolean>();
  @ViewChild("finishDialog") finishDialog?: ElementRef<HTMLDialogElement>;
  @ViewChild("editionDialog") editionDialog?: ElementRef<HTMLDialogElement>;
  @ViewChild("sheetDialog") private sheetDialog?: ElementRef<HTMLDialogElement>;
  @ViewChild(DiscursiveComponent) private discursive?: DiscursiveComponent;
  private host: ElementRef<HTMLElement> = inject(ElementRef);
  private injector = inject(Injector);
  private choice = inject(ChoiceService);
  readonly engagement = inject(EngagementService);
  availability = signal<PracticeAvailability | null>(null);
  attempt = signal<PracticeView | null>(null);
  formatAvailability = signal<FormatAvailability | null>(null);
  formatLoading = signal(false);
  formatError = signal("");
  discursiveState = signal({ dirty: false, saving: false });
  discursiveNavigating = signal(false);
  discursiveNavigationSaveFailed = signal(false);
  discursiveIndex = computed(() => this.attempt()?.discursive?.findIndex((row) => row.id === this.discursiveOpen()) ?? -1);
  private pendingFormatRequest: string | null = null;
  position = signal(1);
  /** 1 ao avançar, -1 ao voltar: a próxima questão entra pelo lado certo. */
  stepDirection = signal(1);
  loading = signal(false);
  saving = signal(false);
  error = signal("");
  conflict = signal(false);
  dirty = signal(false);
  // A failed response may already have committed. Keep controls and exit guards
  // locked until the exact pending operation is acknowledged or reloaded.
  saveUncertain = signal(false);
  draftOption = signal<string | null>(null);
  draftMarked = signal(false);
  reviewing = signal(false);
  discardOpen = signal(false);
  /** Folha de respostas ao lado da questão (computador) ou em folha de baixo (celular). */
  readonly wide = signal(window.innerWidth > SIDE_SHEET_MIN_WIDTH);
  size = 20;
  area = "";
  source: PracticeSource = "OFFICIAL_ONLY";
  readonly sourceOptions = computed(() => {
    const data = this.availability();
    const options: { value: PracticeSource; label: string }[] = [];
    if (data?.officialOnly?.total || !data?.total) options.push({ value: "OFFICIAL_ONLY", label: "Só oficiais" });
    if (!data?.officialOnly || data.total > data.officialOnly.total) {
      options.push({ value: "OFFICIAL", label: data?.officialOnly?.total === 0 ? "Autorais" : "Oficiais e autorais" });
    }
    if (data?.generated?.total) {
      if (data.total) options.push({ value: "MIXED", label: "Todas, incluindo IA" });
      options.push({ value: "GENERATED", label: "Só geradas por IA" });
    }
    return options;
  });
  /** Treino com tempo (minutos por questão vêm da API). */
  timed = false;
  // Prova completa da edição (SIM-1).
  editions = signal<EditionList | null>(null);
  chosenEdition = signal<Edition | null>(null);
  /** Edição pedida pela página dela quando já existe uma tentativa em andamento. */
  blockedEdition = signal<Edition | null>(null);
  /** Filtro por curso na seção Provas completas ("" = todas). */
  editionFilter = signal("");
  readonly editionCourse = (edition: Pick<Edition, "modality"> & { area?: string }) => courseLabel(edition.modality, edition.area);
  editionCourses = computed(() => [...new Set((this.editions()?.editions ?? []).map(this.editionCourse))]);
  visibleEditions = computed(() => {
    const filter = this.editionFilter();
    return (this.editions()?.editions ?? []).filter((e) => !filter || this.editionCourse(e) === filter);
  });
  discursiveOpen = signal<string | null>(null);
  now = signal(Date.now());
  /** Ritmo local: conta apenas o tempo ativo neste item e nunca sugere alternativa. */
  paceSeconds = signal(0);
  paceDismissed = signal(false);
  private pacePosition = 0;
  private paceAttempt = "";
  private paceShown = new Set<string>();

  showPace() {
    const data = this.attempt();
    return data?.kind === "PARTIAL" && data.state === "IN_PROGRESS" && !!data.deadlineAt
      && !data.pausedAt && !this.discursiveOpen() && this.paceSeconds() >= 360 && !this.paceDismissed();
  }

  dismissPace() {
    this.paceShown.add(`${this.paceAttempt}:${this.pacePosition}`);
    this.paceDismissed.set(true);
  }

  async markAndContinue() {
    if (this.protectedState()) return;
    this.draftMarked.set(true);
    this.dirty.set(true);
    await this.save();
    if (this.protectedState() || this.error()) return;
    this.dismissPace();
    const data = this.attempt();
    if (!data) return;
    if (this.position() < data.size) this.go(this.position() + 1);
    else this.openFinish();
  }

  private tickPace() {
    const data = this.attempt();
    if (!data || data.kind !== "PARTIAL" || data.pausedAt || this.discursiveOpen() || document.hidden) return;
    this.syncPaceItem();
    this.paceSeconds.update(seconds => seconds + 1);
    if (this.paceSeconds() === 360) this.paceShown.add(`${data.id}:${this.position()}`);
  }

  private syncPaceItem() {
    const data = this.attempt();
    if (!data) return;
    if (this.paceAttempt !== data.id || this.pacePosition !== this.position()) {
      this.paceAttempt = data.id; this.pacePosition = this.position(); this.paceSeconds.set(0);
      this.paceDismissed.set(this.paceShown.has(`${data.id}:${this.position()}`));
    }
  }
  /** Tempo restante do servidor e o instante em que chegou: o relógio local só desconta daí. */
  private clockAt = 0;
  remaining = computed(() => {
    const data = this.attempt();
    if (data?.remainingMs == null || data.state !== "IN_PROGRESS") return null;
    return data.pausedAt ? data.remainingMs : data.remainingMs - (this.now() - this.clockAt);
  });
  readonly clock = clock;
  private ticker: ReturnType<typeof setInterval> | null = null;
  private expiryReload: ReturnType<typeof setTimeout> | null = null;
  private pendingEditionStart: { requestId: string; source: string } | null = null;
  private abort = new AbortController();
  private generation = 0;
  private destroyed = false;
  private lastOperation: "load" | "start" | "format" | "save" | "finish" = "load";
  private pendingSave: { attemptId: string; position: number; body: { optionId: string | null; marked: boolean; baseRevision: number } } | null = null;
  private lastLoadId: string | null = null;
  private pendingStart: { key: string; body: PracticeRequest & { requestId: string } } | null = null;

  ngOnInit() { if (this.attemptId) void this.loadAttempt(this.attemptId); else void this.loadAvailability(); }
  ngOnChanges(changes: SimpleChanges) {
    if (changes["attemptId"] && !changes["attemptId"].firstChange && this.attemptId !== (this.attempt()?.id ?? null)) {
      if (this.attemptId) void this.loadAttempt(this.attemptId); else void this.loadAvailability();
    } else if (changes["trackId"] && !changes["trackId"].firstChange && !this.attempt() && !this.protectedState()) {
      this.area = "";
      this.editionFilter.set("");
      void this.loadAvailability();
    } else if (changes["itemPosition"] && !changes["itemPosition"].firstChange && !this.protectedState()) {
      this.position.set(this.validPosition(this.itemPosition)); this.syncPaceItem(); this.syncDraft();
    } else if (changes["requestedEditionId"] && !changes["requestedEditionId"].firstChange && this.requestedEditionId && !this.loading()) {
      this.consumeRequestedEdition();
    }
  }
  ngOnDestroy() {
    this.pauseOnExit();
    this.destroyed = true; this.generation++; this.abort.abort(); this.stopClock(); this.busyChange.emit(false); this.examRunningChange.emit(false);
  }
  @HostListener("window:beforeunload", ["$event"])
  beforeUnload(event: BeforeUnloadEvent) { if (this.protectedState() || this.running()) { event.preventDefault(); event.returnValue = ""; } }
  /** Fechar ou recarregar a página pausa a prova; as respostas já estão no servidor. */
  @HostListener("window:pagehide")
  pageHide() { this.pauseOnExit(); }
  @HostListener("window:resize")
  resizeSheet() {
    const wide = window.innerWidth > SIDE_SHEET_MIN_WIDTH;
    if (wide === this.wide()) return;
    this.closeSheet();
    this.wide.set(wide);
  }
  protectedState() {
    const discursive = this.discursiveState();
    return this.saving() || this.dirty() || this.saveUncertain() || this.discursiveNavigating()
      || (!this.timeUp() && (discursive.dirty || discursive.saving));
  }
  discursiveChanged(state: { dirty: boolean; saving: boolean }) {
    if (!state.dirty && !state.saving) this.discursiveNavigationSaveFailed.set(false);
    this.discursiveState.set(state); this.emitBusy();
  }
  current() { return this.attempt()?.items.find((item) => item.position === this.position()) ?? null; }
  eligibleCount() { return this.countFor(this.area || null, "count"); }
  unseenCount() { return this.countFor(this.area || null, "unseen"); }
  /** Questões disponíveis na origem escolhida; o misturado soma oficiais e geradas. */
  countFor(area: string | null, field: "count" | "unseen", source = this.source) {
    const data = this.availability();
    if (!data) return 0;
    const official = area ? data.areas.find((row) => row.name === area)?.[field] ?? 0 : field === "count" ? data.total : data.unseen;
    if (source === "OFFICIAL_ONLY") {
      const strict = data.officialOnly;
      if (!strict) return 0;
      return area ? strict.areas.find(row => row.name === area)?.[field] ?? 0 : field === "count" ? strict.total : strict.unseen;
    }
    const gen = data.generated;
    const generated = !gen ? 0 : area ? gen.areas?.find((row) => row.name === area)?.[field] ?? 0 : field === "count" ? gen.total : gen.unseen;
    return source === "OFFICIAL" ? official : source === "GENERATED" ? generated : official + generated;
  }
  sourceChanged() { this.areaChanged(); }
  /** Com área: 5/10/20/30 que caibam e, se o total for outro número, "todas". Sem área: 10/20/30. */
  sizeOptions(): { value: number; label: string }[] {
    const data = this.availability();
    if (!data) return [];
    if (!this.area) return data.sizes.map((value) => ({ value, label: `${value} questões` }));
    const count = this.eligibleCount();
    const options = data.areaSizes.filter((value) => value <= count).map((value) => ({ value, label: `${value} questões` }));
    if (count > 0 && count <= 30 && !data.areaSizes.includes(count)) options.push({ value: count, label: `Todas (${count})` });
    return options;
  }
  /** Ao trocar a área, mantém o tamanho se ele existir nela; senão, o maior possível. */
  areaChanged() {
    const options = this.sizeOptions();
    if (!options.some((option) => option.value === this.size)) this.size = options.at(-1)?.value ?? this.size;
  }
  timedMinutes() { return this.size * (this.availability()?.minutesPerQuestion ?? 4); }
  answered() { return this.attempt()?.items.filter((item) => item.answer.optionId !== null).length ?? 0; }
  marked() { return this.attempt()?.items.filter((item) => item.answer.marked).length ?? 0; }
  isImage(item: PracticeItem) { return item.question.presentation === "IMAGE" && !!item.question.images?.length; }
  isWithdrawn(item: PracticeItem) { return Boolean(item.question.withdrawn || item.withdrawn); }
  outcome(item: PracticeItem, optionId: string) {
    if (!item.result) return null;
    if (item.result.correctOptionId === optionId) return "correct";
    return item.answer.optionId === optionId ? "wrong" : null;
  }
  correctText(item: PracticeItem) { return this.isImage(item) || this.isWithdrawn(item) ? item.result?.correctOptionId ?? "" : item.question.options.find((option) => option.id === item.result?.correctOptionId)?.text ?? ""; }
  dateLabel(date: string | null) { return date ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(date)) : ""; }
  private alive(generation: number) { return !this.destroyed && generation === this.generation; }
  private emitBusy() { this.busyChange.emit(this.protectedState()); }
  private async api<T>(path: string, init: RequestInit = {}, base = "/api/practice"): Promise<T> {
    return requestJson<T>(base + path, { ...init, signal: this.abort.signal, headers: { "Content-Type": "application/json" } });
  }
  private message(error: unknown) { return error instanceof Error ? error.message : "Verifique a conexão e tente novamente."; }
  showEnade2026Format() { return !this.selection.program() && supportsEnade2026Format(this.trackId); }
  durationLabel(minutes: number | null | undefined) { return formatMinutesLabel(minutes); }

  async loadFormat(generation = this.generation) {
    if (!this.showEnade2026Format()) {
      this.formatAvailability.set(null);
      this.formatLoading.set(false);
      this.formatError.set("");
      return;
    }
    this.formatLoading.set(true); this.formatError.set("");
    try {
      const data = await this.api<FormatAvailability>("", {}, "/api/formats/enade-2026");
      if (this.alive(generation)) this.formatAvailability.set(data);
    } catch (error) {
      if (this.alive(generation)) this.formatError.set(this.message(error));
    } finally { if (this.alive(generation)) this.formatLoading.set(false); }
  }
  async confirmFormat() {
    if (await this.choice.confirm({ title: "Começar o simulado no formato 2026?",
      message: "15 objetivas de Formação Geral, 30 específicas e uma discursiva de provas anteriores. São quatro horas, com pausa. O gabarito aparece ao finalizar. É uma montagem autoral, não a prova oficial de 2026.",
      cancel: "Voltar às provas", confirm: "Começar simulado" })) await this.startFormat();
  }
  async startFormat() {
    if (this.saving() || !this.formatAvailability()?.available || this.availability()?.active) return;
    this.pendingFormatRequest ??= crypto.randomUUID();
    const generation = this.generation;
    this.saving.set(true); this.error.set(""); this.lastOperation = "format"; this.emitBusy();
    try {
      const data = await this.api<PracticeView>("/attempts", {method:"POST",body:JSON.stringify({requestId:this.pendingFormatRequest})}, "/api/formats/enade-2026");
      if (this.alive(generation)) {
        this.pendingFormatRequest = null; this.applyAttempt(data,1);
        this.locationChange.emit({attemptId:data.id,position:1});
      }
    } catch (error) { if (this.alive(generation)) { this.error.set(this.message(error)); void this.loadFormat(generation); } }
    finally { if (this.alive(generation)) { this.saving.set(false); this.emitBusy(); } }
  }

  async loadAvailability() {
    if (this.protectedState()) return;
    this.pauseOnExit();
    const generation = ++this.generation;
    void this.loadFormat(generation);
    this.loading.set(true); this.error.set(""); this.lastOperation = "load";
    this.attempt.set(null); this.reviewing.set(false); this.lastLoadId = null;
    try {
      const [data, editions] = await Promise.all([
        this.api<PracticeAvailability>(withTrackParam("", this.trackId, this.selection.program()?.id)),
        this.api<EditionList>(withTrackParam("", this.trackId, this.selection.program()?.id), {}, "/api/editions"),
      ]);
      if (this.alive(generation)) {
        this.availability.set(data);
        if (!this.sourceOptions().some(option => option.value === this.source)) {
          this.source = this.sourceOptions()[0]?.value ?? "OFFICIAL_ONLY";
        }
        this.editions.set(editions); this.chosenEdition.set(null);
        this.blockedEdition.set(null);
        this.loading.set(false);
        this.locationChange.emit({ attemptId: null, position: 1 });
        if (this.requestedEditionId && this.section === "provas") {
          this.consumeRequestedEdition();
        } else {
          this.focusContent();
        }
      }
    } catch (error) { if (this.alive(generation)) this.error.set(this.message(error)); }
    finally { if (this.alive(generation)) this.loading.set(false); }
  }
  private consumeRequestedEdition() {
    if (!this.requestedEditionId || this.section !== "provas" || this.attempt()) return;
    const list = this.editions();
    if (!list) return;
    const target = list.editions.find((edition) => edition.id === this.requestedEditionId) ?? null;
    this.requestedEditionHandled.emit();
    if (!target) { this.focusContent(); return; }
    if (this.availability()?.active) {
      this.blockedEdition.set(target);
      this.focusContent();
      return;
    }
    this.editionFilter.set("");
    this.chosenEdition.set(target);
    afterNextRender(() => {
      const dialog = this.editionDialog?.nativeElement;
      if (dialog && !dialog.open && this.chosenEdition()?.id === target.id) dialog.showModal();
    }, { injector: this.injector });
  }
  async openAttempt(id: string) {
    if (this.protectedState()) return;
    await this.loadAttempt(id, 1);
    if (this.attempt()?.id === id) this.locationChange.emit({ attemptId: id, position: this.position() });
  }
  private async loadAttempt(id: string, requestedPosition = this.itemPosition) {
    this.lastLoadId = id;
    const generation = ++this.generation;
    this.loading.set(true); this.error.set(""); this.lastOperation = "load";
    try {
      const data = await this.api<PracticeView>("/" + encodeURIComponent(id));
      if (!this.alive(generation)) return;
      const position = this.resumePosition(data, requestedPosition);
      this.applyAttempt(data, position);
      if (this.attemptId === id && position !== requestedPosition) this.locationChange.emit({ attemptId: id, position });
    } catch (error) { if (this.alive(generation)) { this.attempt.set(null); this.error.set(this.message(error)); } }
    finally { if (this.alive(generation)) this.loading.set(false); }
  }
  private resumePosition(data: PracticeView, requested: number) {
    if (!data.fromCatalog || data.state !== "IN_PROGRESS" || requested !== 1) return requested;
    const version = this.bookmarks.practiceVersion(data.id);
    return data.items.find(item => item.question.id === version)?.position
      ?? data.items.find(item => !item.answer.optionId)?.position ?? 1;
  }

  /** Treino montado no formulário: área, quantidade e cronômetro. */
  start() {
    if (this.eligibleCount() < this.size) return;
    void this.begin({ area: this.area || null, size: this.size, timed: this.timed, ...(this.source === "OFFICIAL" ? {} : { source: this.source }) });
  }
  /** Simulado de uma área: até 30 questões; a pessoa escolhe se corre o cronômetro. */
  async simulateArea(row: { name: string; count: number }) {
    const request = await chooseAreaSimulation(this.choice, row.name, this.countFor(row.name, "count"), this.availability()?.minutesPerQuestion, this.source);
    if (request) void this.begin(request);
  }
  /** Erros do estudo livre que já passaram do intervalo de revisão. */
  practiceErrors() { void this.begin({ area: null, focus: "ERRORS" }); }
  retrySelection(retryPart: RetryPart) {
    const data = this.attempt();
    if (data?.state === "COMPLETED") void this.begin({ area: null, focus: "RETRY", retryOf: data.id, retryPart, track: data.track });
  }
  retryCount(count: number) { return count > 30 ? "até 30" : String(count); }
  readonly attemptLabel = attemptLabel;
  simulationSize(count: number) { return Math.min(count, AREA_SIMULATION_LIMIT); }
  /**
   * Cria o treino. Repetir o mesmo pedido (como em "Tentar novamente") reusa o
   * requestId: se a resposta anterior se perdeu, o servidor devolve o mesmo treino.
   */
  private async begin(request?: PracticeRequest) {
    if (this.saving()) return;
    const scoped = request ? { ...request, program: this.selection.program()?.id, ...(this.trackId && request.track === undefined ? { track: this.trackId } : {}) } : undefined;
    const key = scoped && JSON.stringify(scoped);
    if (scoped && this.pendingStart?.key !== key) this.pendingStart = { key: key!, body: { ...scoped, requestId: crypto.randomUUID() } };
    if (!this.pendingStart) return;
    const generation = this.generation;
    this.saving.set(true); this.error.set(""); this.lastOperation = "start"; this.emitBusy();
    try {
      const data = await this.api<PracticeView>("", { method: "POST", body: JSON.stringify(this.pendingStart.body) });
      if (this.alive(generation)) { this.applyAttempt(data, 1); this.pendingStart = null; this.locationChange.emit({ attemptId: data.id, position: 1 }); }
    } catch (error) {
      if (this.alive(generation)) {
        this.error.set(this.message(error));
        // A lost response may already have created the active attempt.
        try { const data = await this.api<PracticeAvailability>(withTrackParam("", this.trackId, this.selection.program()?.id)); if (this.alive(generation)) this.availability.set(data); } catch {}
      }
    } finally { if (this.alive(generation)) { this.saving.set(false); this.emitBusy(); } }
  }
  /** Começa a prova da edição escolhida; repetir a mesma solicitação devolve a mesma prova. */
  async startEdition() {
    const edition = this.chosenEdition();
    if (!edition || this.saving()) return;
    if (this.pendingEditionStart?.source !== edition.id) this.pendingEditionStart = { requestId: crypto.randomUUID(), source: edition.id };
    const { requestId, source } = this.pendingEditionStart;
    const generation = this.generation;
    this.saving.set(true); this.error.set(""); this.emitBusy();
    try {
      const data = await this.api<PracticeView>(`/${source}/attempts`, { method: "POST", body: JSON.stringify({ requestId }) }, "/api/editions");
      if (this.alive(generation)) { this.applyAttempt(data, 1); this.pendingEditionStart = null; this.locationChange.emit({ attemptId: data.id, position: 1 }); }
    } catch (error) {
      if (this.alive(generation)) this.error.set(this.message(error));
    } finally { if (this.alive(generation)) { this.saving.set(false); this.emitBusy(); } }
  }
  missingLabel(edition: Edition) {
    const list = edition.missing;
    if (!list.length) return "";
    if (list.length === 1) return `Questão ${list[0]} indisponível nesta edição.`;
    const names = list.length > 3
      ? `${list.length} questões`
      : `Questões ${list.slice(0, -1).join(", ")} e ${list.at(-1)}`;
    return `${names} indisponíveis nesta edição.`;
  }
  /** "20 out", para o cartão da edição. */
  shortDate(iso: string) {
    return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" }).format(new Date(iso)).replace(".", "");
  }
  /** No treino, o histórico mostra só treinos; provas e formato têm seus cartões. */
  partialRecent(data: PracticeAvailability) {
    return data.recent.filter((row) => !row.kind || row.kind === "PARTIAL");
  }

  readonly keyLabel = keyLabel;

  reviewDiscursive(id: string) {
    this.reviewing.set(true); this.openDiscursiveItem(id);
  }
  openDiscursiveItem(id: string) {
    if (this.protectedState() || !this.attempt()?.discursive?.some((row) => row.id === id)) return;
    this.discursiveOpen.set(id); this.discursiveNavigationSaveFailed.set(false); this.error.set("");
    this.focusContent();
  }
  discursiveNavigationDisabled(): boolean {
    return this.saving() || this.saveUncertain() || this.discursiveNavigating() || this.timeUp()
      || !this.discursive?.detail() || this.discursive.busy();
  }
  async stepDiscursive(direction: -1 | 1): Promise<void> {
    const data = this.attempt(), currentId = this.discursiveOpen(), editor = this.discursive;
    const generation = this.generation;
    const index = this.discursiveIndex();
    if (!data || !editor || index < 0 || this.discursiveNavigationDisabled()) return;
    this.discursiveNavigating.set(true); this.discursiveNavigationSaveFailed.set(false); this.emitBusy();
    try {
      const saved = await editor.saveBeforeLeave();
      if (!this.alive(generation)) return;
      if (!saved) { this.discursiveNavigationSaveFailed.set(true); return; }
      if (this.attempt() !== data || this.discursiveOpen() !== currentId || this.timeUp()) return;
      // Os guards continuam ativos durante o salvamento; só liberam a troca confirmada.
      this.discursiveNavigating.set(false);
      const next = data.discursive?.[index + direction];
      if (next) this.openDiscursiveItem(next.id);
      else if (direction === -1) this.go(data.size);
      else if (data.state === "IN_PROGRESS") this.openFinish();
      else this.showResult();
    } finally {
      if (this.alive(generation)) { this.discursiveNavigating.set(false); this.emitBusy(); }
    }
  }
  /** O cronômetro só mostra o prazo do servidor; ao zerar, recarrega o resultado registrado. */
  private syncClock() {
    this.stopClock();
    const data = this.attempt();
    if (data?.remainingMs == null || data.state !== "IN_PROGRESS" || data.pausedAt) return;
    this.now.set(Date.now());
    this.ticker = setInterval(() => {
      this.now.set(Date.now());
      this.tickPace();
      if ((this.remaining() ?? 1) <= 0 && !this.expiryReload) {
        const id = data.id;
        this.expiryReload = setTimeout(() => { this.expiryReload = null; this.discursiveOpen.set(null); void this.loadAttempt(id, 1); }, DEADLINE_GRACE_MS);
      }
    }, 1000);
  }
  private stopClock() {
    if (this.ticker) clearInterval(this.ticker);
    if (this.expiryReload) clearTimeout(this.expiryReload);
    this.ticker = null; this.expiryReload = null;
  }
  timeUp() { return (this.remaining() ?? 1) <= 0; }
  /** Prova ou treino cronometrado em andamento, sem pausa. */
  running() { const data = this.attempt(); return Boolean(data?.deadlineAt) && data!.state === "IN_PROGRESS" && !data!.pausedAt; }
  async pause() { await this.setPaused(true); }
  async resume() { await this.setPaused(false); }
  private async setPaused(paused: boolean) {
    const data = this.attempt();
    if (!data || this.protectedState()) return;
    const generation = this.generation;
    this.saving.set(true); this.error.set(""); this.emitBusy();
    try {
      const next = await this.api<PracticeView>(`/${data.id}/${paused ? "pause" : "resume"}`, { method: "POST", body: "{}" });
      if (this.alive(generation)) this.applyAttempt(next, this.position());
    } catch (error) { if (this.alive(generation)) this.error.set(this.message(error)); }
    finally { if (this.alive(generation)) { this.saving.set(false); this.emitBusy(); } }
  }
  /** Saída sem esperar resposta: keepalive deixa o pedido terminar mesmo com a página fechando. */
  private pauseOnExit() {
    if (!this.running()) return;
    const id = this.attempt()!.id;
    this.examRunningChange.emit(false);
    void fetch(`/api/practice/${id}/pause`, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => undefined);
  }
  timeWarning() { const left = this.remaining(); return left !== null && left > 0 && left <= WARNING_MS; }
  private applyAttempt(data: PracticeView, position: number) {
    if (this.attempt()?.id !== data.id) this.scratchpad.reset();
    this.attempt.set(data); this.position.set(this.validPosition(position)); this.syncPaceItem(); this.discursiveOpen.set(null);
    this.clockAt = Date.now(); this.syncClock(); this.examRunningChange.emit(this.running());
    this.discursiveState.set({dirty:false,saving:false});
    this.discursiveNavigating.set(false); this.discursiveNavigationSaveFailed.set(false);
    this.reviewing.set(false); this.conflict.set(false); this.discardOpen.set(false); this.syncDraft(); this.focusContent();
  }
  private validPosition(position: number) { const total = this.attempt()?.size ?? 1; return Number.isInteger(position) && position >= 1 && position <= total ? position : 1; }
  private syncDraft() {
    const data = this.attempt(), item = this.current();
    if (item && data?.fromCatalog && data.state === "IN_PROGRESS") this.bookmarks.rememberPractice(data.id, item.question.id);
    const answer = item?.answer;
    this.draftOption.set(answer?.optionId ?? null); this.draftMarked.set(answer?.marked ?? false); this.dirty.set(false); this.saveUncertain.set(false); this.pendingSave = null; this.emitBusy();
  }
  selectOption(optionId: string | null) {
    if (this.saving() || this.saveUncertain() || this.attempt()?.state !== "IN_PROGRESS" || this.timeUp()) return;
    if (optionId) this.marks().choose(optionId);
    this.draftOption.set(optionId); this.changed();
  }
  setMarked(marked: boolean) {
    if (this.saving() || this.saveUncertain() || this.attempt()?.state !== "IN_PROGRESS") return;
    this.draftMarked.set(marked); this.changed();
  }
  private changed() {
    const answer = this.current()?.answer;
    this.dirty.set(!!answer && (answer.optionId !== this.draftOption() || answer.marked !== this.draftMarked()));
    this.error.set(""); this.conflict.set(false); this.emitBusy();
    if (this.dirty()) void this.save();
  }
  async save() {
    const item = this.current(), data = this.attempt();
    if (!item || !data || !this.dirty() || this.saving() || data.state !== "IN_PROGRESS") return;
    const generation = this.generation;
    const pending = this.pendingSave ?? { attemptId: data.id, position: item.position,
      body: { optionId: this.draftOption(), marked: this.draftMarked(), baseRevision: item.answer.revision } };
    this.pendingSave = pending;
    this.saving.set(true); this.error.set(""); this.conflict.set(false); this.lastOperation = "save"; this.emitBusy();
    try {
      const answer = await this.api<PracticeAnswer & { position: number }>(`/${pending.attemptId}/items/${pending.position}`, { method: "PUT", body: JSON.stringify(pending.body) });
      if (this.alive(generation)) {
        this.attempt.set({ ...data, items: data.items.map((row) => row.position === item.position ? { ...row, answer: { optionId: answer.optionId, marked: answer.marked, revision: answer.revision } } : row) });
        this.dirty.set(false); this.saveUncertain.set(false); this.pendingSave = null;
      }
    } catch (error) { if (this.alive(generation)) { this.dirty.set(true); this.saveUncertain.set(true); this.error.set(this.message(error)); this.conflict.set(error instanceof PracticeError && error.status === 409); } }
    finally { if (this.alive(generation)) { this.saving.set(false); this.emitBusy(); } }
  }
  go(position: number) {
    if (this.protectedState() || position < 1 || position > (this.attempt()?.size ?? 0)) return;
    this.stepDirection.set(position >= this.position() ? 1 : -1);
    this.position.set(position); this.syncPaceItem(); this.discursiveOpen.set(null); this.syncDraft(); this.error.set("");
    this.locationChange.emit({ attemptId: this.attempt()!.id, position });
    this.focusContent();
  }
  private focusContent() {
    afterNextRender(() => {
      if (this.destroyed) return;
      const data = this.attempt();
      const target = !data ? "#practice-setup-title"
        : data.state === "COMPLETED" && !this.reviewing() ? "#practice-result-title"
        : data.state === "IN_PROGRESS" && data.pausedAt ? "#practice-paused-title" : "#practice-position";
      // O título fica fixo. Só movê-lo para o foco mantém a rolagem da questão anterior.
      window.scrollTo({ top: 0, behavior: "instant" });
      this.host.nativeElement.querySelector<HTMLElement>(target)?.focus({ preventScroll: true });
    }, { injector: this.injector });
  }
  showResult() { this.reviewing.set(false); this.focusContent(); }
  beginReview(position = this.position()) { this.reviewing.set(true); this.go(position); }
  /** Nome do que está aberto, para os rótulos de saída. */
  kindLabel(data: PracticeView) { return data.kind === "FORMAT" ? "simulado" : data.edition ? "prova" : data.deadlineAt ? "simulado" : "treino"; }

  /** Nome acessível do botão de saída da barra da prova. */
  exitLabel(data: PracticeView) {
    if (data.state === "COMPLETED") return "Voltar ao resultado";
    const kind = this.kindLabel(data);
    return kind === "prova" ? "Sair da prova" : `Sair do ${kind}`;
  }
  /**
   * O que está aberto, acima da posição: prova e ano, formato ou treino; o
   * detalhe (curso, bloco ou cronômetro) some no celular, onde falta espaço.
   */
  barKicker(data: PracticeView): { name: string; detail: string } {
    if (data.kind === "FORMAT") {
      const block = this.discursiveOpen() ? "Discursiva" : this.position() <= 15 ? "Formação Geral" : "Componente específico";
      return { name: attemptLabel(data), detail: block };
    }
    if (data.edition) return { name: `${data.edition.examFamily} ${data.edition.year}`, detail: this.editionCourse(data.edition) };
    const source = this.current()?.question.provenance;
    if (data.fromCatalog && source) return { name: source.exam.examFamily + " " + source.exam.year, detail: attemptLabel(data) };
    return { name: attemptLabel(data), detail: data.deadlineAt ? "com cronômetro" : "sem cronômetro" };
  }
  positionLabel(data: PracticeView) {
    if (this.discursiveOpen()) return `Discursiva ${this.discursiveIndex() + 1} de ${data.discursive?.length ?? 0}`;
    return `Questão ${this.position()} de ${data.size}`;
  }

  /** Letra marcada na folha, pela ordem das alternativas da questão. */
  answerLetter(item: PracticeItem) {
    if (this.isWithdrawn(item) || !item.answer.optionId) return "";
    const index = item.question.options.findIndex((option) => option.id === item.answer.optionId);
    return index >= 0 ? optionLetter(index) : "";
  }
  sheetCellLabel(item: PracticeItem) {
    const letter = this.answerLetter(item);
    const answer = letter || (item.answer.optionId !== null ? "respondida" : "em branco");
    const result = item.result?.correct === true ? ", certa" : item.result?.correct === false ? ", errada" : "";
    return `Questão ${item.position}, ${answer}${item.answer.marked ? ", marcada para revisar" : ""}${result}`;
  }
  /** Abre a folha de baixo já na questão atual, para seguir dali pelo teclado. */
  openSheet() {
    const sheet = this.sheetDialog?.nativeElement;
    if (!sheet) return;
    sheet.showModal();
    sheet.querySelector<HTMLElement>('[aria-current="step"]')?.focus();
  }
  closeSheet() { this.sheetDialog?.nativeElement.close(); }
  /** Toque fora da folha (no fundo escurecido) fecha a folha. */
  closeSheetOnBackdrop(event: MouseEvent) {
    if (event.target === this.sheetDialog?.nativeElement) this.closeSheet();
  }
  goFromSheet(position: number) { this.closeSheet(); this.go(position); }
  openDiscursiveFromSheet(id: string) { this.closeSheet(); this.openDiscursiveItem(id); }
  finishFromSheet() { this.closeSheet(); this.openFinish(); }
  async showSelection() {
    if (this.protectedState()) return;
    const data = this.attempt();
    if (data?.state === "IN_PROGRESS") {
      const kind = this.kindLabel(data);
      const timed = this.running();
      const choice = await this.choice.choose({
        eyebrow: timed ? "Cronômetro correndo" : "Respostas salvas",
        title: `Sair ${kind === "prova" ? "da" : "do"} ${kind}?`,
        message: timed
          ? "Ao sair, o cronômetro pausa e suas respostas ficam salvas. Você retoma de onde parou."
          : "Suas respostas ficam salvas e você retoma de onde parou. Se já terminou, finalize para ver o resultado.",
        cancel: null,
        actions: [
          { value: "cancel", label: `Cancelar ${kind === "prova" ? "a" : "o"} ${kind}`, kind: "danger-link" },
          { value: "leave", label: timed ? "Pausar e sair" : "Sair", kind: "outline" },
          { value: "finish", label: "Finalizar agora" },
        ],
      });
      if (choice === "finish") { this.openFinish(); return; }
      if (choice === "cancel") { await this.cancelAttempt(data.id, kind); return; }
      if (choice !== "leave") return;
      if (this.running()) { await this.pause(); if (this.running()) return; }
    }
    if (this.fromBank) { this.returnToBank.emit(); return; }
    void this.loadAvailability(); this.locationChange.emit({ attemptId: null, position: 1 });
  }
  /** Apaga o treino em andamento e suas respostas, depois de confirmar. */
  async cancelAttempt(id: string, kind: string) {
    const article = kind === "prova" ? "a" : "o";
    const ok = await this.choice.confirm({
      eyebrow: "Sem volta",
      title: `Cancelar ${article} ${kind}?`,
      message: `As respostas ${kind === "prova" ? "desta" : "deste"} ${kind} são apagadas e não entram no resultado. Use para recomeçar do zero.`,
      cancel: "Voltar",
      confirm: `Cancelar ${article} ${kind}`,
      danger: true,
    });
    if (!ok || this.protectedState()) return;
    const generation = this.generation;
    this.saving.set(true); this.error.set(""); this.emitBusy();
    try {
      await this.api(`/${id}/cancel`, { method: "POST", body: "{}" });
      if (!this.alive(generation)) return;
      this.attempt.set(null); this.examRunningChange.emit(false);
      this.saving.set(false);
      await this.loadAvailability();
      this.locationChange.emit({ attemptId: null, position: 1 });
    } catch (error) { if (this.alive(generation)) this.error.set(this.message(error)); }
    finally { if (this.alive(generation)) { this.saving.set(false); this.emitBusy(); } }
  }
  openFinish() { if (!this.protectedState()) { this.error.set(""); this.finishDialog?.nativeElement.showModal(); } }
  async finish() {
    const data = this.attempt(); if (!data || this.protectedState()) return;
    const generation = this.generation;
    this.saving.set(true); this.error.set(""); this.lastOperation = "finish"; this.emitBusy();
    try {
      const completed = await this.api<PracticeView>(`/${data.id}/finish`, { method: "POST", body: "{}" });
      if (this.alive(generation)) {
        this.finishDialog?.nativeElement.close(); this.applyAttempt(completed, 1);
        void this.engagement.refresh();
        this.locationChange.emit({ attemptId: completed.id, position: 1 });
        this.focusContent();
      }
    } catch (error) { if (this.alive(generation)) { this.error.set(this.message(error)); this.finishDialog?.nativeElement.close(); } }
    finally { if (this.alive(generation)) { this.saving.set(false); this.emitBusy(); } }
  }
  openDiscard() {
    this.discardOpen.set(true);
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>("#practice-discard")?.focus(), 0);
  }
  cancelDiscard() {
    this.discardOpen.set(false);
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>(".practice-error .outline")?.focus(), 0);
  }
  async discardAndReload() {
    const id = this.attempt()?.id; if (!id || this.saving()) return;
    this.dirty.set(false); this.saveUncertain.set(false); this.pendingSave = null; this.discardOpen.set(false); this.emitBusy(); await this.loadAttempt(id);
    this.focusContent();
  }
  retry() { if (this.lastOperation === "format") void this.startFormat(); else if (this.lastOperation === "start") void this.begin(); else if (this.lastOperation === "finish") void this.finish(); else if (this.lastLoadId) void this.loadAttempt(this.lastLoadId); else void this.loadAvailability(); }
}
