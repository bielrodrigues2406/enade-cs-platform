import { Component, computed, input, output } from "@angular/core";
import { questionLabel } from "./answer-key-2026";
import type { ObjectiveQuestion } from "./answer-key-2026.types";

/** Linha da folha: uma objetiva (com a letra) ou a discursiva (gabarito "***", como o Inep publica). */
type SheetRow =
  | { kind: "objetiva"; number: number; label: string; answer: string; caution: boolean }
  | { kind: "discursiva"; label: string };

/** Quantas linhas por coluna da folha: 01–15 + discursiva, 16–30, 31–45. */
const COLUMN_BREAKS = [16, 31];

/**
 * Folha de gabarito no formato que o Inep publica: Item | Gabarito, na ordem
 * do caderno, com a discursiva na posição em que aparece (depois da questão 15).
 */
@Component({
  selector: "app-answer-key-table",
  templateUrl: "./answer-key-table.component.html",
  styleUrl: "./answer-key-table.component.css",
})
export class AnswerKeyTableComponent {
  readonly questions = input.required<readonly ObjectiveQuestion[]>();
  readonly booklet = input.required<string>();
  readonly open = output<number>();

  readonly columns = computed(() => {
    const rows: SheetRow[] = [];
    for (const question of this.questions()) {
      rows.push({
        kind: "objetiva", number: question.number, label: `Questão ${questionLabel(question.number)}`,
        answer: question.answer, caution: question.confidence === "media",
      });
      if (question.number === 15) rows.push({ kind: "discursiva", label: "Questão discursiva 1" });
    }
    return splitColumns(rows);
  });
}

function splitColumns(rows: SheetRow[]): SheetRow[][] {
  const firstSplit = rows.findIndex((row) => row.kind === "objetiva" && row.number === COLUMN_BREAKS[0]);
  const secondSplit = rows.findIndex((row) => row.kind === "objetiva" && row.number === COLUMN_BREAKS[1]);
  return [rows.slice(0, firstSplit), rows.slice(firstSplit, secondSplit), rows.slice(secondSplit)];
}
