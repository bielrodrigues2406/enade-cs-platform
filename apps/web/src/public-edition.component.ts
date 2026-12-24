import { Component, ElementRef, OnChanges, OnDestroy, SimpleChanges, computed, inject, input, output, signal, viewChild } from "@angular/core";
import { BookletDesk, type BookletCover } from "./booklet-desk";
import { BookletReaderComponent } from "./booklet-reader.component";
import { ApiRequestError, requestJson } from "./api-request";
import { formatMinutesLabel } from "./exam-tracks";
import { examMap, questionNumber, editionMapUrl, type CollectionEdition, type CollectionQuestion } from "./landing-collection";
import { PublicQuestionLoader } from "./public-question-loader.service";
import { openQuestion } from "./open-edition";
import { PublicMissingComponent } from "./public-missing.component";
import {
  MISSING_PAGE_TITLE, editionEndpoint, isPlainClick, keyLabel, type PublicAddress, type PublicEdition,
} from "./public-pages";
import { PublicTrailComponent, type Crumb } from "./public-trail.component";
import { PaperSheetComponent } from "./paper-sheet.component";
import { ResumeService } from "./resume.service";
import { SavedQuestions } from "./saved-questions";

export type EditionAddress = Extract<PublicAddress, { kind: "edition" }>;
type EditionState = "loading" | "ready" | "missing" | "error";
/** O caderno na mesa: a questão em que ele abre e a capa de onde sai. */
type Reading = { booklet: BookletCover; question: number | null; cover: HTMLElement | null };

/**
 * Página pública de uma prova oficial (ADR-019): capa da edição, PDFs
 * oficiais, a prova completa quando houver e a lista das questões publicadas.
 */
@Component({
  selector: "app-public-edition",
  imports: [PublicTrailComponent, PublicMissingComponent, PaperSheetComponent, BookletReaderComponent],
  templateUrl: "./public-edition.component.html",
  styleUrl: "./public-edition.component.css",
})
export class PublicEditionComponent implements OnChanges, OnDestroy {
  readonly saved = inject(SavedQuestions);
  readonly address = input.required<EditionAddress>();
  /** Clique comum num link desta página: a aplicação navega sem recarregar. */
  readonly navigate = output<string>();
  readonly browse = output<void>();
  readonly fullExam = output<{ trackId: string; editionId: string }>();
  /** Página pronta (ou não encontrada), com o título dela. Erro de rede não conta: a prévia continua. */
  readonly settled = output<string>();

  readonly state = signal<EditionState>("loading");
  readonly edition = signal<PublicEdition | null>(null);
  readonly index = signal<CollectionEdition | null>(null);
  private readonly resume = inject(ResumeService);
  /** Questão desta edição onde o estudo continua. */
  readonly pending = computed(() => {
    const destination = this.resume.edition(this.address().track)?.goTo;
    const question = destination && this.edition()?.questions.find(item => item.path === destination.path);
    return question && { ...question, review: destination.review };
  });
  readonly startLabel = computed(() => {
    const question = this.pending();
    if (!question) return "Começar na";
    return question.review ? "Rever a" : "Continuar na";
  });
  readonly byTopic = signal(false);
  readonly subjects = computed(() => new Map(this.index()?.questions.map(q => [q.path, q.subject])));
  readonly slots = computed(() => {
    const edition = this.index();
    return edition ? examMap(edition) : [];
  });
  readonly hasResolution = computed(() => this.slots().some((item) => item.question?.hasResolution));
  readonly hasKeyOnly = computed(() => this.slots().some((item) => item.question && !item.question.hasResolution));
  readonly hasGaps = computed(() => this.slots().some((item) => !item.question));
  readonly error = signal("");
  readonly paper = signal(false);
  private readonly desk = inject(BookletDesk);
  /** O caderno desta prova, quando as páginas dele já foram geradas. */
  readonly booklet = computed<BookletCover | null>(() => {
    const edition = this.edition();
    const source = this.index()?.booklet;
    return edition && source ? { editionPath: edition.path, source, title: `${edition.track.name} ${edition.shortLabel}` } : null;
  });
  readonly reading = signal<Reading | null>(null);
  readonly bookletFailed = signal(false);
  private readonly opener = viewChild<ElementRef<HTMLButtonElement>>("opener");
  private request = 0;

