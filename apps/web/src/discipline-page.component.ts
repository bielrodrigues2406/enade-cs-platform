import { Component, computed, input, output, signal } from "@angular/core";
import { CatalogPracticeComponent } from "./catalog-practice.component";

type Occurrence = { area: string; count: number; editions: number; year: number; family: string; track: string };
type Reference = { year: number; number: number; family: string; subject: string; title: string };
export type DisciplinePage = {
  distribution: Occurrence[];
  covers: string[];
  editions: number;
  answered: number;
  firstCorrect: number;
  correct: number;
  ready: number;
  nextReview: string | null;
  next: (Reference & { id: string; retry: boolean; topic: string }) | null;
  recurring: { subject: string; count: number; editions: number } | null;
  recent: (Reference & { correct: boolean; firstCorrect: boolean; firstLetter: string | null; lastLetter: string })[];
};

@Component({
  selector: "app-discipline-page",
  imports: [CatalogPracticeComponent],
  templateUrl: "./discipline-page.component.html",
  styleUrl: "./discipline-page.component.css",
})
export class DisciplinePageComponent {
  readonly data = input.required<DisciplinePage>();
  readonly id = input.required<string>();
  readonly name = input.required<string>();
  readonly total = input.required<number>();
  readonly plan = input<string | null>(null);
  readonly loading = input(false);
  readonly navigate = output<string>();
  readonly study = output<string>();
  readonly browse = output<void>();
  readonly busy = output<boolean>();
  readonly launch = output<string>();
  readonly family = signal("");
  readonly expanded = signal(false);
  readonly families = computed(() => [...new Set(this.data().distribution.map(row => row.family))].sort());
  readonly byArea = computed(() => new Set(this.data().distribution.map(row => row.area)).size > 1);
  readonly reviewDate = computed(() => {
    const time = this.data().nextReview;
    return time ? new Date(time).toLocaleString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  });
  readonly chart = computed(() => {
    const rows = new Map<string, { name: string; count: number; editions: number }>();
    for (const row of this.data().distribution) {
      if (this.family() && row.family !== this.family()) continue;
      const name = this.byArea() ? row.area : String(row.year);
      const entry = rows.get(name) ?? { name, count: 0, editions: 0 };
      entry.count += row.count;
      entry.editions += row.editions;
      rows.set(name, entry);
    }
    const entries = [...rows.values()];
    if (!this.byArea()) return entries.sort((a, b) => Number(b.name) - Number(a.name));
    return entries.sort((a, b) => b.count - a.count || b.editions - a.editions || a.name.localeCompare(b.name, "pt-BR"));
  });
  readonly peak = computed(() => Math.max(1, ...this.chart().map(row => row.count)));

  selectFamily(value: string) {
    this.family.set(value);
    this.expanded.set(false);
  }

  explore(key: "area" | "year" | "topic", value: string) {
    const tracks = new Set(this.data().distribution.filter(row => row.family === this.family()).map(row => row.track));
    const query = new URLSearchParams({ tracks: tracks.size ? [...tracks].join(",") : "all", discipline: this.id(), [key]: value });
    this.navigate.emit("/questoes?" + query);
  }
}
