import { Component, input } from "@angular/core";

/** O que está escrito sobre a letra: o círculo do aluno e, depois de conferir, a caneta vermelha. */
export type Pen = { chosen: boolean; verdict: "right" | "wrong" | "key" | null };

@Component({
  selector: "app-pen-mark",
  templateUrl: "./pen-mark.component.html",
  styleUrl: "./pen-mark.component.css",
  host: { "aria-hidden": "true" },
})
export class PenMarkComponent {
  readonly pen = input.required<Pen>();
}
