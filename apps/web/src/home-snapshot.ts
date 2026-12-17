import type { ReviewItem } from "./review.component";

/*
 * Dados do painel inicial e o último painel carregado nesta aba. Ficam fora de
 * home.component.ts para o app esquecer o painel (entrar, sair, trocar de
 * prova) sem trazer o início para o pacote inicial: o início carrega com @defer.
 */

export type CatalogRow = {
  id: string;
  title: string;
  subject?: string | null;
  topic: string;
  origin: string;
  authorCredit?: string | null;
  answered: boolean;
  demonstration: boolean;
};
export type HomeCatalog = {
  summary: { total: number; answered: number; official: number; author: number; demonstration: number };
  suggestions: CatalogRow[];
};
export type Notebook = {
  summary: { answered: number; correct: number; incorrect: number };
  items: ReviewItem[];
  total: number;
};
/** Primeira resposta de cada questão da área (GET /api/me/progress). */
export type AreaProgress = { area: string; published: number; firstAttempts: number; firstCorrect: number };
export type Progress = {
  areas: AreaProgress[];
  errors: { total: number; ready: number };
  active: { id: string; kind: "PARTIAL" | "EDITION" | "FORMAT"; formatYear?: number | null; size: number; area: string | null; pausedAt: string | null; answered: number } | null;
};
export type HomeSnapshot = { trackId: string | null; catalog: HomeCatalog; notebook: Notebook; progress: Progress };

let lastHome: HomeSnapshot | null = null;

/** Painel guardado da prova aberta, para o início voltar pronto e se atualizar por trás. */
export function recallHomeSnapshot(trackId: string | null): HomeSnapshot | null {
  return lastHome && lastHome.trackId === trackId ? lastHome : null;
}
export function rememberHomeSnapshot(snapshot: HomeSnapshot) {
  lastHome = snapshot;
}
/** Ao entrar, sair, trocar de conta ou de prova, o painel guardado não vale mais. */
export function forgetHomeSnapshot() {
  lastHome = null;
}
