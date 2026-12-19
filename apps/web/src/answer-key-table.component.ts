import { Component, computed, input, output } from "@angular/core";
import { hasCaution, questionLabel, type Marks } from "./answer-key-2026";
import type { ObjectiveQuestion } from "./answer-key-2026.types";

/** Linha da folha: uma objetiva (com a letra) ou a discursiva (gabarito "***", como o Inep publica). */
type SheetRow =
  | { kind: "objetiva"; number: number; shortNum: string; label: string; answer: string; caution: boolean; status: "right" | "wrong" | null }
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
  /** Marcações locais, para sinalizar na própria folha o que já foi conferido. */
  readonly marks = input<Marks>({});
  /** Número da questão atualmente aberta no caderno (ou null se na discursiva). */
  readonly activeNumber = input<number | null>(null);
  readonly activeDiscursive = input(false);
  readonly open = output<number>();
  readonly openDiscursive = output<void>();

  readonly tally = computed(() => {
    const marks = this.marks();
    let answered = 0;
    let right = 0;
    for (const q of this.questions()) {
      const m = marks[q.number];
      if (!m) continue;
      answered++;
      if (m === q.answer) right++;
    }
    return { answered, right };
  });

  readonly columns = computed(() => {
    const marks = this.marks();
    const rows: SheetRow[] = [];
    for (const question of this.questions()) {
      const mark = marks[question.number];
      const status = !mark ? null : mark === question.answer ? "right" : "wrong";
      const shortNum = questionLabel(question.number);
      rows.push({
        kind: "objetiva", number: question.number, shortNum, label: `Questão ${shortNum}`,
        answer: question.answer, caution: hasCaution(question), status,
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
