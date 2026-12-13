import { Injectable, signal } from "@angular/core";

const INKS = ["Azul", "Verde", "Violeta", "Vinho"];
const PREFIX = "caderno:ink:";

/** Preferência visual do aparelho. Só nomes da paleta podem chegar ao tema. */
@Injectable({ providedIn: "root" })
export class FamilyInk {
  readonly options = INKS;
  private readonly choices = signal(new Map<string, string>());
  readonly temporary = signal(false);

  get(id?: string): string {
    if (!id) return "";
    const chosen = this.choices().get(id);
    if (chosen !== undefined) return chosen;
    try {
      const stored = localStorage.getItem(PREFIX + id);
      return stored && INKS.includes(stored) ? stored : "";
    } catch { return ""; }
  }

  set(id: string, value: string) {
    if (value && !INKS.includes(value)) return;
    this.choices.update(previous => new Map(previous).set(id, value));
    try {
      if (value) localStorage.setItem(PREFIX + id, value);
      else localStorage.removeItem(PREFIX + id);
      this.temporary.set(false);
    } catch { this.temporary.set(true); }
  }
}
