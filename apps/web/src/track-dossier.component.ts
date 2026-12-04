import { Component, OnChanges, SimpleChanges, computed, input, output, signal } from "@angular/core";
import { requestJson } from "./api-request";
import { isPlainClick } from "./public-pages";
import {
  formatMinutesLabel,
  modalityLabel,
  type TrackArea,
  type TrackDossier,
  type TrackEdition,
  type TrackFormat,
} from "./exam-tracks";

@Component({
  selector: "app-track-dossier",
  templateUrl: "./track-dossier.component.html",
  styleUrl: "./track-dossier.component.css",
})
export class TrackDossierComponent implements OnChanges {
  readonly trackId = input.required<string>();
  readonly studyCatalog = output<{ trackId: string; area?: string }>();
  readonly studyEditions = output<{ trackId: string; editionId?: string }>();
  readonly studyPractice = output<string>();
  /** Clique comum no link de uma edição: a aplicação abre a página dela sem recarregar. */
  readonly navigate = output<string>();
  /** Dossiê carregado, com o título da página; erro de rede não conta (a prévia do servidor continua). */
  readonly settled = output<string>();

  readonly dossier = signal<TrackDossier | null>(null);
  readonly loading = signal(true);
  readonly error = signal("");
  private request = 0;

  readonly areaGroups = computed(() => {
    const data = this.dossier();
    if (!data) return [];
    const groups = [
      {
        id: "FAMILY" as const,
        heading: `Base comum da família (${data.track.family.name})`,
        areas: data.areas.filter((area) => area.scope === "FAMILY"),
      },
      {
        id: "COURSE" as const,
        heading: `Componente específico (${data.track.course.name})`,
        areas: data.areas.filter((area) => area.scope === "COURSE"),
      },
    ];
    return groups.filter((group) => group.areas.length > 0);
  });

  ngOnChanges(changes: SimpleChanges) {
    if (changes["trackId"]) void this.load();
  }

  async load() {
    const id = this.trackId();
    if (!id) return;
    const current = ++this.request;
    this.loading.set(true);
    this.error.set("");
    try {
      const data = await requestJson<TrackDossier>(`/api/tracks/${encodeURIComponent(id)}`);
      if (current !== this.request) return;
      this.dossier.set(data);
      this.settled.emit(data.pageTitle);
    } catch (err) {
      if (current !== this.request) return;
      this.dossier.set(null);
      this.error.set(err instanceof Error ? err.message : "Não foi possível carregar os dados desta trilha.");
    } finally {
      if (current === this.request) this.loading.set(false);
    }
  }

  modality(value: string | null): string {
    return value ? modalityLabel(value) : "Todas as modalidades";
  }

  duration(minutes: number | null | undefined): string | null {
    return formatMinutesLabel(minutes);
  }

  yearSpan(format: TrackFormat): string {
    if (format.yearTo >= 2100) return `${format.yearFrom} em diante`;
    return format.yearFrom === format.yearTo ? String(format.yearFrom) : `${format.yearFrom}–${format.yearTo}`;
  }

  areaTotal(area: TrackArea): number {
    return area.official + area.authored + area.generated;
  }

  areaCountLabel(area: TrackArea): string {
    const parts: string[] = [];
    if (area.official || (!area.authored && !area.generated)) {
      parts.push(`${area.official} ${area.official === 1 ? "oficial" : "oficiais"}`);
    }
    if (area.authored) {
      parts.push(`${area.authored} ${area.authored === 1 ? "autoral" : "autorais"}`);
    }
    if (area.generated) {
      parts.push(`${area.generated} IA`);
    }
    return parts.join(" · ");
  }

  editionMeta(edition: TrackEdition): string {
    const parts = [`${edition.objectives} ${edition.objectives === 1 ? "objetiva" : "objetivas"}`];
    if (edition.discursive) {
      parts.push(`${edition.discursive} ${edition.discursive === 1 ? "discursiva" : "discursivas"}`);
    }
    const duration = this.duration(edition.minutes);
    if (duration) parts.push(duration);
    return parts.join(" · ");
  }

  openCatalog(area?: string) {
    this.studyCatalog.emit({ trackId: this.trackId(), area });
  }

  openEditions(editionId?: string) {
    this.studyEditions.emit({ trackId: this.trackId(), editionId });
  }

  follow(event: MouseEvent, path: string) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    this.navigate.emit(path);
  }
}
