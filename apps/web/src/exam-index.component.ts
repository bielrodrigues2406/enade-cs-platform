import { Component, computed, input, output } from "@angular/core";
import { shelfFamilies, yearsLabel, type ExamTrack } from "./exam-tracks";
import { plural } from "./landing-collection";
import { isPlainClick } from "./public-pages";

/**
 * "Todas as provas": o sumário do acervo, um exame por linha, com o nome à
 * esquerda e os cursos à direita. Curso com questões vira link para a página
 * dele; o que ainda não tem diz "em preparação". Só trilhas reais de
 * GET /api/tracks (as áreas simuladas do laboratório não entram).
 */
@Component({
  selector: "app-exam-index",
  templateUrl: "./exam-index.component.html",
  styleUrl: "./exam-index.component.css",
})
export class ExamIndexComponent {
  readonly tracks = input.required<readonly ExamTrack[]>();
  readonly navigate = output<string>();

  readonly hasPublished = computed(() => this.tracks().some(t => t.available && t.counts.official > 0));
  readonly search = output<void>();
  readonly families = computed(() => shelfFamilies(this.tracks()));

  meta(track: ExamTrack): string {
    if (!track.available) return "em preparação";
    const years = yearsLabel(track);
    return [plural(track.counts.editions, "prova", "provas"), years].filter(Boolean).join(", ");
  }

  follow(event: MouseEvent, path: string) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    this.navigate.emit(path);
  }
}
