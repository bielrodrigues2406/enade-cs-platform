import { Component, computed, input, output } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type { Pen } from "./pen-mark.component";

/**
 * Uma alternativa na folha. Antes da resposta, marca e risca; depois, abre a
 * nota dela. O desenho da alternativa é projetado: as palavras impressas ou,
 * quando a letra não foi localizada, a bolinha do cartão.
 */
@Component({
  selector: "app-paper-option",
  imports: [NgTemplateOutlet],
  templateUrl: "./paper-option.component.html",
  styleUrl: "./paper-option.component.css",
  host: { "[class.struck]": "struck()", "[class.graded]": "!!pen().verdict", "[class.chosen]": "pen().chosen", "[class.answered]": "answered()" },
})
export class PaperOptionComponent {
  readonly letter = input.required<string>();
  /** Transcrição automática, para quem usa leitor de tela. */
  readonly transcript = input("");
  readonly pen = input.required<Pen>();
  readonly struck = input(false);
  /** Comprimento do risco. */
  readonly reach = input("100%");
  readonly busy = input(false);
  readonly answered = input(false);
  /** Identificador da nota, quando há o que abrir. */
  readonly note = input<string | null>(null);
  readonly expanded = input(false);
  readonly pick = output<void>();
  readonly strike = output<void>();
  readonly toggle = output<void>();

  readonly outcome = computed(() => {
    const { chosen, verdict } = this.pen();
    if (verdict === "key") return "gabarito";
    if (verdict === "right") return "sua resposta, correta";
    return chosen ? "sua resposta, incorreta" : "";
  });
  readonly label = computed(() => ["Alternativa " + this.letter(), this.outcome()].filter(Boolean).join(", "));
  readonly description = computed(() => [
    this.struck() ? "Riscada." : "", this.transcript() ? "Transcrição automática: " + this.transcript() : "",
  ].filter(Boolean).join(" ") || null);
}
