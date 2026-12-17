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
    this.reload();
  }

  reload() {
    this.error.set("");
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

  /** Desfazer só nesta identidade e sem substituir alterações feitas em outra aba. */
  remove(versionId: string): (() => boolean) | null {
    const owner = this.key;
    this.reload();
    if (this.error() || !this.has(versionId)) return null;
    const list = [...this.ids()];
    const index = list.indexOf(versionId);
    const next = list[index + 1];
    this.toggle(versionId);
    if (this.error()) return null;
    return () => {
      if (owner !== this.key) return false;
      this.reload();
      if (this.error()) return false;
      if (this.has(versionId)) return true;
      const current = [...this.ids()];
      const at = current.indexOf(next);
      current.splice(at < 0 ? index : at, 0, versionId);
      this.persist(new Set(current));
      return !this.error();
    };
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
