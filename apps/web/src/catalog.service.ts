import { Injectable, computed, inject, signal } from "@angular/core";
import { api } from "./api-request";
import type { CatalogAnchor } from "./catalog-return";
import type { DisciplinePage } from "./discipline-page.component";
import type { PracticeOrigin } from "./practice-request";
import { TrackService } from "./track.service";

export type Summary = {
  id: string;
  title: string;
  topic: string;
  subject?: string | null;
  origin: string;
  authorCredit?: string | null;
  answered: boolean;
  demonstration: boolean;
  versionNumber: number;
  area?: string | null;
  year?: number | null;
  modality?: string | null;
  questionNumber?: number | null;
};
/** origin: vazio = provas e autorais; "generated" = só as geradas por IA. */
type CatalogFilters = { discipline?: string; tracks?: string; q: string; topic: string; area: string; year: string; origin: string };
export type Catalog = {
  discipline?: string;
  overview?: DisciplinePage;
  disciplineMatch?: { id: string; name: string; count: number };
  items: Summary[];
  total: number;
  answeredTotal: number;
  hasOfficial: boolean;
  sources: { name: string; count: number }[];
  offset: number;
  limit: number;
  facets: {
    areas: { name: string; count: number }[];
    unclassified: number;
    topics: string[];
    years: number[];
  };
};
const PAGE_SIZE = 20;

export type CatalogRequest = {
  filters: CatalogFilters;
  offset: number;
  navigation: "push" | "replace" | "none";
};

function emptyFilters(): CatalogFilters {
  return { q: "", topic: "", area: "", year: "", origin: "" };
}

