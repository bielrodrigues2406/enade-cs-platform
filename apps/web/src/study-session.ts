import { Scratchpad } from "./answer-marks";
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
  readonly marks = new Scratchpad();
  readonly drafts = new Map<string, string>();
  readonly events = signal<string[]>([]);
  readonly results = signal<ResultRow[] | null>(null);
  private reviewId = "";

  reset() {
    this.marks.reset();
    this.drafts.clear();
    this.events.set([]);
    this.results.set(null);
    this.reviewId = "";
  }

  restore(eventIds: unknown) {
    if (this.events().length || !Array.isArray(eventIds)) return;
    const valid = eventIds.every(id => typeof id === "string" && /^[1-9]\d{0,18}$/.test(id) && BigInt(id) <= 9223372036854775807n);
    if (valid) this.events.set(eventIds);
  }

  record(event: string) {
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

  review(id: string) {
    this.reviewId = id;
    const number = this.results()?.find(row => row.id === id)?.questionNumber;
    this.results.set(null);
    return number;
  }

  reviewing(id: string) { return id === this.reviewId; }
}
