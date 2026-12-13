import { EditionRecapComponent, type EditionPlace } from "./edition-recap.component";
import type { CoreAreaSummary } from "./core.types";
import { libraryPath } from "./study-navigation";
import { FormsModule } from "@angular/forms";
import { MascotComponent, type MascotPose } from "./mascot.component";
import { MascotService } from "./mascot.service";
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, computed, inject, signal } from "@angular/core";
import { formatFactsLabel, formatMapLabel, latestFormat, supportsEnade2026Format, withTrackParam, type ExamTrack, type TrackDossier, type TrackFormat } from "./exam-tracks";
import { AREA_SIMULATION_LIMIT, chooseAreaSimulation, type PracticeRequest } from "./practice-request";
import { ChoiceService } from "./choice-dialog";
import { EngagementService } from "./engagement.service";
import { NewsService } from "./news.service";
import { ResumeService, type ResumePlace } from "./resume.service";
import { originLabel } from "./origin-label";
import type { ReviewItem } from "./review.component";
import { recallHomeSnapshot, rememberHomeSnapshot, type AreaProgress, type HomeCatalog, type Notebook, type Progress } from "./home-snapshot";

type Week = { label: string; now: boolean; exam: boolean };

// Data de aplicação do ENADE para bacharelados/CST segundo o Inep (MASTER-SPEC
// §2). Vale só para a trilha ENADE Computação; revalidar a cada edição.
const EXAM_DATE = new Date(2026, 10, 29);
const AFTER_EXAM_DAYS = 14;
const DAY = 86400000;
const MONTHS = "jan fev mar abr mai jun jul ago set out nov dez".split(" ");
/** Abaixo disso, o acerto da área é só um indício: a página avisa. */
const SMALL_SAMPLE = 5;
/** Acerto abaixo disso, com amostra suficiente, marca a área para atenção. */
const LOW_ACCURACY = 0.5;

const range = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, i) => from + i);
const startOfDay = (date: Date) => {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
};
const monday = (date: Date) => {
  const copy = startOfDay(date);
  copy.setDate(copy.getDate() - ((copy.getDay() + 6) % 7));
  return copy;
};

/**
 * Painel de quem já entrou, sempre da prova aberta: capa com saudação; o que
 * fazer agora (treino em andamento, erros prontos, questões a retomar e
 * novas); desempenho por área com simulado de cada uma; andamento e formato
 * da prova ao lado. Contagem regressiva, gabarito 2026 e Biblioteca por peso
 * na prova existem só no ENADE Computação. Usa somente dados reais da pessoa.
 */
@Component({
  imports: [EditionRecapComponent, MascotComponent, FormsModule],
  selector: "app-home",
  templateUrl: "./home.component.html",
  styleUrl: "./home.component.css",
})
export class HomeComponent implements OnChanges {
  private choice = inject(ChoiceService);
  readonly mascot = inject(MascotService);
  readonly introPose = signal<MascotPose | null>(null);
  @Input() sessionMode: "guest" | "account" = "guest";
  /** Prova aberta; sem trilhas carregadas, o painel é o do ENADE Computação. */
  @Input() track: ExamTrack | null = null;
  @Output() browse = new EventEmitter<void>();
  @Output() answerKey = new EventEmitter<void>();
  @Output() review = new EventEmitter<void>();
  @Output() register = new EventEmitter<void>();
  @Output() navigate = new EventEmitter<string>();
  @Output() resumeEdition = new EventEmitter<string>();
  @Output() openQuestion = new EventEmitter<string>();
  @Output() retry = new EventEmitter<ReviewItem>();
  /** Novo treino: simulado de uma área ou os erros prontos. */
  @Output() practice = new EventEmitter<PracticeRequest>();
  /** Retomar o treino ou a prova em andamento. */
  @Output() resume = new EventEmitter<string>();
  /** Tela de treinos (prova completa e treino montado). */
  @Output() practiceHub = new EventEmitter<void>();
  /** Abre Conquistas (meta, sequência, medalhas). */
  @Output() progressHub = new EventEmitter<void>();
  readonly engagement = inject(EngagementService);
  readonly news = inject(NewsService);
  readonly resumePlace = inject(ResumeService);
  /** Abre uma lição da Biblioteca ("Continuar de onde parou"). */
  @Output() lesson = new EventEmitter<{ slug: string; concept: string }>();
  /** Abre a seção Provas completas. */
  @Output() editionsHub = new EventEmitter<void>();

