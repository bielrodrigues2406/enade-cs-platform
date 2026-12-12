import { signal } from "@angular/core";
import { requestJson } from "./api-request";

type Attempt = { letter: string; correct: boolean };
export type ResultRow = {
  id: string;
  title: string;
  questionNumber: number | null;
  first: Attempt;
  last: Attempt;
};

/** Uma passagem pela seleção. As tentativas continuam no servidor quando a passagem termina. */
export class StudySession {
  readonly events = signal<string[]>([]);
  readonly results = signal<ResultRow[] | null>(null);
  private readonly addresses = new Map<string, string>();
  private retryId = "";

  reset() {
    this.events.set([]);
    this.results.set(null);
    this.addresses.clear();
    this.retryId = "";
  }

  record(event: string, version: string, path?: string) {
    if (path) this.addresses.set(version, path);
    this.events.update(ids => ids.includes(event) ? ids : [...ids, event]);
  }

  async finish() {
    const ids = this.events();
    const rows = new Map<string, ResultRow>();
    for (let start = 0; start < ids.length; start += 1000) {
      const { items } = await requestJson<{ items: ResultRow[] }>("/api/study-results", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventIds: ids.slice(start, start + 1000) }),
      });
      if (this.events() !== ids) return;
      for (const item of items) {
        const previous = rows.get(item.id);
        rows.set(item.id, previous ? { ...previous, last: item.last } : item);
      }
    }
    this.results.set([...rows.values()]);
  }

  repeat(id: string) {
    this.retryId = id;
    this.results.set(null);
    return this.addresses.get(id);
  }

  repeating(id: string) { return id === this.retryId; }
}
