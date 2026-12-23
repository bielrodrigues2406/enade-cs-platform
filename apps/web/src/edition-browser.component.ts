import { Component, computed, inject, input, output, signal } from "@angular/core";
import type { ExamTrack } from "./exam-tracks";
import { FamilyLandscapeComponent } from "./family-landscape.component";
import { editionCourse, plural, type Collection, type CollectionEdition } from "./landing-collection";
import { isPlainClick } from "./public-pages";
import { ResumeService } from "./resume.service";

@Component({
  selector: "app-edition-browser",
  imports: [FamilyLandscapeComponent],
  templateUrl: "./edition-browser.component.html",
  styleUrl: "./edition-browser.component.css",
})
export class EditionBrowserComponent {
  readonly track = input.required<ExamTrack>();
  readonly navigate = output<string>();
  degree(item: CollectionEdition) { return editionCourse(this.track(), item.path, item.shortLabel); }
  readonly plural = plural;
  readonly collection = input.required<Collection>();
  readonly editions = computed(() => {
    const track = this.collection().tracks.find(item => item.id === this.track().id);
    return track?.editions.filter(book => book.questions.length) ?? [];
  });
  readonly current = signal<CollectionEdition | null>(null);
  readonly position = signal(0);
  readonly question = computed(() => this.current()?.questions[this.position()]);
  private readonly history = inject(ResumeService);
  readonly marker = computed(() => this.history.edition(this.track())?.path);
  readonly marked = computed(() => this.editions().find(book =>
    book.questions.some(question => question.path === this.marker())));

  ngOnInit() {
    const first = this.marked() ?? this.editions()[0];
    if (first) this.pick(first);
  }

  seek(position: number) {
    // A tecla End pode chegar antes de o navegador atualizar o limite da edição.
    const last = (this.current()?.questions.length ?? 1) - 1;
    this.position.set(Math.min(position, last));
  }

  pick(book: CollectionEdition) {
    this.current.set(book);
    this.position.set(Math.max(0, book.questions.findIndex(q => q.path === this.marker())));
  }

  follow(event: MouseEvent, path: string) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    this.navigate.emit(path);
  }
}
