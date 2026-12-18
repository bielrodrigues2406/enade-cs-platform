import { Injectable, signal } from "@angular/core";

import { parsePublicAddress } from "./public-pages";
import type { ExamTrack } from "./exam-tracks";

// Continuar de onde parou (PR G): a última questão aberta fora de treino e a
// última lição lida. Fica só neste navegador, separado por conta ou visitante;
// treinos e provas em andamento já vêm do servidor ("Em andamento" no início).

export type ResumePlace =
  | { kind: "question"; id: string; title: string; at: number; completed?: boolean; path?: string; trackId?: string | null; eventIds?: string[]; coverUrl?: string | null }
  | { kind: "lesson"; slug: string; concept: string; title: string; area: string; at: number };
type NewPlace = Omit<Extract<ResumePlace, { kind: "lesson" }>, "at">
  | (Omit<Extract<ResumePlace, { kind: "question" }>, "at"> &
      ({ path: string; trackId: string } | { path?: never }));

const PREFIX = "enade:resume:";

@Injectable({ providedIn: "root" })
export class ResumeService {
  readonly last = signal<ResumePlace | null>(null);
  private key: string | null = null;
  private readonly editions = signal(new Map<string, ResumePlace>());

  /** Troca o dono (conta ou visitante) e lê o que ele deixou neste navegador. */
  scope(owner: string | null) {
    this.key = owner ? PREFIX + owner : null;
    this.editions.set(new Map());
    this.last.set(this.read(this.key));
  }

  /** Uma tentativa ativa por pessoa. A posição muda na URL, o marcador usa a versão. */
  rememberPractice(attemptId: string, versionId: string) {
    if (!this.key) return;
    try {
      localStorage.setItem(this.key + ":practice", JSON.stringify({ attemptId, versionId }));
    } catch { /* A URL e as respostas do servidor continuam disponíveis. */ }
  }

  practiceVersion(attemptId: string): string | null {
    if (!this.key) return null;
    try {
      const saved = JSON.parse(localStorage.getItem(this.key + ":practice") ?? "null");
      return saved?.attemptId === attemptId && typeof saved.versionId === "string" ? saved.versionId : null;
    } catch { return null; }
  }

  record(place: NewPlace) {
    const value = { ...place, at: Date.now() } as ResumePlace;
    this.last.set(value);
    if (value.kind === "question" && value.path && value.trackId) {
      const trackId = value.trackId;
      this.editions.update(previous => new Map(previous).set(trackId, value));
      try {
        if (this.key) localStorage.setItem(this.editionKey(trackId), JSON.stringify(value));
      } catch { /* Só nesta aba. */ }
    }
    if (!this.key) return;
    try { localStorage.setItem(this.key, JSON.stringify(value)); } catch { /* navegação privada: fica só na memória */ }
  }

  private editionKey(trackId: string) { return `${this.key}:edition:${trackId}`; }

  /** Um marcador por trilha. Só ofereça endereços públicos da prova ainda disponível. */
  edition(track: ExamTrack) {
    const stored = this.key ? this.read(this.editionKey(track.id)) : null;
    const place = this.editions().get(track.id) ?? stored ?? this.last();
    if (!place || place.kind !== "question" || typeof place.path !== "string") return null;
    const address = parsePublicAddress([track], place.path);
    if (address?.kind !== "question") return null;
    // Nunca carregar um endereço arbitrário vindo do armazenamento do navegador.
    const coverUrl = typeof place.coverUrl === "string" && /^\/api\/exam-covers\/[a-f0-9]{64}\.webp$/.test(place.coverUrl)
      ? place.coverUrl : null;
    return { id: place.id, coverUrl, eventIds: place.eventIds, path: address.path, number: address.number, year: address.segment.slice(0, 4) };
  }

  private read(key: string | null): ResumePlace | null {
    if (!key) return null;
    try {
      const value = JSON.parse(localStorage.getItem(key) ?? "null");
      return value && (value.kind === "question" || value.kind === "lesson") && typeof value.title === "string" ? value : null;
    } catch {
      return null;
    }
  }
}
