import { Component, computed, inject, input, output } from "@angular/core";
import type { ExamTrack, Program } from "./exam-tracks";
import type { Shelf } from "./landing-collection";
import { isPlainClick } from "./public-pages";
import { ResumeService } from "./resume.service";

@Component({
  selector: "app-program-shelf",
  templateUrl: "./program-shelf.component.html",
  styleUrl: "./program-shelf.component.css",
})
export class ProgramShelfComponent {
  readonly shelf = input<Shelf>();
  readonly track = input.required<ExamTrack>();
  readonly selected = input.required<Program | null>();
  readonly choose = output<Program | null>();
  readonly navigate = output<string>();
  readonly bank = output<void>();
  private readonly history = inject(ResumeService);
  readonly groups = computed(() => (this.track().programs ?? []).map(program => ({
    program, books: this.shelf()?.books.filter(b => program.paths.includes(b.path)) ?? [],
  })));
  readonly archive = computed(() => this.shelf()?.books.filter(b =>
    !this.groups().some(g => g.program.paths.includes(b.path))));
  readonly books = computed(() => this.groups().find(g => g.program.id === this.selected()?.id)?.books ?? []);
  readonly marker = computed(() => {
    const mark = this.history.edition(this.track());
    return mark && this.books().some(b => mark.goTo.path === b.path + "/q" + mark.goTo.number && b.numbers.includes(mark.goTo.number)) ? mark : null;
  });

  open(event: MouseEvent, path: string) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    this.navigate.emit(path);
  }
}
