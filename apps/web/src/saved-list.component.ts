import { Component, Injector, OnDestroy, afterNextRender, computed, inject, output, signal } from "@angular/core";
import { requestJson } from "./api-request";
import { SavedQuestions } from "./saved-questions";
import { questionNumber, type Collection } from "./landing-collection";
import { isPlainClick } from "./public-pages";
import { TrackService } from "./track.service";

type Reference = { path: string; title: string; edition: string; label: string; number: number };
type Removal = { id: string; position: number; restore: () => boolean };

@Component({
  selector: "app-saved-list",
  templateUrl: "./saved-list.component.html",
  styleUrl: "./saved-list.component.css",
})
export class SavedListComponent implements OnDestroy {
  readonly saved = inject(SavedQuestions);
  private readonly tracks = inject(TrackService);
  private readonly injector = inject(Injector);
  private request?: AbortController;
  readonly navigate = output<string>();
  readonly collection = signal<Collection | null>(null);
  readonly failed = signal(false);
  readonly removed = signal<Removal | null>(null);
  readonly number = questionNumber;
  readonly items = computed(() => {
    const ids = [...this.saved.ids()].reverse();
    const removed = this.removed();
    if (removed && !this.saved.has(removed.id)) ids.splice(removed.position, 0, removed.id);
    const available = new Map<string, Reference>();
    for (const track of this.collection()?.tracks ?? []) {
      const name = this.tracks.tracks().find(t => t.id === track.id)?.name ?? track.id;
      for (const edition of track.editions) {
        for (const question of edition.questions) {
          if (!this.saved.has(question.versionId) && question.versionId !== removed?.id) continue;
          available.set(question.versionId, {
            path: question.path, title: question.subject || question.topic,
            number: question.number, edition: edition.path, label: name + " · " + edition.shortLabel,
          });
        }
      }
    }
    // Só omitir a edição quando as vizinhas já a identificam. Não reordenar por prova.
    return ids.map((id, index) => {
      const item = available.get(id);
      const heading = item && item.edition !== available.get(ids[index - 1])?.edition;
      return { id, item, heading, pending: removed?.id === id && !this.saved.has(id) };
    });
  });

  async open(dialog: HTMLDialogElement) {
    this.reset();
    this.saved.reload();
    this.failed.set(false);
    this.collection.set(null);
    if (!dialog.open) dialog.showModal();
    if (!this.saved.ids().size) return;
    const { signal } = this.request = new AbortController();
    try {
      // Cruzar no navegador. Nunca enviar ao servidor a lista privada de marcações.
      const data = await requestJson<Collection>("/api/collection", { signal });
      if (!signal.aborted) this.collection.set(data);
    } catch {
      if (!signal.aborted) this.failed.set(true);
    }
  }

  change(id: string, row: HTMLElement) {
    const removal = this.removed();
    if (removal?.id === id) {
      if (!removal.restore()) return;
      this.removed.set(null);
    } else {
      const position = [...this.saved.ids()].reverse().indexOf(id);
      const restore = this.saved.remove(id);
      if (!restore) return;
      this.removed.set({ id, position, restore });
    }
    afterNextRender(() => row.querySelector<HTMLElement>("button")?.focus(),
      { injector: this.injector });
  }

  reset() {
    this.request?.abort();
    this.removed.set(null);
  }

  ngOnDestroy() { this.reset(); }

  follow(event: MouseEvent, path: string, dialog: HTMLDialogElement) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    dialog.close();
    this.navigate.emit(path);
  }
}
