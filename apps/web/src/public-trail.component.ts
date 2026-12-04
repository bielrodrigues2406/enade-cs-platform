import { Component, input, output } from "@angular/core";
import { isPlainClick } from "./public-pages";

export type Crumb = { name: string; path: string };

/**
 * Caminho da página pública (Início › trilha › edição › questão), como na
 * prévia do servidor. Os itens são links de verdade; o clique comum navega
 * dentro da aplicação, e Ctrl ou o botão do meio abrem outra aba.
 */
@Component({
  selector: "app-public-trail",
  templateUrl: "./public-trail.component.html",
  styleUrl: "./public-trail.component.css",
})
export class PublicTrailComponent {
  readonly crumbs = input.required<readonly Crumb[]>();
  readonly navigate = output<string>();

  follow(event: MouseEvent, path: string) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    this.navigate.emit(path);
  }
}
