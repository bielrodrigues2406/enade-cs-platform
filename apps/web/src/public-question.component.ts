import { Component, afterNextRender, computed, input, output } from "@angular/core";
import { isPlainClick, keyLabel, type PublicQuestion } from "./public-pages";
import { PublicTrailComponent, type Crumb } from "./public-trail.component";

/**
 * Moldura da questão aberta por uma página pública (ADR-019): o caminho, a
 * volta para a prova, o gabarito oficial atrás de "ver" enquanto não há
 * resposta e a navegação entre as questões da edição. A resolução em si
 * (alternativas, resposta, correção) é a mesma do banco e entra pelo conteúdo.
 */
@Component({
  selector: "app-public-question",
  imports: [PublicTrailComponent],
  templateUrl: "./public-question.component.html",
  styleUrl: "./public-question.component.css",
})
export class PublicQuestionComponent {
  readonly question = input.required<PublicQuestion>();
  /** Com a resposta confirmada, a correção já mostra a alternativa certa: o gabarito sai daqui. */
  readonly answered = input(false);
  readonly navigate = output<string>();
  /** Primeiro desenho com a questão: a aplicação já pode tomar o lugar da prévia do servidor. */
  readonly shown = output<void>();

  constructor() {
    afterNextRender(() => this.shown.emit());
  }

  readonly crumbs = computed<Crumb[]>(() => {
    const { track, edition, number, path } = this.question();
    return [
      { name: "Início", path: "/" },
      { name: track.name, path: track.path },
      { name: edition.shortLabel, path: edition.path },
      { name: `Questão ${number}`, path },
    ];
  });

  readonly keyLabel = computed(() => keyLabel(this.question().officialAnswer.key.finality));

  follow(event: MouseEvent, path: string) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    this.navigate.emit(path);
  }
}
