import { Component, input, output } from "@angular/core";
import { MascotComponent } from "./mascot.component";
// Só o caminho: importar o módulo do gabarito traria as 45 questões para o pacote inicial.
import { SECTION_PATHS } from "./study-navigation";

/**
 * Chamada para o gabarito extraoficial na página inicial. É um link de verdade
 * (abre em outra aba, pode ser copiado); o clique simples navega dentro do app.
 */
@Component({
  selector: "app-answer-key-promo",
  imports: [MascotComponent],
  templateUrl: "./answer-key-promo.component.html",
  styleUrl: "./answer-key-promo.component.css",
  host: { "[class.on-cover]": "tone() === 'cover'" },
})
export class AnswerKeyPromoComponent {
  /** "cover": sobre a capa azul da página pública; "paper": sobre o papel do painel. */
  readonly tone = input<"cover" | "paper">("paper");
  readonly open = output<void>();
  readonly href = SECTION_PATHS.gabarito;

  follow(event: MouseEvent) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    this.open.emit();
  }
}
