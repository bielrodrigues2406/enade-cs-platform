import { Component, computed, input, output } from "@angular/core";
import { isPlainClick, type PublicQuestion } from "./public-pages";
import { PublicTrailComponent, type Crumb } from "./public-trail.component";

/** Navegação da edição. Só a correção mostra o gabarito, após a confirmação. */
@Component({
  selector: "app-public-question",
  imports: [PublicTrailComponent],
  templateUrl: "./public-question.component.html",
  styleUrl: "./public-question.component.css",
})
export class PublicQuestionComponent {
  readonly question = input.required<PublicQuestion>();
  readonly answered = input(false);
  readonly navigate = output<string>();

  readonly crumbs = computed<Crumb[]>(() => {
    const { track, edition, number, path } = this.question();
    return [
      { name: "Início", path: "/" },
      { name: track.name, path: track.path },
      { name: edition.shortLabel, path: edition.path },
      { name: `Questão ${number}`, path },
    ];
  });

  follow(event: MouseEvent, path: string) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    this.navigate.emit(path);
  }
}
