import { DestroyRef, Injectable, inject, signal } from "@angular/core";
import type { QuestionContent } from "./question-content.component";
import { optionLetter } from "./question-options";

/** ADR-021. As figuras da leitura e os recortes da página têm índices distintos. */
export type ReadingBlock =
  | { kind: "paragraph" | "code"; text: string }
  | { kind: "list"; ordered: boolean; items: string[] }
  | { kind: "table"; header: string[]; rows: string[][] }
  | { kind: "assertions"; items: { label: string; text: string }[] }
  | { kind: "figure"; image: number; alt: string };

export type QuestionReading = {
  status: "NONE" | "CONFERRED";
  blocks: ReadingBlock[];
  options: { letter: string; blocks: ReadingBlock[] }[];
  figures: { url: string; width: number; height: number; page: number }[];
};

/** Em uma resposta incompleta, preserve a página inteira, inclusive as alternativas. */
export function conferredReading(question: QuestionContent): QuestionReading | null {
  const reading = question.reading;
  if (question.withdrawn || question.origin !== "OFFICIAL" || question.presentation !== "IMAGE" ||
      !question.images?.length || reading?.status !== "CONFERRED" ||
      !Array.isArray(reading.options) || reading.options.length !== question.options.length || !Array.isArray(reading.figures)) return null;

  const complete = (blocks: ReadingBlock[]) => Array.isArray(blocks) && blocks.length && blocks.every(block => {
    if (block.kind !== "figure") return true;
    const image = reading.figures[block.image];
    return image && image.width > 0 && image.height > 0 && /^\/api\/question-images\/[a-f0-9]{64}\.webp$/.test(image.url);
  });
  return complete(reading.blocks) && reading.options.every((option, i) =>
    option.letter === optionLetter(i) && complete(option.blocks)) ? reading : null;
}

/** O enunciado e a folha de respostas mudam juntos, inclusive ao girar o aparelho. */
@Injectable({ providedIn: "root" })
export class ReadingLayout {
  private readonly media = matchMedia("(width < 768px)");
  readonly compact = signal(this.media.matches);

  // O visor se adapta ao espaço por CSS. Só troque o enunciado e a folha
  // depois de fechar, para não destruir o diálogo ou o rádio com foco.
  private viewer?: HTMLDialogElement;

  opened(viewer: HTMLDialogElement) {
    this.viewer = viewer;
  }

  closed(viewer: HTMLDialogElement) {
    if (viewer !== this.viewer) return false;
    this.viewer = undefined;
    const changed = this.compact() !== this.media.matches;
    this.compact.set(this.media.matches);
    return changed;
  }

  constructor() {
    const update = () => {
      if (!this.viewer) this.compact.set(this.media.matches);
    };
    this.media.addEventListener("change", update);
    inject(DestroyRef).onDestroy(() => this.media.removeEventListener("change", update));
  }

  inline(question: QuestionContent) {
    return this.compact() ? conferredReading(question) : null;
  }
}
