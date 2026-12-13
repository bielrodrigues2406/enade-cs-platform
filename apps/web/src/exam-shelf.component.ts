import { Component, computed, input, output, signal } from "@angular/core";
import type { ExamTrack } from "./exam-tracks";
import { ShelfPanelComponent } from "./shelf-panel.component";

@Component({
  imports: [ShelfPanelComponent],
  selector: "app-exam-shelf",
  templateUrl: "./exam-shelf.component.html",
  styleUrl: "./exam-shelf.component.css",
})
export class ExamShelfComponent {
  readonly tracks = input<readonly ExamTrack[]>([]);
  readonly active = input<ExamTrack | null>(null);
  readonly disabled = input(false);
  readonly selectTrack = output<ExamTrack>();
  readonly openCourse = output<ExamTrack>();

  readonly resume = output<string>();
  readonly requested = signal(false);
  readonly current = computed(() => this.active() ?? this.tracks().find(track => track.available) ?? null);

  open() {
    if (!this.disabled()) this.requested.set(true);
  }
}
