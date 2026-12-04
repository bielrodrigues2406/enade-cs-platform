import { Component, OnChanges, SimpleChanges, computed, input, output, signal } from "@angular/core";
import { ApiRequestError, requestJson } from "./api-request";
import { formatMinutesLabel, modalityLabel } from "./exam-tracks";
import { PublicMissingComponent } from "./public-missing.component";
import {
  MISSING_PAGE_TITLE, editionEndpoint, isPlainClick, keyLabel, type PublicAddress, type PublicEdition,
} from "./public-pages";
import { PublicTrailComponent, type Crumb } from "./public-trail.component";

export type EditionAddress = Extract<PublicAddress, { kind: "edition" }>;
type EditionState = "loading" | "ready" | "missing" | "error";

/**
 * Página pública de uma prova oficial (ADR-019): capa da edição, PDFs
 * oficiais, a prova completa quando houver e a lista das questões publicadas.
 */
@Component({
  selector: "app-public-edition",
  imports: [PublicTrailComponent, PublicMissingComponent],
  templateUrl: "./public-edition.component.html",
  // A folha do dossiê da trilha dá a capa, as seções e o colofão; a lista de questões é desta página.
  styleUrls: ["./track-dossier.component.css", "./public-edition.component.css"],
})
export class PublicEditionComponent implements OnChanges {
  readonly address = input.required<EditionAddress>();
  /** Clique comum num link desta página: a aplicação navega sem recarregar. */
  readonly navigate = output<string>();
  readonly browse = output<void>();
  readonly fullExam = output<{ trackId: string; editionId: string }>();
  /** Página pronta (ou não encontrada), com o título dela. Erro de rede não conta: a prévia continua. */
  readonly settled = output<string>();

  readonly state = signal<EditionState>("loading");
  readonly edition = signal<PublicEdition | null>(null);
  readonly error = signal("");
  private request = 0;

  readonly crumbs = computed<Crumb[]>(() => {
    const { track, path } = this.address();
    const trail = [{ name: "Início", path: "/" }, { name: track.name, path: track.path }];
    if (this.state() === "missing") return [...trail, { name: "Página não encontrada", path }];
    return [...trail, { name: this.edition()?.shortLabel ?? "Prova", path }];
  });

  ngOnChanges(changes: SimpleChanges) {
    if (changes["address"]) void this.load();
  }

  async load() {
    const { track, segment } = this.address();
    const current = ++this.request;
    this.state.set("loading");
    this.error.set("");
    try {
      const edition = await requestJson<PublicEdition>(editionEndpoint(track.id, segment));
      if (current !== this.request) return;
      this.edition.set(edition);
      this.state.set("ready");
      this.settled.emit(edition.pageTitle);
    } catch (err) {
      if (current !== this.request) return;
      if (err instanceof ApiRequestError && err.status === 404) {
        this.state.set("missing");
        this.settled.emit(MISSING_PAGE_TITLE);
        return;
      }
      this.error.set(err instanceof Error ? err.message : "Não foi possível carregar esta prova.");
      this.state.set("error");
    }
  }

  follow(event: MouseEvent, path: string) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    this.navigate.emit(path);
  }

  startFullExam(edition: PublicEdition) {
    this.fullExam.emit({ trackId: edition.track.id, editionId: edition.editionId });
  }

  keyLabel = keyLabel;

  modality(value: string): string {
    return modalityLabel(value);
  }

  duration(minutes: number | null): string | null {
    return formatMinutesLabel(minutes);
  }

  /** Número da questão com dois dígitos, alinhado na coluna da lista. */
  questionNumber(value: number): string {
    return String(value).padStart(2, "0");
  }
}
