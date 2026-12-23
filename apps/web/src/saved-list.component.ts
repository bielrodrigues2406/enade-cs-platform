import { Component, Injector, afterNextRender, computed, inject, input, linkedSignal, output, resource, signal } from "@angular/core";
import { requestJson } from "./api-request";
import { SavedQuestions } from "./saved-questions";
import { questionNumber, type Collection } from "./landing-collection";
import { isPlainClick } from "./public-pages";
import { LIST_LIMIT, listAddress } from "./shared-list";
import { TrackService } from "./track.service";

type Reference = { path: string; title: string; edition: string; label: string; number: number };
type Row = { id: string; item?: Reference; pending: boolean };
type EditionGroup = { key: string; edition?: string; label?: string; rows: Row[] };
type Removal = { id: string; position: number; restore: () => boolean };

@Component({
  selector: "app-saved-list",
  templateUrl: "./saved-list.component.html",
  styleUrl: "./saved-list.component.css",
})
export class SavedListComponent {
  readonly saved = inject(SavedQuestions);
  private readonly tracks = inject(TrackService);
  private readonly injector = inject(Injector);
  readonly canBrowse = input(true);
  readonly browse = output<void>();
  readonly navigate = output<string>();
  /** Endereço de uma lista com as questões salvas. */
  readonly share = output<string>();
  private readonly opened = signal(false);
  // Outra aba pode ter restaurado esta mesma versão.
  readonly removed = linkedSignal<ReadonlySet<string>, Removal | null>({
    source: this.saved.ids,
    computation: (ids, previous) => previous?.value && !ids.has(previous.value.id) ? previous.value : null,
  });
  // A primeira marcação pode chegar de outra aba enquanto a lista vazia está aberta.
  // Cruzar os IDs no navegador. A consulta não leva a lista privada ao servidor.
  // Só mudar o parâmetro quando a lista passar a precisar do mapa ou deixar de usá-lo.
  private readonly collectionPath = computed(() =>
    this.opened() && (this.saved.ids().size || this.removed()) ? "/api/collection" : undefined,
  );
  readonly collection = resource({
    params: this.collectionPath,
    loader: ({ params, abortSignal }) => requestJson<Collection>(params, { signal: abortSignal }),
  });
  readonly number = questionNumber;
  readonly groups = computed(() => {
    const ids = [...this.saved.ids()].reverse();
    const removed = this.removed();
    if (removed) ids.splice(removed.position, 0, removed.id);
    const available = new Map<string, Reference>();
    for (const track of this.collection.value()?.tracks ?? []) {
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
    // Manter a ordem de marcação. Cada sequência tem um cabeçalho que a acompanha na rolagem.
    const groups: EditionGroup[] = [];
    for (const id of ids) {
      const item = available.get(id);
      let group = groups.at(-1);
      if (!group || group.edition !== item?.edition) {
        group = { key: id, edition: item?.edition, label: item?.label, rows: [] };
        groups.push(group);
      }
      group.rows.push({ id, item, pending: removed?.id === id });
    }
    return groups;
  });

  /** Na ordem em que foram salvas; a mais antiga primeiro. */
  readonly shareable = computed(() => this.groups().flatMap((group) => group.rows)
    .flatMap((row) => row.item && !row.pending ? row.item.path : []).reverse());
  readonly shareLimit = LIST_LIMIT;

  shareAsList(dialog: HTMLDialogElement) {
    dialog.close();
    this.share.emit(listAddress({ title: "", questions: this.shareable() }));
  }

  open(dialog: HTMLDialogElement) {
    this.saved.reload();
    this.opened.set(true);
    dialog.showModal();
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
    this.opened.set(false);
    this.removed.set(null);
  }

  follow(event: MouseEvent, path: string, dialog: HTMLDialogElement) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    dialog.close();
    this.navigate.emit(path);
  }
}
