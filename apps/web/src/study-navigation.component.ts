import { TrackService } from "./track.service";
import { ResumeService } from "./resume.service";
import { inject, Component, ElementRef, HostListener, ViewChild, computed, input, output, signal } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { Destination, SECTION_PATHS, studyGroups } from "./study-navigation";
import { trackCapabilities, type ExamTrack } from "./exam-tracks";

/**
 * Menu de estudo: coluna fixa no computador e gaveta no celular. No topo, a
 * ficha da prova aberta; abaixo, só os destinos que essa prova oferece.
 */
@Component({
  selector: "app-study-navigation",
  host: { "[class.folded]": "folded()" },
  imports: [NgTemplateOutlet],
  templateUrl: "./study-navigation.component.html",
  styleUrl: "./study-navigation.component.css",
})
export class StudyNavigationComponent {
  readonly selection = inject(TrackService);
  readonly active = input<Destination | null>("inicio");
  readonly track = input<ExamTrack | null>(null);
  readonly disabled = input(false);
  readonly curator = input(false);
  readonly admin = input(false);
  /** Prova com cronômetro correndo: o índice vira gaveta também no computador. */
  readonly compact = input(false);
  readonly reading = output<void>();
  readonly navigate = output<Destination>();
  /** Pede ao app para abrir a estante de provas. */
  readonly changeTrack = output<void>();
  readonly resume = output<string>();
  private readonly history = inject(ResumeService);
  readonly marker = computed(() => {
    const track = this.track();
    // O início já apresenta a tarefa principal no corpo da página.
    return track && this.active() !== "inicio" ? this.history.edition(track) : null;
  });
  readonly collapsed = signal(false);
  readonly mobile = signal(innerWidth <= 860);
  readonly drawerMode = computed(() => this.mobile() || this.compact());
  readonly folded = computed(() => this.collapsed() && !this.drawerMode());
  readonly groups = computed(() => {
    const capabilities = trackCapabilities(this.track());
    // O link direto do ENADE não troca a prova em estudo.
    if (this.active() === "gabarito") capabilities.answerKey2026 = true;
    return studyGroups(capabilities);
  });
  readonly paths = SECTION_PATHS;
  readonly icons: Partial<Record<Destination, string>> = {
    biblioteca: "M3 4h4v16H3zM10 4v16M14 5l4-1 4 15-4 1z",
    flashcards: "M6 7V3h15v13h-3M3 9h13v12H3zM7 15h5",
    questoes: "M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1",
    treino: "M4 12a8 8 0 1 0 1-4M9 12a3 3 0 1 0 3-3M3 3l9 9M3 3v4h4V3Z",
    provas: "M5 2h10l4 4v16H5zM14 2v5h5M9 11h6M9 15h4",
    discursivas: "M3 20l1-5L17 2l4 4L8 19zM14 5l4 4M13 20h8",
    gabarito: "M4 5h9M4 11h6M4 17h5M12 15l3 3 6-8",
    caderno: "M6 6V2L2 6l4 4V6h8a7 7 0 1 1 0 14H6M10 11l5 5m0-5-5 5",
    conquistas: "M4 20v-6m7 6V9m7 11V4",
  };
  @ViewChild("drawer") private drawer?: ElementRef<HTMLDialogElement>;

  @HostListener("window:resize") onResize() {
    const mobile = innerWidth <= 860;
    if (mobile !== this.mobile()) {
      this.close();
      this.mobile.set(mobile);
    }
  }
  open() { this.drawer?.nativeElement.showModal(); }
  close() { this.drawer?.nativeElement.close(); }
  select(event: MouseEvent, destination: Destination) {
    if (this.disabled()) { event.preventDefault(); return; }
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    this.close();
    this.navigate.emit(destination);
  }
  requestTrackChange() {
    if (this.disabled()) return;
    this.close();
    this.changeTrack.emit();
  }
}
