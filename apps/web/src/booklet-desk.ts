import { Injectable } from "@angular/core";
import { requestJson } from "./api-request";
import type { Booklet } from "./booklet";

/** Um caderno que pode ser aberto: a prova, o endereço dele na API e o título. */
export type BookletCover = { editionPath: string; source: string; title: string };

/** A mesa: o caderno fica nela enquanto a pessoa resolve uma questão, e a volta cai na mesma página. */
@Injectable({ providedIn: "root" })
export class BookletDesk {
  private opened: BookletCover | null = null;
  private loaded: { source: string; booklet: Promise<Booklet> } | null = null;

  leaveOpen(cover: BookletCover) { this.opened = cover; }

  clear() { this.opened = null; }

  /** O caderno desta prova, se ficou aberto. */
  left(editionPath: string): BookletCover | null {
    return this.opened?.editionPath === editionPath ? this.opened : null;
  }

  /** Ir para qualquer lugar fora da prova fecha o caderno. */
  visit(path: string) {
    const edition = this.opened?.editionPath;
    if (edition && path !== edition && !path.startsWith(edition + "/q")) this.clear();
  }

  /** Baixa o caderno uma vez: a volta de uma questão não espera a rede. */
  load(source: string): Promise<Booklet> {
    if (this.loaded?.source === source) return this.loaded.booklet;
    const booklet = requestJson<Booklet>(source);
    this.loaded = { source, booklet };
    booklet.catch(() => { if (this.loaded?.booklet === booklet) this.loaded = null; });
    return booklet;
  }
}
