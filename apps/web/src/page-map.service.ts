import { Injectable, signal } from "@angular/core";
import { requestJson } from "./api-request";
import type { PageLayout } from "./page-layout";
import { readPageMap } from "./page-map";

export type MappedImage = { url: string; width: number; height: number; map?: string };

/** Sem o mapa neste prazo, a questão abre como antes dele. */
const TIMEOUT_MS = 4000;

/** Busca cada mapa uma vez. O endereço contém o hash do arquivo, então a cópia não envelhece. */
@Injectable({ providedIn: "root" })
export class PageMapService {
  private readonly requests = new Map<string, Promise<void>>();
  /** Nulo: o mapa não chegou ou não confere com o recorte. */
  private readonly layouts = signal<ReadonlyMap<string, PageLayout | null>>(new Map());

  load(images: readonly MappedImage[]): Promise<void[]> {
    return Promise.all(images.map(image => image.map ? this.request(image, image.map) : undefined));
  }

  /** Mapas de todos os recortes da questão. `undefined` enquanto algum está a caminho; nulo se falta algum. */
  of(images: readonly MappedImage[] | undefined): PageLayout[] | null | undefined {
    if (!images?.length || images.some(({ map }) => !map)) return null;
    const layouts = images.map(({ map }) => this.layouts().get(map!));
    if (layouts.some(layout => layout === null)) return null;
    return layouts.every(layout => !!layout) ? layouts as PageLayout[] : undefined;
  }

  private request(image: MappedImage, url: string): Promise<void> {
    const known = this.requests.get(url);
    if (known) return known;
    const request = requestJson<unknown>(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })
      .then(map => readPageMap(map, image), () => null)
      .then(layout => this.layouts.update(layouts => new Map(layouts).set(url, layout)));
    this.requests.set(url, request);
    return request;
  }
}
