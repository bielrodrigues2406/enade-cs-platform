import { Component, EventEmitter, Output, computed, input, signal } from "@angular/core";
import { requestJson } from "./api-request";
import type { CoreAreaSummary } from "./core.types";

@Component({
  selector: "app-core-map",
  templateUrl: "./core-map.component.html",
  styleUrl: "./core-map.component.css",
})
export class CoreMapComponent {
  readonly enade = input.required<boolean>();
  @Output() open = new EventEmitter<string>();
  areas = signal<CoreAreaSummary[] | null>(null);
  error = signal("");

  /** Específicas por peso histórico; a Formação Geral à parte. */
  specific = computed(() => {
    const areas = (this.areas() ?? []).filter(a => a.share !== null);
    return this.enade() ? areas : areas.sort((a, b) => a.area.localeCompare(b.area, "pt-BR"));
  });
  general = computed(() => (this.areas() ?? []).find((a) => a.share === null) ?? null);
  readonly showHistory = signal(false);
  started = computed(() => this.specific().some((a) => a.confidence.value > 0));

  ngOnInit() { void this.load(); }

  async load() {
    this.error.set("");
    try {
      this.areas.set((await requestJson<{ areas: CoreAreaSummary[] }>("/api/core")).areas);
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : "Não foi possível carregar o núcleo. Tente novamente.");
    }
  }

  /** Percentual com vírgula, como se escreve em português. */
  pct(value: number | null) {
    return (value ?? 0).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
  }
  editionsWith(area: CoreAreaSummary) {
    return area.history.editions.filter((e) => e.count > 0).length;
  }
  confidenceLabel(area: CoreAreaSummary) {
    return area.confidence.value > 0 ? `, confiança ${area.confidence.value} de 100` : "";
  }
  rowLabel(area: CoreAreaSummary) {
    const confidence = this.enade() && area.confidence.value ? `confiança ${area.confidence.value} de 100; ` : "";
    const count = area.lessons ? `${area.lessons} lições` : `${area.concepts} conceitos`;
    return `${area.area}: ${confidence}${count}`;
  }
}
