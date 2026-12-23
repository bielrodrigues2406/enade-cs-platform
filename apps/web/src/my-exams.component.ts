import { Component, computed, inject, input, output, resource } from "@angular/core";
import { requestJson } from "./api-request";
import { examProgress, type MyExam } from "./exam-progress";
import { withTrackParam, type ExamTrack } from "./exam-tracks";
import { buildShelves, type ShelfIndex } from "./landing-collection";
import { isPlainClick } from "./public-pages";
import { TrackService } from "./track.service";

/** As provas do curso com o que a pessoa já respondeu em cada uma, questão por questão. */
@Component({
  selector: "app-my-exams",
  templateUrl: "./my-exams.component.html",
  styleUrl: "./my-exams.component.css",
})
export class MyExamsComponent {
  private readonly selection = inject(TrackService);
  readonly track = input.required<ExamTrack>();
  readonly navigate = output<string>();
  readonly all = output<void>();
  readonly data = resource({
    params: () => ({ track: this.track().id, program: this.selection.program()?.id }),
    loader: async ({ params, abortSignal: signal }) => {
      const [index, mine] = await Promise.all([
        requestJson<ShelfIndex>("/api/collection/index", { signal }),
        requestJson<{ exams: MyExam[] }>("/api/" + withTrackParam("me/exams", params.track, params.program), { signal }),
      ]);
      return { index, exams: mine.exams };
    },
  });
  readonly rows = computed(() => {
    if (!this.data.hasValue()) return [];
    const { index, exams } = this.data.value();
    const shelf = buildShelves([this.track()], index)[0];
    return shelf ? examProgress(shelf, this.selection.program(), exams) : [];
  });
  readonly started = computed(() => this.rows().some((row) => row.cells.some((cell) => cell.state !== "blank")));

  open(event: MouseEvent, path: string) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    this.navigate.emit(path);
  }
}
