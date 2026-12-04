import { Component, afterNextRender, input, output } from "@angular/core";
import { isPlainClick, type PublicTrackRef } from "./public-pages";

/**
 * Endereço abaixo de uma trilha que não é prova nem questão publicada. O
 * servidor responde 404 fora do índice; aqui a pessoa volta à trilha ou ao banco.
 */
@Component({
  selector: "app-public-missing",
  templateUrl: "./public-missing.component.html",
  styleUrl: "./public-missing.component.css",
})
export class PublicMissingComponent {
  readonly track = input.required<PublicTrackRef>();
  readonly navigate = output<string>();
  readonly browse = output<void>();
  /** Primeiro desenho: a aplicação já pode tomar o lugar da prévia do servidor. */
  readonly shown = output<void>();

  constructor() {
    afterNextRender(() => this.shown.emit());
  }

  follow(event: MouseEvent) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    this.navigate.emit(this.track().path);
  }
}
