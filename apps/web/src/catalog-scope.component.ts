import { Component, computed, inject, input, output, signal } from "@angular/core";
import { TrackService } from "./track.service";
import type { ExamTrack } from "./exam-tracks";

/** O recorte do Banco pertence à busca. A prova aberta continua a mesma. */
@Component({
  selector: "app-catalog-scope",
  templateUrl: "./catalog-scope.component.html",
  styleUrl: "./catalog-scope.component.css",
})
export class CatalogScopeComponent {
  readonly tracks = inject(TrackService);
  readonly value = input.required<string>();
  readonly selectScope = output<string>();
  readonly draft = signal<string[]>([]);
  readonly options = computed(() => this.tracks.availableTracks().filter(t => t.counts.official > 0));
  readonly courses = computed(() => {
    const courses = new Map<string, ExamTrack[]>();
    for (const track of this.options()) {
      const course = track.course.slug;
      if (!courses.has(course)) courses.set(course, []);
      courses.get(course)!.push(track);
    }
    return Array.from(courses.values());
  });
  readonly selected = computed(() => {
    if (this.value() === "all") return this.options().map(t => t.id);
    const id = this.value() || this.tracks.activeTrackId();
    return id ? id.split(",") : [];
  });
  readonly title = computed(() => {
    if (!this.value() && this.tracks.program()) return this.tracks.programName();
    if (this.value() === "all" || !this.selected().length) return "Todas as provas";
    const rows = this.options().filter(t => this.selected().includes(t.id));
    if (rows.length !== this.selected().length) return "Rever seleção";
    if (rows.length === 1) return rows[0].name;
    if (rows.length === 2 && rows[0].family.id !== rows[1].family.id) return rows.map(t => t.family.name).join(" + ");
    return rows.length + " provas";
  });

  open(dialog: HTMLDialogElement) {
    this.draft.set(this.options().filter(t => this.selected().includes(t.id)).map(t => t.id));
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  toggle(id: string, checked: boolean) {
    this.draft.update(previous => checked
      ? [...previous, id]
      : previous.filter(value => value !== id));
  }
  chooseCourse(dialog: HTMLDialogElement, group: ExamTrack[]) {
    this.choose(dialog, group.map(t => t.id).join(","));
  }
  choose(dialog: HTMLDialogElement, value: string) {
    dialog.close();
    this.selectScope.emit(value);
  }
}
