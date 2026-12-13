import { requestJson } from "./api-request";
import type { Collection } from "./landing-collection";
import { Component, ElementRef, afterNextRender, computed, input, output, signal, viewChild } from "@angular/core";
import type { ResultRow } from "./study-session";

@Component({
  selector: "app-study-result",
  templateUrl: "./study-result.component.html",
  styleUrl: "./study-result.component.css",
})
export class StudyResultComponent {
  readonly editionPath = input<string>();
  readonly cover = signal("");
  readonly rows = input.required<ResultRow[]>();
  readonly repeat = output<string>();
  readonly leave = output<void>();
  readonly recovered = computed(() => this.rows().filter(row => !row.first.correct && row.last.correct).length);
  readonly first = computed(() => this.rows().filter(row => row.first.correct).length);
  readonly last = computed(() => this.rows().filter(row => row.last.correct).length);
  private readonly title = viewChild.required<ElementRef<HTMLElement>>("title");

  async ngOnInit() {
    if (!this.editionPath()) return;
    try {
      const data = await requestJson<Collection>("/api/collection");
      const edition = data.tracks.flatMap(t => t.editions).find(e => e.path === this.editionPath());
      this.cover.set(edition?.cover?.titlePage ? edition.cover.images[0]?.url ?? "" : "");
    } catch { /* A capa é decorativa. */ }
  }

  constructor() {
    afterNextRender(() => this.title().nativeElement.focus({ preventScroll: true }));
  }
}
