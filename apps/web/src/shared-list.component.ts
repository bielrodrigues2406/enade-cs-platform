import { Component, HostListener, computed, inject, output, resource, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ApiRequestError, requestJson } from "./api-request";
import { joinNames, plural, questionNumber, type Collection } from "./landing-collection";
import { isPlainClick } from "./public-pages";
import { LIST_TITLE_LIMIT, listAddress, listTitle, parseSharedList } from "./shared-list";
import { TrackService } from "./track.service";

type Row = { versionId: string; path: string; number: number; title: string; track: string; edition: string };

/** Lista recebida por link: mostra as questões na ordem escolhida e as resolve como um treino. */
@Component({
  selector: "app-shared-list",
  imports: [FormsModule],
  templateUrl: "./shared-list.component.html",
  styleUrl: "./shared-list.component.css",
})
export class SharedListComponent {
  private readonly tracks = inject(TrackService);
  readonly navigate = output<string>();
  readonly launch = output<string>();
  readonly practices = output<void>();
  readonly browse = output<void>();
  readonly busy = output<boolean>();

  readonly list = signal(parseSharedList(location.hash));
  readonly name = signal(this.list()?.title ?? "");
  readonly saving = signal(false);
  readonly error = signal("");
  /** Outro treino em andamento, ou questão alterada enquanto a página estava aberta. */
  readonly conflict = signal(false);
  readonly copied = signal(false);
  /** Endereço à mostra quando o navegador não deixa copiar. */
  readonly manualLink = signal("");
  readonly titleLimit = LIST_TITLE_LIMIT;
  readonly number = questionNumber;
  private requestId = crypto.randomUUID();

  readonly collection = resource({
    params: () => this.list() ? "/api/collection" : undefined,
    loader: ({ params, abortSignal }) => requestJson<Collection>(params, { signal: abortSignal }),
  });
  readonly rows = computed(() => {
    const available = new Map<string, Row>();
    for (const track of this.collection.value()?.tracks ?? []) {
      const name = this.tracks.tracks().find((candidate) => candidate.id === track.id)?.name ?? track.id;
      for (const edition of track.editions) {
        for (const question of edition.questions) {
          available.set(question.path, {
            versionId: question.versionId, path: question.path, number: question.number,
            title: question.subject || question.topic, track: name, edition: `${name} · ${edition.shortLabel}`,
          });
        }
      }
    }
    return this.list()?.questions.flatMap((path) => available.get(path) ?? []) ?? [];
  });
  readonly missing = computed(() => (this.list()?.questions.length ?? 0) - this.rows().length);
  readonly summary = computed(() =>
    `${plural(this.rows().length, "questão oficial", "questões oficiais")} · ${joinNames([...new Set(this.rows().map((row) => row.track))])}`);

  /** Outro link de lista colado na mesma aba muda só o "#". */
  @HostListener("window:hashchange")
  readAddress() {
    this.list.set(parseSharedList(location.hash));
    this.name.set(this.list()?.title ?? "");
    this.requestId = crypto.randomUUID();
    this.error.set("");
    this.conflict.set(false);
    this.manualLink.set("");
  }

  async start() {
    const rows = this.rows();
    if (this.saving() || !rows.length) return;
    this.saving.set(true);
    this.busy.emit(true);
    this.error.set("");
    this.conflict.set(false);
    try {
      const { id } = await requestJson<{ id: string }>("/api/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: this.requestId, size: rows.length, source: "OFFICIAL_ONLY", area: null,
          catalogIds: rows.map((row) => row.versionId),
        }),
      });
      this.busy.emit(false);
      this.launch.emit(id);
    } catch (error) {
      this.conflict.set(error instanceof ApiRequestError && error.status === 409);
      this.error.set(error instanceof Error ? error.message : "Não foi possível começar. Tente novamente.");
      this.busy.emit(false);
    } finally {
      this.saving.set(false);
    }
  }

  async copyLink() {
    const list = this.list();
    if (!list) return;
    const named = { ...list, title: listTitle(this.name()) };
    const address = listAddress(named);
    this.list.set(named);
    this.name.set(named.title);
    history.replaceState(history.state, "", address);
    const link = location.origin + address;
    try {
      await navigator.clipboard.writeText(link);
      this.manualLink.set("");
      this.copied.set(true);
    } catch {
      this.copied.set(false);
      this.manualLink.set(link);
    }
  }

  open(event: MouseEvent, path: string) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    this.navigate.emit(path);
  }
}