  private readonly now = new Date();
  readonly greeting =
    this.now.getHours() < 5 || this.now.getHours() >= 18
      ? "Boa noite"
      : this.now.getHours() < 12
        ? "Bom dia"
        : "Boa tarde";
  readonly todayChip =
    "HOJE · " +
    new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric" })
      .format(this.now)
      .replace(".", "")
      .replace(",", "")
      .toUpperCase();
  readonly todayLabel = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })
    .format(this.now)
    .replace("-feira", "")
    .toUpperCase();
  private readonly weeksToEnade = this.weeksUntilExam();
  /** Formato vigente da prova aberta (GET /api/tracks/:id). */
  readonly format = signal<TrackFormat | null>(null);
  readonly formatFacts = formatFactsLabel;
  readonly formatMapLabel = formatMapLabel;

  catalog = signal<HomeCatalog | null>(null);
  notebook = signal<Notebook | null>(null);
  progress = signal<Progress | null>(null);
  private abort = new AbortController();

  ngOnInit() {
    const snapshot = recallHomeSnapshot(this.trackId);
    if (snapshot) {
      this.catalog.set(snapshot.catalog);
      this.notebook.set(snapshot.notebook);
      this.progress.set(snapshot.progress);
    }
    void this.load();
    if (this.isEnadeComputing()) void this.loadStudyArea();
  }
  ngOnChanges(changes: SimpleChanges) {
    const change = changes["track"];
    if (change && !change.firstChange && change.previousValue?.id !== change.currentValue?.id) {
      this.catalog.set(null);
      this.notebook.set(null);
      this.progress.set(null);
      this.format.set(null);
      this.studyArea.set(null);
      void this.load();
      if (this.isEnadeComputing()) void this.loadStudyArea();
    }
  }
  private get trackId() {
    return this.track?.id ?? null;
  }
  /** Contagem regressiva, gabarito 2026 e prioridade da Biblioteca são do ENADE Computação. */
  isEnadeComputing() {
    return supportsEnade2026Format(this.trackId);
  }
  /** "POSCOMP" ou "ENADE": a prova que a pessoa está estudando. */
  examName() {
    return this.track?.family.name ?? "ENADE";
  }
  weeks(): Week[] {
    return this.isEnadeComputing() ? this.weeksToEnade : [];
  }
  /** Blocos do formato em células, uma por questão, na ordem da prova. */
  readonly formatParts = computed(() =>
    (this.format()?.blocks ?? []).map((block) => ({
      label: block.label,
      count: `${block.last - block.first + 1} questões`,
      cells: range(block.first - 1, block.last),
    })),
  );
  ngOnDestroy() {
    this.abort.abort();
  }

  editionPlace(): EditionPlace | null {
    const place = this.resumePlace.last();
    if (this.active() || place?.kind !== "question" || !this.track || typeof place.path !== "string") return null;
    if (!place.path.startsWith(this.track.path + "/")) return null;
    return place as EditionPlace;
  }

  localPlace() {
    const place = this.resumePlace.last();
    if (this.active() || !place) return null;
    if (place.kind === "lesson") return this.isEnadeComputing() ? place : null;
    return place.path || (place.trackId && place.trackId !== this.trackId) ? null : place;
  }

  answeredCount() {
    return this.catalog()?.summary.answered ?? 0;
  }
  unansweredCount() {
    return (this.catalog()?.summary.total ?? 0) - this.answeredCount();
  }
  incorrectCount() {
    return this.notebook()?.summary.incorrect ?? 0;
  }
  readyErrors() {
    return this.progress()?.errors.ready ?? 0;
  }
  active() {
    return this.progress()?.active ?? null;
  }
  nextQuestion() {
    return this.catalog()?.suggestions[0] ?? null;
  }
  // Erradas primeiro (as mais antigas, como no caderno), depois as novas.
  retryItems() {
    return this.notebook()?.items.filter(item => item.id !== this.editionPlace()?.id).slice(0, 3) ?? [];
  }
  pending() {
    return this.catalog()?.suggestions ?? [];
  }
  coverSummary() {
    if (!this.catalog()) return "";
    const answered = this.answeredCount();
    if (!answered)
      return "Resolva, entenda cada alternativa e volte ao que errou.";
    const total = this.catalog()!.summary.total;
    const ready = this.readyErrors();
    return (
      `Você respondeu ${answered} de ${total} questões do banco · ` +
      (ready === 0
        ? "nenhum erro pronto para revisar hoje"
        : ready === 1
          ? "1 erro pronto para revisar hoje"
          : `${ready} erros prontos para revisar hoje`)
    );
  }
  progressNote() {
    const summary = this.notebook()?.summary;
    if (!summary?.answered) return "Nenhuma resposta salva ainda.";
    if (summary.incorrect === 1)
      return "1 questão com a última resposta errada espera no caderno de erros.";
    if (summary.incorrect)
      return `${summary.incorrect} questões com a última resposta errada esperam no caderno de erros.`;
    return "A última resposta de cada questão está certa.";
  }
  activeLabel() {
    const active = this.active();
    if (!active) return "";
    const kind = active.kind === "FORMAT" ? `Simulado no formato ${active.formatYear ?? 2026}` : active.kind === "EDITION" ? "Prova completa" : active.area ? `Treino de ${active.area}` : "Treino";
    return `${kind} · ${active.answered} de ${active.size} respondidas${active.pausedAt ? " · pausado" : ""}`;
  }

  selectedArea = "";
  availableAreas() { return this.areas().filter((row) => row.published > 0); }
  studiedAreas() { return this.ranked().filter((row) => row.firstAttempts > 0); }
  simulateSelected() {
    const area = this.availableAreas().find((row) => row.area === this.selectedArea);
    if (area && !this.active()) void this.simulate(area);
  }

  // Desempenho por área -------------------------------------------------------
  areas() {
    return this.progress()?.areas ?? [];
  }
  /**
   * Áreas em ordem de atenção: primeiro as medidas (pelo menos SMALL_SAMPLE
   * respostas), do menor para o maior acerto; depois as com poucas
   * respostas; por fim as ainda não estudadas, por nome.
   */
  ranked() {
    const rank = (row: AreaProgress) => (row.firstAttempts >= SMALL_SAMPLE ? 0 : row.firstAttempts ? 1 : 2);
    return [...this.areas()].sort((a, b) =>
      rank(a) - rank(b)
      || (rank(a) < 2 ? this.ratio(a.firstCorrect, a.firstAttempts) - this.ratio(b.firstCorrect, b.firstAttempts) : 0)
      || a.area.localeCompare(b.area, "pt-BR"),
    );
  }
  /** Quanto da área a pessoa já viu, de 0 a 1. */
  coverage(row: AreaProgress) {
    return this.ratio(Math.min(row.firstAttempts, row.published), row.published);
  }
  accuracy(row: AreaProgress) {
    return Math.round(100 * this.ratio(row.firstCorrect, row.firstAttempts));
  }
  smallSample(row: AreaProgress) {
    return row.firstAttempts > 0 && row.firstAttempts < SMALL_SAMPLE;
  }
  /** Acerto abaixo de 50% com amostra suficiente: a área ganha destaque. */
  needsAttention(row: AreaProgress) {
    return row.firstAttempts >= SMALL_SAMPLE && this.ratio(row.firstCorrect, row.firstAttempts) < LOW_ACCURACY;
  }
  /** Área com menor acerto entre as que já têm amostra suficiente. */
  weakest() {
    const measured = this.areas().filter((row) => row.firstAttempts >= SMALL_SAMPLE);
    if (measured.length < 2) return null;
    return measured.reduce((low, row) =>
      row.firstCorrect / row.firstAttempts < low.firstCorrect / low.firstAttempts ? row : low,
    );
  }
  simulationSize(row: AreaProgress) {
    return Math.min(row.published, AREA_SIMULATION_LIMIT);
  }
  async simulate(row: AreaProgress) {
    const request = await chooseAreaSimulation(this.choice, row.area, row.published);
    if (request) this.practice.emit(request);
  }
  practiceErrors() {
    this.practice.emit({ area: null, focus: "ERRORS" });
  }

  ratio(part: number, whole: number) {
    return whole ? Math.min(1, part / whole) : 0;
  }
  readonly originLabel = originLabel;
  shortDate(iso: string) {
    const date = new Date(iso);
    return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`;
  }
  /** Até duas semanas depois da prova o painel lembra do gabarito extraoficial. */
  justAfterExam() {
    if (!this.isEnadeComputing()) return false;
    const daysSince = Math.round((startOfDay(this.now).getTime() - EXAM_DATE.getTime()) / DAY);
    return daysSince >= 1 && daysSince <= AFTER_EXAM_DAYS;
  }
  daysLeft() {
    if (!this.isEnadeComputing()) return null;
    const days = Math.round(
      (EXAM_DATE.getTime() - startOfDay(this.now).getTime()) / DAY,
    );
    if (days < 0) return null;
    if (days === 0)
      return { before: "Hoje é o dia do ENADE", count: "", after: "." };
    return {
      before: days === 1 ? "Falta " : "Faltam ",
      count: days === 1 ? "1 dia" : `${days} dias`,
      after: " para o ENADE.",
    };
  }

  // Semanas de segunda a domingo, da atual até a da prova; longe demais, nada.
  private weeksUntilExam(): Week[] {
    const first = monday(this.now);
    const last = monday(EXAM_DATE);
    const count =
      Math.round((last.getTime() - first.getTime()) / (7 * DAY)) + 1;
    if (count < 1 || count > 8) return [];
    return range(0, count).map((i) => {
      const from = new Date(first.getTime() + i * 7 * DAY);
      const to = new Date(from.getTime() + 6 * DAY);
      const label =
        i === 0
          ? "esta semana"
          : from.getMonth() === to.getMonth()
            ? `${from.getDate()} a ${to.getDate()} ${MONTHS[to.getMonth()]}`
            : `${from.getDate()} ${MONTHS[from.getMonth()]} a ${to.getDate()} ${MONTHS[to.getMonth()]}`;
      return { label, now: i === 0, exam: i === count - 1 };
    });
  }
  readonly catalogFailed = signal(false);
  loadNews() {
    return this.news.state()?.items.filter(item => item.action?.destination !== "gabarito").slice(0, 2) ?? [];
  }
  async load() {
    this.catalogFailed.set(false);
    const get = async <T>(path: string): Promise<T | null> => {
      try {
        const res = await fetch("/api/" + path, { signal: this.abort.signal });
        return res.ok ? ((await res.json()) as T) : null;
      } catch {
        return null;
      }
    };
    const trackId = this.trackId;
    const [catalog, notebook, progress, dossier] = await Promise.all([
      get<HomeCatalog>(withTrackParam("catalog?limit=1", trackId)),
      get<Notebook>(withTrackParam("review?topic=&offset=0", trackId)),
      get<Progress>(withTrackParam("me/progress", trackId)),
      trackId ? get<TrackDossier>(`tracks/${encodeURIComponent(trackId)}`) : Promise.resolve(null),
    ]);
    if (this.abort.signal.aborted || trackId !== this.trackId) return;
    this.format.set(dossier ? latestFormat(dossier.formats) : null);
    if (notebook) this.notebook.set(notebook);
    if (progress) this.progress.set(progress);
    this.catalogFailed.set(!catalog);
    if (catalog) this.catalog.set(catalog);
    // Escolhe a pose com os dados resolvidos, antes do primeiro gesto.
    this.introPose.set(this.active() ? "relogio" : this.readyErrors() ? "lupa" : this.justAfterExam() ? "prova-entregue" : "contente");
    if (catalog && notebook && progress) rememberHomeSnapshot({ trackId, catalog, notebook, progress });
  }

  /**
   * Área para estudar na Biblioteca: a de maior prioridade do núcleo (peso na
   * prova vezes o quanto falta de confiança). Carrega à parte, sem atrasar o início.
   */
  readonly studyArea = signal<CoreAreaSummary | null>(null);
  @Output() library = new EventEmitter<string>();
  private async loadStudyArea() {
    try {
      const res = await fetch("/api/core", { signal: this.abort.signal });
      if (!res.ok) return;
      const { areas } = (await res.json()) as { areas: CoreAreaSummary[] };
      const ranked = areas.filter((a) => a.priority !== null).sort((a, b) => b.priority! - a.priority!);
      if (!this.abort.signal.aborted) this.studyArea.set(ranked[0] ?? null);
    } catch { /* o cartão é um atalho; sem ele o início continua igual */ }
  }
  openStudyArea(area: CoreAreaSummary) { this.library.emit(libraryPath({ area: area.slug, lesson: null, sheet: null })); }

  /** Volta ao último lugar: a questão aberta ou a lição lida. */
  continueFrom(place: ResumePlace) {
    if (place.kind === "question" && place.path) this.resumeEdition.emit(place.id);
    else if (place.kind === "question") this.openQuestion.emit(place.id);
    else this.lesson.emit({ slug: place.slug, concept: place.concept });
  }
}
