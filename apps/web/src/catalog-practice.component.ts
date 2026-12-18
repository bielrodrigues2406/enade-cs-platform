import { Component, computed, input, output, signal } from "@angular/core";
import { ApiRequestError, requestJson } from "./api-request";

type Picked = { id: string; family: string; year: number; number: number; cover: string | null };
type Plan = { active: { id: string } | null; items: Picked[] };

@Component({
  selector: "app-catalog-practice",
  templateUrl: "./catalog-practice.component.html",
  styleUrl: "./catalog-practice.component.css",
})
export class CatalogPracticeComponent {
  readonly url = input.required<string>();
  readonly area = input.required<string>();
  readonly subject = input.required<string>();
  readonly launch = output<string>();
  readonly busy = output<boolean>();
  readonly plan = signal<Plan | null>(null);
  readonly size = signal(5);
  readonly saving = signal(false);
  readonly error = signal("");
  readonly refresh = signal(false);
  readonly sizes = computed(() => {
    const max = this.plan()?.items.length ?? 0;
    return [...[3, 5, 10, 20].filter(n => n < max), max];
  });
  readonly selected = computed(() => this.plan()?.items.slice(0, this.size()) ?? []);
  readonly covers = computed(() => [...new Set(this.selected().map(row => row.cover).filter(Boolean))].slice(0, 3));
  readonly sources = computed(() => {
    const counts = new Map<string, number>();
    for (const item of this.selected()) counts.set(item.family, (counts.get(item.family) ?? 0) + 1);
    return Array.from(counts, ([name, count]) => ({ name, count }));
  });
  private requestId = "";
  private generation = 0;

  async prepare(dialog: HTMLDialogElement) {
    const generation = ++this.generation;
    this.plan.set(null);
    this.error.set("");
    this.refresh.set(false);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    try {
      const plan = await requestJson<Plan>(this.url());
      if (generation !== this.generation || !dialog.open) return;
      this.plan.set(plan);
      this.choose(Math.min(5, plan.items.length));
    } catch {
      if (generation === this.generation) this.error.set("Não foi possível carregar as questões.");
    }
  }

  choose(size: number) {
    if (this.saving()) return;
    this.requestId = crypto.randomUUID();
    this.size.set(size);
    this.error.set("");
  }

  async start(dialog: HTMLDialogElement) {
    if (this.saving() || !this.selected().length || this.refresh()) return;
    this.saving.set(true);
    this.busy.emit(true);
    this.error.set("");
    try {
      const { id } = await requestJson<{ id: string }>("/api/practice", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: this.requestId, size: this.size(), source: "OFFICIAL_ONLY",
          area: this.area() || null, catalogIds: this.selected().map(item => item.id) }),
      });
      dialog.close();
      this.busy.emit(false);
      this.launch.emit(id);
    } catch (err) {
      this.refresh.set(err instanceof ApiRequestError && err.status === 409);
      this.error.set(err instanceof Error ? err.message : "Não foi possível iniciar o treino.");
      this.busy.emit(false);
    } finally { this.saving.set(false); }
  }
}
