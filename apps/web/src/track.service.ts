import { Injectable, computed, signal } from "@angular/core";
import { findTrackByPath, programLabel, trackSpineSlug, type ExamTrack } from "./exam-tracks";

const STORAGE_KEY = "cadernocc.track.v1";
const PROGRAM_KEY = "caderno:program:";

function readStoredTrack(): string | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value && /^[a-z0-9-]+$/.test(value) ? value : null;
  } catch {
    return null;
  }
}

function writeStoredTrack(trackId: string | null) {
  try {
    if (trackId) localStorage.setItem(STORAGE_KEY, trackId);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Armazenamento bloqueado no navegador: o estado continua em memória.
  }
}

/**
 * Estado da trilha de exame selecionada (PR 2b, ADR-018).
 * Carrega dinamicamente de GET /api/tracks; se a rota ainda não existir na API,
 * mantém activeTrackId como null para preservar o comportamento padrão sem erros.
 */
@Injectable({ providedIn: "root" })
export class TrackService {
  readonly tracks = signal<ExamTrack[]>([]);
  readonly loaded = signal(false);
  readonly availableTracks = computed(() => this.tracks().filter((track) => track.available));
  readonly activeTrackId = signal<string | null>(null);
  readonly activeTrack = computed(() => {
    const id = this.activeTrackId();
    if (!id) return null;
    return this.tracks().find((track) => track.id === id) ?? null;
  });
  readonly examSlug = computed(() => trackSpineSlug(this.activeTrack()));

  private readonly programId = signal<string | null>(null);
  private programKey = "";
  readonly program = computed(() => this.activeTrack()?.programs?.find(p => p.id === this.programId()) ?? null);
  readonly programName = computed(() => {
    const p = this.program();
    return p ? programLabel(p) : "";
  });

  /** Cada identidade guarda o seu curso. A conta ainda sem curso recebe o que a pessoa escolheu como visitante. */
  scope(owner: string) {
    const visitorChoice = this.programKey === PROGRAM_KEY + "guest" ? this.programId() : null;
    this.programKey = PROGRAM_KEY + owner;
    try {
      const stored = localStorage.getItem(this.programKey);
      if (stored === null && visitorChoice) localStorage.setItem(this.programKey, visitorChoice);
      this.programId.set(stored ?? visitorChoice);
    } catch { this.programId.set(visitorChoice); }
  }

  selectProgram(id: string | null) {
    if (id && !this.activeTrack()?.programs?.some(p => p.id === id)) return;
    this.programId.set(id);
    try {
      // "Todos os cursos" também é uma escolha: vazio impede que a do visitante volte.
      localStorage.setItem(this.programKey, id ?? "");
    } catch { /* A escolha continua valendo nesta aba. */ }
  }

  private loadPromise: Promise<ExamTrack[]> | null = null;

  /** Carrega trilhas da API uma vez (ou recarrega se force=true). */
  async load(force = false): Promise<ExamTrack[]> {
    if (this.loadPromise && !force) return this.loadPromise;
    this.loadPromise = this.fetchTracks();
    return this.loadPromise;
  }

  private async fetchTracks(): Promise<ExamTrack[]> {
    try {
      const response = await fetch("/api/tracks", { headers: { Accept: "application/json" } });
      if (!response.ok) {
        await response.text().catch(() => "");
        this.tracks.set([]);
        this.activeTrackId.set(null);
        this.loaded.set(true);
        return [];
      }
      const data = (await response.json()) as { tracks?: ExamTrack[] };
      const list = Array.isArray(data?.tracks) ? data.tracks : [];
      this.tracks.set(list);
      this.reconcileSelection(list);
      this.loaded.set(true);
      return list;
    } catch {
      this.tracks.set([]);
      this.activeTrackId.set(null);
      this.loaded.set(true);
      return [];
    }
  }

  private reconcileSelection(list: ExamTrack[]) {
    const available = list.filter((track) => track.available);
    if (!available.length) {
      this.activeTrackId.set(null);
      return;
    }
    const current = this.activeTrackId();
    if (current && available.some((track) => track.id === current)) return;
    const stored = readStoredTrack();
    if (stored && available.some((track) => track.id === stored)) {
      this.activeTrackId.set(stored);
      return;
    }
    this.activeTrackId.set(available[0].id);
  }

  /** Seleciona uma trilha disponível e grava a preferência local. */
  select(trackId: string | null): boolean {
    if (!trackId) {
      this.activeTrackId.set(null);
      writeStoredTrack(null);
      return true;
    }
    const found = this.availableTracks().find((track) => track.id === trackId);
    if (!found) return false;
    const changed = this.activeTrackId() !== found.id;
    this.activeTrackId.set(found.id);
    writeStoredTrack(found.id);
    return changed;
  }

  /** Encontra a trilha correspondente ao caminho atual (ex.: /enade/computacao, /poscomp). */
  matchPath(pathname: string): ExamTrack | null {
    return findTrackByPath(this.tracks(), pathname);
  }
}
