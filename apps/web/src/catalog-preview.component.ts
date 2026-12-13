import { Component, input, resource } from "@angular/core";
import { requestJson } from "./api-request";
import { QuestionContentComponent, type QuestionContent } from "./question-content.component";

@Component({
  selector: "app-catalog-preview",
  imports: [QuestionContentComponent],
  templateUrl: "./catalog-preview.component.html",
  styleUrl: "./catalog-preview.component.css",
})
export class CatalogPreviewComponent {
  readonly id = input.required<string>();
  // Ler a folha não inicia sessão de estudo nem substitui o marcador.
  readonly sheet = resource({
    params: () => this.id(),
    loader: ({ params, abortSignal }) =>
      requestJson<QuestionContent>("/api/questions/" + encodeURIComponent(params), { signal: abortSignal }),
  });
}
