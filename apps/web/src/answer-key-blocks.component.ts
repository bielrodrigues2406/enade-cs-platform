import { Component, input } from "@angular/core";
import { AnswerKeyInlineComponent } from "./answer-key-inline.component";
import type { Block } from "./answer-key-2026.types";

/** Texto-base de uma questão do caderno: parágrafos, listas, código, tabelas e figuras. */
@Component({
  selector: "app-answer-key-blocks",
  imports: [AnswerKeyInlineComponent],
  templateUrl: "./answer-key-blocks.component.html",
  styleUrl: "./answer-key-blocks.component.css",
})
export class AnswerKeyBlocksComponent {
  readonly blocks = input.required<Block[]>();
}