  readonly crumbs = computed<Crumb[]>(() => {
    const { track, path } = this.address();
    const trail = [{ name: "Início", path: "/" }, { name: track.name, path: track.path }];
    if (this.state() === "missing") return [...trail, { name: "Página não encontrada", path }];
    return [...trail, { name: this.edition()?.shortLabel ?? "Prova", path }];
  });

  private readonly loader = inject(PublicQuestionLoader);

  ngOnDestroy() {
    this.request++;
    this.loader.discardNext();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes["address"]) void this.load();
  }

  async load() {
    const { track, segment } = this.address();
    const current = ++this.request;
    this.state.set("loading");
    this.error.set("");
    this.index.set(null);
    this.paper.set(false);
    this.reading.set(this.leftOpen());
    this.byTopic.set(false);
    void this.loadMap(current);
    try {
      const edition = await requestJson<PublicEdition>(editionEndpoint(track.id, segment));
      if (current !== this.request) return;
      // A primeira publicação pode não ser a questão 1. Use a ordem da edição.
      this.loader.prepareFirst(edition);
      this.edition.set(edition);
      this.state.set("ready");
      this.settled.emit(edition.pageTitle);
    } catch (err) {
      if (current !== this.request) return;
      if (err instanceof ApiRequestError && err.status === 404) {
        this.state.set("missing");
        this.reading.set(null);
        this.settled.emit(MISSING_PAGE_TITLE);
        return;
      }
      this.error.set(err instanceof Error ? err.message : "Não foi possível carregar esta prova.");
      this.state.set("error");
    }
  }

  /** Sem o acervo, a lista de enunciados continua disponível pela rota da edição. */
  private async loadMap(request: number) {
    const { path } = this.address();
    const map = await requestJson<CollectionEdition>(editionMapUrl(path)).catch(() => null);
    if (request !== this.request || map?.path !== path || !map.questions.length) return;
    this.index.set(map);
  }

  /** Voltar de uma questão reabre o caderno na página dela, sem esperar a página da prova. */
  private leftOpen(): Reading | null {
    const { track, path } = this.address();
    const booklet = this.desk.left(path);
    const last = this.resume.edition(track)?.path;
    const question = last?.startsWith(path + "/q") ? Number(last.slice(path.length + 2)) : null;
    return booklet && { booklet, question, cover: null };
  }

  openBooklet(booklet: BookletCover, cover: HTMLElement) {
    this.bookletFailed.set(false);
    this.reading.set({ booklet, question: this.pending()?.number ?? null, cover });
  }

  closeBooklet() {
    this.reading.set(null);
    this.desk.clear();
    this.opener()?.nativeElement.focus();
  }

  prepareQuestion(number: number) {
    const { track, segment } = this.address();
    this.loader.prepareQuestion(track.id, segment, number);
  }

  solveFromBooklet({ path, page }: { path: string; page: HTMLElement }) {
    this.desk.leaveOpen(this.reading()!.booklet);
    openQuestion(page, () => this.navigate.emit(path));
  }

  mapLabel(question: CollectionQuestion, marked: boolean): string {
    const resolution = question.hasResolution ? "com resolução" : "só gabarito";
    return `Questão ${questionNumber(question.number)}, ${question.subject || question.topic}, ${resolution}${marked ? ", salva" : ""}`;
  }

  follow(event: MouseEvent, path: string) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    this.navigate.emit(path);
  }

  startFullExam(edition: PublicEdition) {
    this.fullExam.emit({ trackId: edition.track.id, editionId: edition.editionId });
  }

  keyLabel = keyLabel;

  duration = formatMinutesLabel;
  questionNumber = questionNumber;
}
