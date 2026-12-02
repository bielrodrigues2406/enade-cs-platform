import { Component, OnChanges, SimpleChanges, computed, input, output, signal } from "@angular/core";
import { requestJson } from "./api-request";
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
  readonly studyEditions = output<string>();
  readonly studyPractice = output<string>();

  readonly dossier = signal<TrackDossier | null>(null);
  readonly loading = signal(true);
  readonly error = signal("");
  private request = 0;

  readonly familyAreas = computed(() =>
    (this.dossier()?.areas ?? []).filter((area) => area.scope === "FAMILY"),
  );
  readonly courseAreas = computed(() =>
    (this.dossier()?.areas ?? []).filter((area) => area.scope === "COURSE"),
  );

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

  duration(minutes: number | null | undefined): string {
    return formatMinutesLabel(minutes);
  }

  yearSpan(format: TrackFormat): string {
    if (format.yearTo >= 2100) return `${format.yearFrom} em diante`;
    return format.yearFrom === format.yearTo ? String(format.yearFrom) : `${format.yearFrom}–${format.yearTo}`;
  }

  areaTotal(area: TrackArea): number {
    return area.official + area.authored + area.generated;
  }

  editionMeta(edition: TrackEdition): string {
    const parts = [`${edition.objectives} ${edition.objectives === 1 ? "objetiva" : "objetivas"}`];
    if (edition.discursive) {
      parts.push(`${edition.discursive} ${edition.discursive === 1 ? "discursiva" : "discursivas"}`);
    }
    if (edition.minutes) parts.push(this.duration(edition.minutes));
    return parts.join(" · ");
  }

  openCatalog(area?: string) {
    this.studyCatalog.emit({ trackId: this.trackId(), area });
  }
}
