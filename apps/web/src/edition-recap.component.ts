import { Component, computed, inject, input, output, signal } from "@angular/core";
import { requestJson } from "./api-request";
import { editionMapUrl, type CollectionEdition } from "./landing-collection";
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
  readonly opening = signal(true);
  readonly edition = signal<CollectionEdition | null>(null);
  readonly question = computed(() => this.edition()?.questions.find(q => q.versionId === this.place().id));
  /** Depois da resposta, o estudo segue para a próxima questão da prova. */
  readonly next = computed(() => {
    if (!this.place().completed) return undefined;
    const questions = this.edition()?.questions ?? [];
    const current = questions.findIndex(q => q.versionId === this.place().id);
    return current >= 0 ? questions[current + 1] : undefined;
  });
  readonly target = computed(() => this.next() ?? this.question());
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
      const edition = await requestJson<CollectionEdition & { trackId: string }>(editionMapUrl(place.path));
      const matches = edition.trackId === this.trackId() && edition.questions.some(q => q.path === place.path && q.versionId === place.id);
      this.edition.set(matches ? edition : null);
    } catch {
      // O atalho funciona mesmo quando a capa não chega.
    } finally {
      this.opening.set(false);
    }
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
