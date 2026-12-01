import { Component, input } from "@angular/core";

/**
 * Folha física do caderno comentado: exibe cabeçalho de fólio com progresso
 * de leitura (1–46), bordas de folhas empilhadas e lombada central no modo duas páginas.
 */
@Component({
  selector: "app-answer-key-sheet",
  templateUrl: "./answer-key-sheet.component.html",
  styleUrl: "./answer-key-sheet.component.css",
})
export class AnswerKeySheetComponent {
  readonly heading = input.required<string>();
  readonly headingId = input.required<string>();
  readonly meta = input("");
  /** Número da folha no caderno paginado (ex.: "Folha 20 de 46"). */
  readonly pageLabel = input("");
  /** Proporção (0 a 1) da posição atual no caderno para o fio de progresso do fólio. */
  readonly progress = input(0);
  /** Ativa a encadernação aberta em duas páginas (lombada central + margens laterais). */
  readonly spread = input(false);
}
