import { signal } from "@angular/core";

/** Folha de rascunho da tentativa. Nunca é serializada ou enviada com a resposta. */
export class AnswerMarks {
  private readonly crossed = signal<readonly string[]>([]);
  readonly active = signal(false);

  has(id: string) { return this.crossed().includes(id); }
  toggle(id: string) {
    this.crossed.update(ids => ids.includes(id) ? ids.filter(key => key !== id) : [...ids, id]);
  }
  choose(id: string) {
    if (this.has(id)) this.toggle(id);
    this.active.set(false);
  }
}

export class Scratchpad {
  private readonly questions = new Map<string, AnswerMarks>();

  forQuestion(id: string) {
    let marks = this.questions.get(id);
    if (!marks) {
      marks = new AnswerMarks();
      this.questions.set(id, marks);
    }
    return marks;
  }

  reset() { this.questions.clear(); }
}
