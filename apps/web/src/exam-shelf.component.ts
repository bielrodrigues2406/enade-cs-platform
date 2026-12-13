import { FamilyLandscapeComponent } from "./family-landscape.component";
import { ResumeService } from "./resume.service";
import { inject, Component, ElementRef, ViewChild, computed, input, output, signal } from "@angular/core";
import { editionsCountLabel, matchesShelfQuery, officialCountLabel, shelfFamilies, yearsLabel, type ExamTrack } from "./exam-tracks";

/** A partir daqui a estante ganha busca: com poucas provas, a lista basta. */
const SEARCH_FROM = 9;

/**
 * Estante de provas (docs/DESIGN-CADERNO.md §4): o caderno aberto aparece no
 * topo como texto e, ao tocar, a estante lista as provas por família, com as
 * contagens reais e os dois destinos de cada uma (estudar aqui ou abrir a
 * página pública). O menu lateral abre a mesma estante por open().
 */
@Component({
  imports: [FamilyLandscapeComponent],
  selector: "app-exam-shelf",
  templateUrl: "./exam-shelf.component.html",
  styleUrl: "./exam-shelf.component.css",
})
export class ExamShelfComponent {
  readonly tracks = input<readonly ExamTrack[]>([]);
  readonly active = input<ExamTrack | null>(null);
  readonly disabled = input(false);
  readonly selectTrack = output<ExamTrack>();
  readonly openCourse = output<ExamTrack>();

  readonly resume = output<string>();
  private readonly history = inject(ResumeService);
  readonly query = signal("");
  readonly searchable = computed(() => this.tracks().filter((track) => track.available).length >= SEARCH_FROM);
  readonly families = computed(() => {
    const query = this.query();
    return shelfFamilies(this.tracks())
      .map((group) => ({
        ...group,
        tracks: group.tracks.filter(track => matchesShelfQuery(track, query))
          .map(track => ({ ...track, marker: track.available ? this.history.edition(track) : null })),
      }))
      .filter((group) => group.tracks.length);
  });
  readonly current = computed(() => this.active() ?? this.tracks().find((track) => track.available) ?? null);

  @ViewChild("panel") private panel?: ElementRef<HTMLDialogElement>;

  open() {
    if (this.disabled() || !this.panel) return;
    this.query.set("");
    this.panel.nativeElement.showModal();
  }
  close() { this.panel?.nativeElement.close(); }

  /** Toque fora da folha (no fundo escurecido) fecha a estante. */
  closeOnBackdrop(event: MouseEvent) {
    if (event.target === this.panel?.nativeElement) this.close();
  }
  search(event: Event) { this.query.set((event.target as HTMLInputElement).value); }

  choose(track: ExamTrack) {
    if (this.disabled() || !track.available) return;
    this.close();
    this.selectTrack.emit(track);
  }
  visitPage(event: MouseEvent, track: ExamTrack) {
    if (this.disabled()) {
      event.preventDefault();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    this.close();
    this.openCourse.emit(track);
  }

  readonly officialLabel = officialCountLabel;
  readonly editionsLabel = editionsCountLabel;
  readonly years = yearsLabel;
}
