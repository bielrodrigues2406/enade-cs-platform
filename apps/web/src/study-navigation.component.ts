import { Component, ElementRef, HostListener, ViewChild, computed, input, output, signal } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { Destination, SECTION_PATHS, studyGroups } from "./study-navigation";
import { editionsCountLabel, officialCountLabel, trackCapabilities, type ExamTrack } from "./exam-tracks";

/**
 * Menu de estudo: coluna fixa no computador e gaveta no celular. No topo, a
 * ficha da prova aberta; abaixo, só os destinos que essa prova oferece.
 */
@Component({
  selector: "app-study-navigation",
  imports: [NgTemplateOutlet],
  templateUrl: "./study-navigation.component.html",
  styleUrl: "./study-navigation.component.css",
})
export class StudyNavigationComponent {
  readonly active = input<Destination>("inicio");
  readonly track = input<ExamTrack | null>(null);
  readonly disabled = input(false);
  readonly curator = input(false);
  readonly admin = input(false);
  /** Prova com cronômetro correndo: o índice vira gaveta também no computador. */
  readonly compact = input(false);
  readonly navigate = output<Destination>();
  /** Pede ao app para abrir a estante de provas. */
  readonly changeTrack = output<void>();
  readonly mobile = signal(innerWidth <= 860);
  readonly drawerMode = computed(() => this.mobile() || this.compact());
  readonly groups = computed(() => studyGroups(trackCapabilities(this.track())));
  readonly paths = SECTION_PATHS;
  readonly officialLabel = officialCountLabel;
  readonly editionsLabel = editionsCountLabel;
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
