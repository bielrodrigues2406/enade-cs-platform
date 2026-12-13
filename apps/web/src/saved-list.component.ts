import { Component, computed, inject, output, signal } from "@angular/core";
import { requestJson } from "./api-request";
import { SavedQuestions } from "./saved-questions";
import type { Collection } from "./landing-collection";
import { isPlainClick } from "./public-pages";
import { TrackService } from "./track.service";

@Component({
  selector: "app-saved-list",
  templateUrl: "./saved-list.component.html",
  styleUrl: "./saved-list.component.css",
})
export class SavedListComponent {
  readonly saved = inject(SavedQuestions);
  private readonly tracks = inject(TrackService);
  readonly navigate = output<string>();
  readonly collection = signal<Collection | null>(null);
  readonly failed = signal(false);
  readonly items = computed(() => {
    const available = new Map<string, { path: string; title: string; reference: string }>();
    for (const track of this.collection()?.tracks ?? []) {
      const name = this.tracks.tracks().find(t => t.id === track.id)?.name ?? track.id;
      for (const edition of track.editions) {
        for (const question of edition.questions) {
          if (!this.saved.has(question.versionId)) continue;
          available.set(question.versionId, {
            path: question.path, title: question.subject || question.topic,
            reference: name + " · " + edition.shortLabel + " · Questão " + question.number,
          });
        }
      }
    }
    return [...this.saved.ids()].reverse().map(id => ({ id, item: available.get(id) }));
  });

  async open(dialog: HTMLDialogElement) {
    this.failed.set(false);
    this.collection.set(null);
    dialog.showModal();
    if (!this.saved.ids().size) return;
    try {
      this.collection.set(await requestJson<Collection>("/api/collection"));
    } catch {
      this.failed.set(true);
    }
  }

  follow(event: MouseEvent, path: string, dialog: HTMLDialogElement) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    dialog.close();
    this.navigate.emit(path);
  }
}
