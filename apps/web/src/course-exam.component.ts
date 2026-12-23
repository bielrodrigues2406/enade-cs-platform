import { Component, OnChanges, OnDestroy, computed, input, output, signal } from "@angular/core";
import { requestJson } from "./api-request";
import { areaRows, currentFormat, formatPeriods } from "./course-page";
import type { TrackDossier } from "./exam-tracks";

/**
 * "Como é a prova." na página de um curso (PORT-2): o formato vigente em
 * blocos, os formatos de cada período e as áreas, que abrem o banco filtrado.
 * Lê o dossiê da trilha (GET /api/tracks/:id), que também dá o título da
 * página; avisa `settled` com ele, ou com o nome da trilha se o dossiê falhar,
 * para a aplicação trocar a prévia do servidor.
 */
@Component({
  selector: "app-course-exam",
  templateUrl: "./course-exam.component.html",
  styleUrl: "./course-exam.component.css",
})
export class CourseExamComponent implements OnChanges, OnDestroy {
  readonly trackId = input.required<string>();
  /** Nome da trilha, para o título de reserva. */
  readonly program = input<string>();
  readonly trackName = input.required<string>();
  /** Trilha com questões publicadas: só então as áreas levam ao banco. */
  readonly available = input(true);
  readonly area = output<string>();
  readonly settled = output<string>();

  private readonly dossier = signal<TrackDossier | null>(null);
  readonly format = computed(() => currentFormat(this.dossier()?.formats ?? []));
  readonly periods = computed(() => formatPeriods(this.dossier()?.formats ?? []));
  readonly areas = computed(() => (this.available() ? areaRows(this.dossier()?.areas ?? []) : []));
  private abort: AbortController | null = null;

  ngOnChanges() {
    void this.load();
  }

  ngOnDestroy() {
    this.abort?.abort();
  }

  private async load() {
    this.abort?.abort();
    const abort = (this.abort = new AbortController());
    this.dossier.set(null);
    try {
      const program = this.program();
      const path = `/api/tracks/${encodeURIComponent(this.trackId())}` + (program ? "?program=" + encodeURIComponent(program) : "");
      const dossier = await requestJson<TrackDossier>(path, { signal: abort.signal });
      this.dossier.set(dossier);
      this.settled.emit(dossier.pageTitle);
    } catch {
      if (abort.signal.aborted) return;
      // Sem o dossiê, a página fica sem esta seção, mas deixa de mostrar a prévia.
      this.settled.emit(`${this.trackName()} · Caderno`);
    }
  }
}
