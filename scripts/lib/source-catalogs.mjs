// Catálogos de fontes oficiais por organizadora (ADR-017). Cada um é um JSON
// versionado em data/. O nome dado na linha de comando escolhe o arquivo e
// nunca vira caminho. apps/api/src/source-catalog.ts lê os mesmos arquivos.
import { readFile } from "node:fs/promises";

const CATALOG_FILES = {
  // ENADE e PND, publicados pelo Inep.
  official: "../../data/official-sources.json",
  // POSCOMP, publicado pela SBC (inventário POS-INV1).
  poscomp: "../../data/poscomp-sources.json",
};

export const CATALOG_NAMES = Object.freeze(Object.keys(CATALOG_FILES));

/** Catálogo inteiro pelo nome: `official` ou `poscomp`. */
export async function loadCatalog(name) {
  if (!Object.hasOwn(CATALOG_FILES, name))
    throw new Error(`Catálogo desconhecido: ${name}. Use ${CATALOG_NAMES.join(" ou ")}.`);
  const catalog = JSON.parse(await readFile(new URL(CATALOG_FILES[name], import.meta.url), "utf8"));
  if (!Array.isArray(catalog?.documents)) throw new Error(`Catálogo ${name} sem lista de documentos.`);
  return catalog;
}

/** Documentos de todos os catálogos. Um id repetido entre catálogos é erro. */
export async function allCatalogDocuments() {
  const documents = [];
  for (const name of CATALOG_NAMES) documents.push(...(await loadCatalog(name)).documents);
  const ids = new Set();
  for (const document of documents) {
    if (ids.has(document.id)) throw new Error(`Documento repetido nos catálogos: ${document.id}.`);
    ids.add(document.id);
  }
  return documents;
}
