import { Component, computed, input, output, signal } from "@angular/core";
import { shelfFamilies, yearsLabel, type ExamTrack } from "./exam-tracks";
import { plural } from "./landing-collection";
import { isPlainClick } from "./public-pages";

/** Com mais trilhas que isso, o sumário ganha o filtro por exame, curso ou banca. */
const FILTER_MIN_TRACKS = 8;

const fold = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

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

  readonly filter = signal("");
  readonly families = computed(() => shelfFamilies(this.tracks()));
  readonly filterable = computed(() => this.tracks().length > FILTER_MIN_TRACKS);

  /** Famílias e trilhas que casam com o filtro: cada palavra digitada abre uma palavra do exame, do curso ou da banca. */
  readonly shown = computed(() => {
    const typed = fold(this.filter().trim()).split(/\s+/).filter(Boolean);
    if (!typed.length) return this.families();
    return this.families()
      .map((group) => ({ ...group, tracks: group.tracks.filter((track) => matches(track, typed)) }))
      .filter((group) => group.tracks.length);
  });

  /** A nota só responde a uma busca explícita pela OAB, fora da vitrine inicial. */
  readonly showOrderPreview = computed(() => {
    if (this.families().some(({ family }) => family.id === "OAB" || family.slug === "oab")) return false;
    const terms = fold(this.filter()).split(/\s+/).filter(Boolean);
    const words = ["oab", "exame", "de", "ordem", "unificado", "primeira", "fase", "direito"];
    return terms.some(term => ["oab", "ordem", "exame"].includes(term)) && terms.every((term) => words.some((word) => word.startsWith(term)));
  });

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

function matches(track: ExamTrack, typed: readonly string[]): boolean {
  const words = fold([track.name, track.family.name, track.family.fullName, track.family.authorCredit, track.course.name].join(" "))
    .split(/[^a-z0-9]+/).filter(Boolean);
  return typed.every((term) => words.some((word) => word.startsWith(term)));
}
