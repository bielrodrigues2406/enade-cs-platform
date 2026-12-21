import { TrackService } from "./track.service";
import { requestJson } from "./api-request";
import { MascotComponent } from "./mascot.component";
import { inject, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, computed, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { withTrackParam } from "./exam-tracks";
import { originLabel } from "./origin-label";

export type ReviewItem = {
  id: string;
  questionId: string;
  title: string;
  subject?: string | null;
  topic: string;
  origin: string;
  authorCredit?: string | null;
  demonstration: boolean;
  versionNumber: number;
  answeredAt: string;
  currentVersionId: string | null;
  /** Revisão espaçada: o erro volta um dia depois de ver o gabarito. */
  reviewAt: string;
  ready: boolean;
  reflection?: string | null;
};
type Notebook = {
  summary: {
    answered: number;
    correct: number;
    incorrect: number;
    demonstration: number;
    /** Erros que já passaram do intervalo e estão prontos para refazer. */
    ready: number;
  };
  topics: { topic: string; answered: number; incorrect: number }[];
  items: ReviewItem[];
  total: number;
  offset: number;
  pageSize: number;
};
export type ReviewPosition = { topic: string; offset: number };

@Component({
  selector: "app-review",
  imports: [MascotComponent, FormsModule],
  templateUrl: "./review.component.html",
  styleUrl: "./review.component.css",
})
export class ReviewComponent implements OnChanges {
  private readonly selection = inject(TrackService);
  @Input() position: ReviewPosition = { topic: "", offset: 0 };
  @Input() trackId: string | null = null;
  @Input() opening = false;
  @Output() positionChange = new EventEmitter<ReviewPosition>();
  @Output() resolve = new EventEmitter<ReviewItem>();
  @Output() browse = new EventEmitter<void>();
  /** Treino só com os erros prontos; acertar lá tira a questão do caderno. */
  @Output() practiceErrors = new EventEmitter<void>();
  notebook = signal<Notebook | null>(null);
  loading = signal(false);
  error = signal("");
  topic = "";
  private offset = 0;
  private active = true;
  private request = 0;
  private abort = new AbortController();
  ngOnInit() {
    this.topic = this.position.topic;
    void this.load(this.position.offset);
  }
  ngOnChanges(changes: SimpleChanges) {
    if (changes["trackId"] && !changes["trackId"].firstChange) {
      this.topic = "";
      void this.load(0);
    }
  }
  ngOnDestroy() {
    this.active = false;
    this.request++;
    this.abort.abort();
  }
  page(data: Notebook) {
    return Math.floor(data.offset / data.pageSize) + 1;
  }
  pages(data: Notebook) {
    return Math.ceil(data.total / data.pageSize);
  }
  readonly origin = originLabel;
  private readonly day = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  private readonly hour = new Intl.DateTimeFormat("pt-BR", { timeStyle: "short" });
  private readonly lastAnswer = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

  // A API já ordena a página pelo horário de revisão. Só ela decide o que está pronto.
  readonly agenda = computed(() => {
    const data = this.notebook();
    const groups: { label: string; ready: boolean; items: ReviewItem[]; start: number }[] = [];
    data?.items.forEach((row, index) => {
      const label = row.ready ? "Agora" : this.day.format(Date.parse(row.reviewAt));
      const last = groups.at(-1);
      if (last?.label === label) last.items.push(row);
      else groups.push({ label, ready: row.ready, items: [row], start: data.offset + index + 1 });
    });
    return groups;
  });

  date(value: string) {
    return this.lastAnswer.format(Date.parse(value));
  }

  time(value: string) {
    return this.hour.format(Date.parse(value));
  }

  focusTopic(topic: string) {
    this.topic = topic;
    void this.load(0);
  }
  clearTopic() {
    this.topic = "";
    void this.load(0);
  }
  async load(offset = this.offset) {
    const request = ++this.request;
    this.offset = Math.max(0, offset);
    this.positionChange.emit({ topic: this.topic, offset: this.offset });
    this.loading.set(true);
    this.error.set("");
    try {
      const data = await requestJson<Notebook>(
        withTrackParam(
          "/api/review?" +
            new URLSearchParams({
              topic: this.topic,
              offset: String(this.offset),
            }),
          this.trackId, this.selection.program()?.id,
        ),
        { signal: this.abort.signal },
      );
      if (!this.active || request !== this.request) return;
      if (!data.items.length && data.offset > 0) {
        const last = Math.max(
          0,
          (Math.ceil(data.total / data.pageSize) - 1) * data.pageSize,
        );
        await this.load(last);
        return;
      }
      this.notebook.set(data);
    } catch (err) {
      if (this.active && request === this.request)
        this.error.set(
          err instanceof Error
            ? err.message
            : "Falha de conexão. Tente novamente.",
        );
    } finally {
      if (this.active && request === this.request) this.loading.set(false);
    }
  }
}
