import { ChangeDetectorRef, Component, inject, input, output, signal } from "@angular/core";
import { requestJson } from "./api-request";

type Discipline = {
  id: string; name: string; count: number; families: string[];
  areas: { name: string; count: number }[];
};

@Component({
  selector: "app-discipline-index",
  templateUrl: "./discipline-index.component.html",
  styleUrl: "./discipline-index.component.css",
})
export class DisciplineIndexComponent {
  readonly current = input("");
  readonly navigate = output<string>();
  readonly entries = signal<Discipline[]>([]);
  readonly state = signal<"loading" | "ready" | "error">("loading");
  private readonly view = inject(ChangeDetectorRef);
  private generation = 0;

  async open(dialog: HTMLDialogElement) {
    const generation = ++this.generation;
    this.state.set("loading");
    // Retire as áreas antigas antes de o foco entrar no diálogo reaberto.
    this.view.detectChanges();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    try {
      const entries = await requestJson<Discipline[]>("/api/catalog/disciplines");
      if (generation !== this.generation) return;
      this.entries.set(entries);
      this.state.set("ready");
    } catch {
      if (generation === this.generation) this.state.set("error");
    }
  }

  choose(dialog: HTMLDialogElement, id: string, area?: string) {
    const query = new URLSearchParams({ tracks: "all", discipline: id });
    if (area) query.set("area", area);
    dialog.close();
    this.navigate.emit("/questoes?" + query);
  }
}
