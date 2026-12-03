import { Component, ElementRef, ViewChild, input, output } from "@angular/core";
import type { ExamTrack } from "./exam-tracks";

@Component({
  selector: "app-track-selector",
  templateUrl: "./track-selector.component.html",
  styleUrl: "./track-selector.component.css",
})
export class TrackSelectorComponent {
  readonly tracks = input<readonly ExamTrack[]>([]);
  readonly active = input<ExamTrack | null>(null);
  readonly disabled = input(false);
  readonly selectTrack = output<ExamTrack>();
  readonly openDossier = output<ExamTrack>();
  @ViewChild("menu") private menu?: ElementRef<HTMLElement>;

  choose(track: ExamTrack) {
    if (this.disabled()) return;
    this.menu?.nativeElement.hidePopover();
    this.selectTrack.emit(track);
  }

  visitDossier(event: MouseEvent, track: ExamTrack) {
    if (this.disabled()) {
      event.preventDefault();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    this.menu?.nativeElement.hidePopover();
    this.openDossier.emit(track);
  }
}
