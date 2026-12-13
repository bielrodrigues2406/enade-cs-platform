import { Component, computed, inject, input, output, signal } from "@angular/core";
import { requestJson } from "./api-request";
import type { Collection, CollectionEdition } from "./landing-collection";
import { ResumeService, type ResumePlace } from "./resume.service";
import { StudySession } from "./study-session";

export type EditionPlace = Extract<ResumePlace, { kind: "question" }> & { path: string };

@Component({
  selector: "app-edition-recap",
  templateUrl: "./edition-recap.component.html",
  styleUrl: "./edition-recap.component.css",
})
export class EditionRecapComponent {
  readonly place = input.required<EditionPlace>();
  readonly trackId = input.required<string>();
  readonly resume = output<void>();
  readonly navigate = output<string>();
  readonly edition = signal<CollectionEdition | null>(null);
  readonly question = computed(() => this.edition()?.questions.find(q => q.versionId === this.place().id));
  readonly nearby = computed(() => {
    const questions = this.edition()?.questions ?? [];
    const current = questions.findIndex(q => q.versionId === this.place().id);
    const start = Math.max(0, Math.min(current - 2, questions.length - 5));
    return questions.slice(start, start + 5);
  });
  readonly remaining = computed(() => {
    const questions = this.edition()?.questions ?? [];
    const left = questions.length - questions.findIndex(q => q.versionId === this.place().id) - 1;
    return left === 0 ? "Última" : left === 1 ? "Falta 1" : "Faltam " + left;
  });
  readonly cover = computed(() => {
    const cover = this.edition()?.cover;
    return cover?.titlePage ? cover.images[0] : null;
  });
  private readonly history = inject(ResumeService);
  private readonly session = new StudySession();
  readonly loading = signal(false);
  readonly failed = signal(false);
  readonly rows = computed(() => {
    const questions = new Map(this.edition()?.questions.map(q => [q.versionId, q]));
    return this.session.results()?.flatMap(row => {
      const question = questions.get(row.id);
      return question ? [{ ...row, question }] : [];
    });
  });

  async ngOnInit() {
    const place = this.place();
    this.session.restore(place.eventIds);
    try {
      const { tracks } = await requestJson<Collection>("/api/collection");
      const track = tracks.find(t => t.id === this.trackId());
      this.edition.set(track?.editions.find(e => e.questions.some(q => q.path === place.path && q.versionId === place.id)) ?? null);
    } catch { /* O atalho funciona mesmo quando a capa não chega. */ }
  }

  revisit(id: string) {
    const question = this.edition()?.questions.find(item => item.versionId === id);
    if (!question) return;
    this.history.record({
      kind: "question", id, title: question.subject || question.topic,
      path: question.path, trackId: this.trackId(), eventIds: this.session.events(),
    });
    this.navigate.emit(question.path);
  }

  async compare() {
    if (this.loading() || this.rows()) return;
    this.failed.set(false);
    this.loading.set(true);
    try {
      await this.session.finish();
    } catch {
      this.failed.set(true);
    } finally {
      this.loading.set(false);
    }
  }
}
