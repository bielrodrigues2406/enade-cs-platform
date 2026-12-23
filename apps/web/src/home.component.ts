import { TrackService } from "./track.service";
import { catalogRowLabel } from "./catalog-row";
import { EditionRecapComponent, type EditionPlace } from "./edition-recap.component";
import type { CoreAreaSummary } from "./core.types";
import { libraryPath } from "./study-navigation";
import { MyExamsComponent } from "./my-exams.component";
import { MascotComponent } from "./mascot.component";
import { MascotService } from "./mascot.service";
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject, signal } from "@angular/core";
import { supportsEnade2026Format, withTrackParam, type ExamTrack } from "./exam-tracks";
import { chooseAreaSimulation, type PracticeRequest } from "./practice-request";
import { ChoiceService } from "./choice-dialog";
import { EngagementService } from "./engagement.service";
import { ResumeService, type ResumePlace } from "./resume.service";
import { originLabel } from "./origin-label";
import { recallHomeSnapshot, rememberHomeSnapshot, type AreaProgress, type HomeCatalog, type Progress } from "./home-snapshot";

/** Abaixo disso, o acerto da área é só um indício e não vira recomendação. */
const SMALL_SAMPLE = 5;

/**
 * Início de quem tem conta, sempre da prova aberta: a atividade em destaque, o
 * que fazer hoje, as provas do curso com as respostas dadas e o desempenho por
 * área. Usa somente dados reais da pessoa.
 */
@Component({
  imports: [EditionRecapComponent, MascotComponent, MyExamsComponent],
  selector: "app-home",
  templateUrl: "./home.component.html",
  styleUrl: "./home.component.css",
})
export class HomeComponent implements OnChanges {
  readonly selection = inject(TrackService);
  private choice = inject(ChoiceService);
  readonly mascot = inject(MascotService);
  @Input() sessionMode: "guest" | "account" = "guest";
  /** Prova aberta; sem trilhas carregadas, o painel é o do ENADE Computação. */
  @Input() track: ExamTrack | null = null;
  @Input() canSwitch = false;
  @Output() switchExam = new EventEmitter<void>();
  readonly label = catalogRowLabel;
  @Output() browse = new EventEmitter<void>();
  @Output() answerKey = new EventEmitter<void>();
  @Output() review = new EventEmitter<void>();
  @Output() register = new EventEmitter<void>();
  @Output() navigate = new EventEmitter<string>();
  @Output() resumeEdition = new EventEmitter<string>();
  @Output() openQuestion = new EventEmitter<string>();
  /** Novo treino: simulado de uma área ou os erros prontos. */
  @Output() practice = new EventEmitter<PracticeRequest>();
  /** Retomar o treino ou a prova em andamento. */
  @Output() resume = new EventEmitter<string>();
  /** Tela de treinos (prova completa e treino montado). */
  @Output() practiceHub = new EventEmitter<void>();
  /** Abre Conquistas (meta, sequência, medalhas). */
  @Output() progressHub = new EventEmitter<void>();
  readonly engagement = inject(EngagementService);
  readonly resumePlace = inject(ResumeService);
  /** Abre uma lição da Biblioteca ("Continuar de onde parou"). */
  @Output() lesson = new EventEmitter<{ slug: string; concept: string }>();
  /** Abre a seção Provas completas. */
  @Output() editionsHub = new EventEmitter<void>();

  catalog = signal<HomeCatalog | null>(null);
  progress = signal<Progress | null>(null);
  private abort = new AbortController();

  ngOnInit() {
    const snapshot = recallHomeSnapshot(this.snapshotKey());
    if (snapshot) {
      this.catalog.set(snapshot.catalog);
      this.progress.set(snapshot.progress);
    }
    void this.load();
    if (this.isEnadeComputing()) void this.loadStudyArea();
  }
  ngOnChanges(changes: SimpleChanges) {
    const change = changes["track"];
    if (change && !change.firstChange && change.previousValue?.id !== change.currentValue?.id) this.restart();
  }
  private restart() {
    this.catalog.set(null);
    this.progress.set(null);
    this.studyArea.set(null);
    void this.load();
    if (this.isEnadeComputing()) void this.loadStudyArea();
  }
  private snapshotKey() {
    const program = this.selection.program();
    return program ? this.trackId + ":" + program.id : this.trackId;
  }
  private get trackId() {
    return this.track?.id ?? null;
  }
  /** Gabarito 2026 e prioridade da Biblioteca são do ENADE Computação. */
  isEnadeComputing() {
    return (!this.selection.program() || this.selection.program()?.id === "bacharelado") && supportsEnade2026Format(this.trackId);
  }
  /** "POSCOMP" ou "ENADE": a prova que a pessoa está estudando. */
  examName() {
    return this.track?.family.name ?? "ENADE";
  }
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
  /** Erros do caderno: os prontos para refazer e o total. */
  errors() {
    const errors = this.progress()?.errors;
    return errors?.total ? errors : null;
  }
  active() {
    return this.progress()?.active ?? null;
  }
  /** Sem curso, a sugestão misturaria provas de sete cursos. O que já foi começado continua na frente. */
  needsCourse() {
    return (this.track?.programs?.length ?? 0) > 1 && !this.selection.program() && !this.active() && !this.localPlace();
  }
  chooseCourse(id: string) {
    this.selection.selectProgram(id);
    this.restart();
  }
  nextQuestion() {
    return this.catalog()?.suggestions[0] ?? null;
  }
  activeLabel() {
    const active = this.active();
    if (!active) return "";
    const kind = active.kind === "FORMAT" ? `Simulado no formato ${active.formatYear ?? 2026}` : active.kind === "EDITION" ? "Prova completa" : active.area ? `Treino de ${active.area}` : "Treino";
    return `${kind} · ${active.answered} de ${active.size} respondidas${active.pausedAt ? " · pausado" : ""}`;
  }

  // Desempenho por área -------------------------------------------------------
  /** As áreas já estudadas: primeiro as com amostra suficiente, sempre do menor para o maior acerto. */
  studiedAreas() {
    const small = (row: AreaProgress) => Number(row.firstAttempts < SMALL_SAMPLE);
    return (this.progress()?.areas ?? []).filter((row) => row.firstAttempts > 0).sort((a, b) =>
      small(a) - small(b)
      || this.ratio(a.firstCorrect, a.firstAttempts) - this.ratio(b.firstCorrect, b.firstAttempts)
      || a.area.localeCompare(b.area, "pt-BR"));
  }
  /** Área com menor acerto entre as que já têm amostra suficiente. */
  weakest() {
    const measured = this.studiedAreas().filter((row) => row.firstAttempts >= SMALL_SAMPLE);
    return measured.length > 1 ? measured[0] : null;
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
  readonly catalogFailed = signal(false);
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
    const key = this.snapshotKey();
    const trackId = this.trackId;
    const program = this.selection.program()?.id;
    const [catalog, progress] = await Promise.all([
      get<HomeCatalog>(withTrackParam("catalog?limit=1", trackId, program)),
      get<Progress>(withTrackParam("me/progress", trackId, program)),
    ]);
    if (this.abort.signal.aborted || key !== this.snapshotKey()) return;
    if (progress) this.progress.set(progress);
    this.catalogFailed.set(!catalog);
    if (catalog) this.catalog.set(catalog);
    if (catalog && progress) rememberHomeSnapshot({ trackId: key, catalog, progress });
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
