import { Injectable, signal } from "@angular/core";

/** Marcações locais de versões oficiais. Nunca guardar enunciado, resposta ou resultado. */
@Injectable({ providedIn: "root" })
export class SavedQuestions {
  private key = "";
  private readonly versions = signal<ReadonlySet<string>>(new Set());
  readonly ids = this.versions.asReadonly();
  readonly error = signal("");

  scope(owner: string) {
    this.key = "caderno:saved:v1:" + owner;
    this.error.set("");
    this.reload();
  }

  reload() {
    try {
      const ids: unknown = JSON.parse(localStorage.getItem(this.key) ?? "[]");
      this.versions.set(new Set(Array.isArray(ids) ? ids.filter(id => typeof id === "string" && !!id) : []));
    } catch {
      this.versions.set(new Set());
      this.error.set("Não foi possível ler as questões salvas neste navegador.");
    }
  }

  has(versionId: string) { return this.ids().has(versionId); }

  toggle(versionId: string) {
    const ids = new Set(this.ids());
    if (ids.has(versionId)) ids.delete(versionId);
    else ids.add(versionId);
    this.persist(ids);
  }

  /** Uma só gravação. A folha pode incluir questões já salvas em outra aba. */
  addAll(versionIds: string[]) {
    if (!versionIds.length) return;
    this.reload();
    if (this.error()) return;
    this.persist(new Set([...this.ids(), ...versionIds]));
  }

  private persist(ids: Set<string>) {
    try {
      localStorage.setItem(this.key, JSON.stringify([...ids]));
      this.versions.set(ids);
      this.error.set("");
    } catch {
      this.error.set("O navegador não guardou a mudança. Confira o espaço e as permissões do site.");
    }
  }
}
