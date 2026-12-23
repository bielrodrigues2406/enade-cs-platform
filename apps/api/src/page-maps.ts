import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

// Mapa da página (ADR-024): onde estão as palavras, as figuras e as alternativas
// de cada recorte. Gerado por scripts/build-page-maps.mjs em data/page-maps e
// ligado ao recorte pelo SHA-256: recorte trocado deixa de ter mapa, e a web
// volta a exibir a imagem como antes.

/** `body` já no formato em que sai pela rede. */
type StoredMap = { crop: string; body: string };
type PageMapFile = { pages: { crop: string }[] };
export type PageMapStore = {
  /** SHA-256 do mapa de cada recorte. */
  byCrop: ReadonlyMap<string, string>;
  /** O nome no endereço é o hash do mapa: gerar de novo muda o endereço, e não há cópia velha em cache. */
  maps: ReadonlyMap<string, StoredMap>;
};

export function readPageMaps(directory: string): PageMapStore {
  const byCrop = new Map<string, string>();
  const maps = new Map<string, StoredMap>();
  const files = existsSync(directory) ? readdirSync(directory).filter(name => name.endsWith(".json")) : [];
  for (const file of files) {
    const { pages } = JSON.parse(readFileSync(path.join(directory, file), "utf8")) as PageMapFile;
    for (const page of pages) {
      const body = JSON.stringify(page);
      const sha256 = createHash("sha256").update(body).digest("hex");
      byCrop.set(page.crop, sha256);
      maps.set(sha256, { crop: page.crop, body });
    }
  }
  return { byCrop, maps };
}

let store: PageMapStore | undefined;
const pageMaps = () => store ??= readPageMaps(process.env.PAGE_MAP_DIR || path.resolve("data", "page-maps"));

export const pageMap = (sha256: string): StoredMap | undefined => pageMaps().maps.get(sha256);

/** Endereço do mapa, quando o recorte tem um. */
export function pageMapUrl(cropSha256: string): string | undefined {
  const sha256 = pageMaps().byCrop.get(cropSha256);
  return sha256 && `/api/page-maps/${sha256}.json`;
}
