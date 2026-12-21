import { FamilyInk } from "./family-ink.service";
import { requestJson } from "./api-request";
import type { Collection } from "./landing-collection";
import { FamilyLandscapeComponent } from "./family-landscape.component";
import { ResumeService } from "./resume.service";
import { EditionBrowserComponent } from "./edition-browser.component";
import { afterNextRender, Injector, inject, Component, ElementRef, ViewChild, computed, input, output, signal } from "@angular/core";
import { editionsCountLabel, matchesShelfQuery, officialCountLabel, shelfFamilies, yearsLabel, type ExamTrack } from "./exam-tracks";

/** A partir daqui a estante ganha busca: com poucas provas, a lista basta. */
const SEARCH_FROM = 9;
const COURSES_PER_PAGE = 6;

@Component({
  imports: [FamilyLandscapeComponent, EditionBrowserComponent],
  selector: "app-shelf-panel",
  templateUrl: "./shelf-panel.component.html",
  styleUrl: "./shelf-panel.component.css",
})
export class ShelfPanelComponent {
  readonly tracks = input<readonly ExamTrack[]>([]);
  readonly current = input.required<ExamTrack | null>();
  readonly dismiss = output<void>();
  readonly disabled = input(false);
  readonly selectTrack = output<ExamTrack>();
  readonly openCourse = output<ExamTrack>();

  readonly resume = output<string>();
  private readonly history = inject(ResumeService);
  readonly query = signal("");
  readonly ink = inject(FamilyInk);
  readonly searchable = computed(() => this.tracks().length >= SEARCH_FROM);
  private readonly limits = signal(new Map<string, number>());
  private readonly groups = computed(() => shelfFamilies(this.tracks()));
  readonly families = computed(() => {
    const query = this.query();
    const active = this.current()?.id;
    return this.groups().map(({ family, tracks }) => {
      const matches = tracks.filter(track => matchesShelfQuery(track, query));
      // O curso aberto continua acessível mesmo quando há centenas na família.
      const index = matches.findIndex(track => track.id === active);
      if (index > 0) matches.unshift(...matches.splice(index, 1));
      const limit = this.limits().get(family.id) ?? COURSES_PER_PAGE;
      return {
        family,
        total: matches.length,
        // Só ler marcadores e montar cartões para a parte visível do catálogo.
        tracks: matches.slice(0, limit).map(track => ({
          ...track, marker: track.available ? this.history.edition(track) : null,
        })),
      };
    }).filter(group => group.total);
  });
  @ViewChild("panel") private panel?: ElementRef<HTMLDialogElement>;

  readonly browsing = signal<ExamTrack | null>(null);
  private readonly injector = inject(Injector);
  private trigger?: HTMLButtonElement;

  readonly collection = signal<Collection | null>(null);
  readonly loading = signal<string | null>(null);
  readonly failed = signal<string | null>(null);
  private request?: AbortController;

  // A estante fica no lugar até a chegada dos dados. Reutilize o catálogo
  // entre provas somente enquanto este diálogo estiver aberto.
  async browse(track: ExamTrack, trigger: HTMLButtonElement) {
    if (this.loading() === track.id || this.disabled()) return;
    this.request?.abort();
    this.failed.set(null);
    this.loading.set(null);
    const cached = this.collection()?.tracks.find(entry => entry.id === track.id);
    if (!cached?.editions.some(book => book.questions.length)) {
      this.request = new AbortController();
      const { signal } = this.request;
      this.loading.set(track.id);
      try {
        const data = await requestJson<Collection>("/api/collection?track=" + encodeURIComponent(track.id), { signal });
        if (signal.aborted) return;
        const previous = this.collection()?.tracks.filter(entry => entry.id !== track.id) ?? [];
        this.collection.set({ tracks: [...previous, ...data.tracks] });
      } catch {
        if (!signal.aborted) this.failed.set(track.id);
        return;
      } finally {
        if (!signal.aborted) this.loading.set(null);
      }
    }
    this.trigger = trigger;
    this.browsing.set(track);
    afterNextRender(() => this.panel?.nativeElement.querySelector<HTMLElement>("h2")?.focus(),
      { injector: this.injector });
  }

  back(event?: Event) {
    if (!this.browsing()) return;
    event?.preventDefault();
    this.browsing.set(null);
    afterNextRender(() => this.trigger?.focus(), { injector: this.injector });
  }

  ngAfterViewInit() { this.panel?.nativeElement.showModal(); }
  ngOnDestroy() { this.request?.abort(); }
  close() { this.panel?.nativeElement.close(); }

  /** Toque fora da folha (no fundo escurecido) fecha a estante. */
  closeOnBackdrop(event: MouseEvent) {
    if (event.target === this.panel?.nativeElement) this.close();
  }
  search(event: Event) {
    this.query.set((event.target as HTMLInputElement).value);
    this.limits.set(new Map());
    this.panel?.nativeElement.querySelector(".shelf-body")?.scrollTo(0, 0);
  }

  moreCourses(familyId: string, count: number, section: HTMLElement) {
    this.limits.update(previous => new Map(previous).set(familyId, count + COURSES_PER_PAGE));
    afterNextRender(() => {
      const first = section.querySelectorAll<HTMLElement>(".volume, .soon")[count];
      (first?.querySelector("button") ?? first)?.focus();
    }, { injector: this.injector });
  }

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
    if (track.programs?.length) this.selectTrack.emit(track);
    else this.openCourse.emit(track);
  }

  readonly officialLabel = officialCountLabel;
  readonly editionsLabel = editionsCountLabel;
  readonly years = yearsLabel;
}
