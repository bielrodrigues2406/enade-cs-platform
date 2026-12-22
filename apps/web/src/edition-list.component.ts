import { Component, computed, input, output } from "@angular/core";
import { editionCourse, groupEditions, missingLabel } from "./edition-groups";
import { formatMinutesLabel, type Program } from "./exam-tracks";
import type { Edition } from "./exam.types";

/** Provas completas para fazer, com uma linha por prova dentro de cada curso. */
@Component({
  selector: "app-edition-list",
  templateUrl: "./edition-list.component.html",
  styleUrl: "./edition-list.component.css",
})
export class EditionListComponent {
  readonly editions = input.required<readonly Edition[]>();
  readonly programs = input<readonly Program[]>([]);
  /** Id do aviso que explica por que não dá para começar agora; nulo quando dá. */
  readonly blockedNote = input<string | null>(null);
  readonly saving = input(false);
  readonly choose = output<Edition>();
  readonly openResult = output<string>();

  readonly groups = computed(() => groupEditions(this.editions(), this.programs()));
  readonly duration = formatMinutesLabel;
  readonly missingLabel = missingLabel;

  fullName(edition: Edition) {
    return `${edition.examFamily} ${edition.year} · ${editionCourse(edition)}`;
  }

  shortDate(iso: string) {
    return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" }).format(new Date(iso)).replace(" de ", " ").replace(".", "");
  }
}
