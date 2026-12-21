import { Injectable, signal } from "@angular/core";

const STORAGE = "caderno.leitura.v1";
export const MOTION_EVENT = "caderno:motion";
export const lessMotion = () => document.documentElement.hasAttribute("data-still")
  || matchMedia("(prefers-reduced-motion: reduce)").matches;

type Reading = {
  size: 100 | 112 | 125; contrast: boolean; still: boolean; shortcuts: boolean;
  /** Recompõe a questão impressa quando a letra ficaria pequena demais na tela. */
  fit: boolean;
};
const initial: Reading = { size: 100, contrast: false, still: false, shortcuts: true, fit: true };

function read(): Reading {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE) || "null");
    return {
      size: value?.size === 112 || value?.size === 125 ? value.size : 100,
      contrast: value?.contrast === true,
      still: value?.still === true,
      shortcuts: value?.shortcuts !== false,
      fit: value?.fit !== false,
    };
  } catch {
    return initial;
  }
}

/** Ajustes do dispositivo. Não dependem da conta e não contêm dados de estudo. */
@Injectable({ providedIn: "root" })
export class ReadingPreferences {
  readonly prefs = signal(read());

  constructor() {
    this.apply(this.prefs());
  }

  set(changes: Partial<Reading>) {
    const value = { ...this.prefs(), ...changes };
    this.prefs.set(value);
    this.apply(value);
    try { localStorage.setItem(STORAGE, JSON.stringify(value)); } catch { /* Só nesta aba. */ }
  }

  reset() { this.set(initial); }

  private apply(value: Reading) {
    const root = document.documentElement;
    root.dataset["typeSize"] = String(value.size);
    root.toggleAttribute("data-contrast", value.contrast);
    root.toggleAttribute("data-still", value.still);
    window.dispatchEvent(new Event(MOTION_EVENT));
  }
}