/** O formulário pode estar em edição. Paginação, treino e retorno usam a última busca aplicada. */
@Injectable({ providedIn: "root" })
export class CatalogService {
  private readonly tracks = inject(TrackService);
  private readonly result = signal<Catalog | null>(null);
  private applied = emptyFilters();
  private lastRequest?: CatalogRequest;
  readonly pageSize = PAGE_SIZE;
  readonly offset = signal(0);
  readonly page = computed(() => Math.floor(this.offset() / PAGE_SIZE) + 1);
  readonly total = computed(() => this.result()?.total ?? 0);
  readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / PAGE_SIZE)));
  readonly answered = computed(() => this.result()?.answeredTotal ?? 0);
  readonly rows = computed(() => this.result()?.items ?? []);
  readonly topics = computed(() => this.result()?.facets.topics ?? []);
  readonly areas = computed(() => this.result()?.facets.areas ?? []);
  readonly years = computed(() => this.result()?.facets.years ?? []);
  readonly unclassified = computed(() => this.result()?.facets.unclassified ?? 0);
  readonly sources = signal<Catalog["sources"]>([]);
  readonly overview = signal<DisciplinePage | null>(null);
  readonly disciplineName = computed(() => this.result()?.discipline ?? "");
  readonly fromDiscipline = signal(false);
  readonly extraFilters = signal(false);
  readonly previewId = signal<string | null>(null);
  anchor?: CatalogAnchor;

  search = "";
  topic = "";
  area = "";
  year = "";
  origin = "";
  scope = "";
  discipline = "";

  advancedFiltersActive() { return [this.origin, this.area, this.topic, this.year].filter(Boolean).length; }
  hasArea(name: string) { return this.areas().some(area => area.name === name); }
  hasYear(year: string) { return this.years().includes(Number(year)); }
  resumeTrack() { return this.applied.tracks ? null : this.tracks.activeTrackId(); }

  clearFilters() {
    this.search = "";
    this.discipline = "";
    this.topic = "";
    this.area = "";
    this.year = "";
    this.origin = "";
  }

  resetForTrack(filters: { origin?: string; area?: string } = { origin: this.applied.origin }) {
    this.applied = { ...emptyFilters(), ...filters };
    this.restoreFilterFields();
    this.offset.set(0);
  }

  readonly resultAnnouncement = signal("");
  private announceTimer?: ReturnType<typeof setTimeout>;

  private clearAnnouncement() {
    clearTimeout(this.announceTimer);
    this.resultAnnouncement.set("");
  }

  // O leitor de tela pode perder o aviso se ele chegar junto com as novas linhas.
  // Só a última resposta é anunciada, sem atrasar os resultados nem mover o foco.
  private announceResults() {
    const total = this.total();
    const match = this.matchingDiscipline();
    const count = total === 1 ? "1 questão" : total + " questões";
    const sources = this.sources().map(s => s.name + ", " + s.count);
    const summary = total ? [count, ...(sources.length > 1 ? sources : [])].join(". ")
      : match ? "Disciplina encontrada. " + match.name : "Nenhuma questão nesta seleção";
    this.announceTimer = setTimeout(() => this.resultAnnouncement.set(summary + "."), 150);
  }

  clearResults() {
    this.clearAnnouncement();
    this.result.set(null);
    this.overview.set(null);
    this.fromDiscipline.set(false);
    this.sources.set([]);
    this.previewId.set(null);
    this.anchor = undefined;
    this.lastRequest = undefined;
    this.restoreFilterFields();
  }

  searchRequest(): CatalogRequest {
    return { filters: this.filterValues(), offset: 0, navigation: "push" };
  }

  currentPage(): CatalogRequest {
    return { filters: this.applied, offset: this.offset(), navigation: "replace" };
  }

  changePage(direction: number): CatalogRequest {
    const offset = Math.max(0, this.offset() + direction * PAGE_SIZE);
    return { filters: this.applied, offset, navigation: "push" };
  }

  retry() { return this.lastRequest ?? this.currentPage(); }

  begin(request: CatalogRequest) {
    this.clearAnnouncement();
    this.previewId.set(null);
    this.lastRequest = request;
    if (request.filters.discipline !== this.applied.discipline) this.overview.set(null);
  }

  fetch({ filters, offset }: CatalogRequest) {
    return api<Catalog>(this.catalogUrl(filters, offset));
  }

  apply(data: Catalog, { filters }: CatalogRequest) {
    this.result.set(data);
    this.overview.set(data.total ? data.overview ?? null : null);
    this.sources.set(filters.tracks && !filters.origin ? data.sources ?? [] : []);
    this.offset.set(data.offset);
    this.applied = filters;
    this.announceResults();
  }

  practiceSearch() {
    const applied = this.applied;
    if (!this.result()?.hasOfficial || applied.origin ||
        this.search !== applied.q || this.topic !== applied.topic || this.area !== applied.area || this.year !== applied.year || this.origin) return null;
    return this.catalogUrl(applied, null);
  }

  private catalogUrl(filters: CatalogFilters, offset: number | null) {
    const { tracks, ...fields } = filters;
    const params = new URLSearchParams(fields);
    if (offset !== null) {
      params.set("limit", String(PAGE_SIZE));
      params.set("offset", String(offset));
    }
    const current = this.tracks.activeTrackId();
    if (!tracks && current) {
      params.set("track", current);
      const program = this.tracks.program();
      if (program) params.set("program", program.id);
    }
    if (tracks && tracks !== "all") params.set("tracks", tracks);
    return (offset === null ? "catalog/practice?" : "catalog?") + params;
  }
  matchingDiscipline() {
    if (this.search !== this.applied.q || this.advancedFiltersActive()) return;
    return this.result()?.disciplineMatch;
  }
  matchingArea() {
    const term = this.search.trim();
    if (!term || this.area || term !== this.applied.q.trim()) return null;
    return this.areas().find(area => area.name.localeCompare(term, "pt-BR", { sensitivity: "base" }) === 0)?.name;
  }

  private filterValues(): CatalogFilters {
    return { tracks: this.scope, ...(this.discipline ? { discipline: this.discipline } : {}),
      q: this.search, topic: this.topic, area: this.area, year: this.year, origin: this.origin };
  }
  restoreFilterFields(keepPanel = false) {
    this.search = this.applied.q;
    this.topic = this.applied.topic;
    this.area = this.applied.area;
    this.year = this.applied.year;
    this.discipline = this.applied.discipline ?? "";
    this.scope = this.applied.tracks ?? "";
    this.origin = this.applied.origin;
    if (!keepPanel) this.extraFilters.set(this.advancedFiltersActive() > 0 && !this.discipline);
  }
  readAddress() {
    const params = new URLSearchParams(location.search);
    const value = (key: string, max: number) => {
      const entry = params.get(key) ?? "";
      return params.getAll(key).length === 1 && entry.length <= max ? entry : "";
    };
    const year = value("year", 4);
    const discipline = value("discipline", 64);
    if (discipline !== this.applied.discipline) this.overview.set(null);
    this.applied = location.pathname === "/questoes"
      ? { tracks: value("tracks", 1524) || (discipline ? "all" : ""), ...(discipline ? { discipline } : {}),
          q: value("q", 120), topic: value("topic", 80), area: value("area", 80), year: /^(20[0-9]{2}|2100)$/.test(year) ? year : "",
          origin: value("origin", 12) === "generated" ? "generated" : "" }
      : emptyFilters();
    this.restoreFilterFields();
    if (typeof history.state?.filtersOpen === "boolean") this.extraFilters.set(history.state.filtersOpen);
    const page = value("page", 6);
    const number = /^[1-9][0-9]{0,5}$/.test(page) ? Number(page) : 1;
    this.offset.set(number <= 50001 ? (number - 1) * PAGE_SIZE : 0);
  }
  writeAddress(mode: CatalogRequest["navigation"]) {
    if (mode === "none") return;
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(this.applied)) if (value) params.set(key, value);
    if (this.page() > 1) params.set("page", String(this.page()));
    const address = "/questoes" + (params.size ? "?" + params.toString() : "");
    if (location.pathname + location.search !== address) {
      if (mode === "push") history.pushState(null, "", address);
      else history.replaceState(null, "", address);
    }
    return address;
  }

  rememberFilters() { history.replaceState({ filtersOpen: this.extraFilters() }, ""); }
  /** De onde saiu o treino aberto: a volta, pelo histórico, leva ao mesmo lugar. */
  markPracticeOrigin(origin: PracticeOrigin) { history.replaceState({ practiceOrigin: origin }, ""); }
  practiceOrigin(): PracticeOrigin | null {
    const origin = history.state?.practiceOrigin;
    return origin === "bank" || origin === "list" ? origin : null;
  }

  writePracticeAddress(address: string, mode: "push" | "replace", hasAttempt: boolean) {
    if (location.pathname + location.search === address) return;
    if (mode === "push") history.pushState(null, "", address);
    else history.replaceState(hasAttempt ? history.state : null, "", address);
  }
}
