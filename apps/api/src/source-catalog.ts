import { readFile } from "node:fs/promises";
import path from "node:path";
import { fail } from "./api-error.js";
import { familyOfCatalog } from "./exam-families.js";

export type CatalogDocument = {
  id: string; kind: string; year: number; area: string; modality: string; title?: string;
  /** PDF da organizadora ou, para cópia de documento que ela não publicou, a página oficial do exame. */
  officialUrl: string; mirrorUrl?: string; sha256: string | null; byteSize?: number; pageCount?: number;
  /** Família e curso da prova (ADR-017/018); ausentes, ENADE e computacao. */
  family?: string; course?: string; variant?: string | null;
  auxiliary?: boolean; originalBytesAvailable?: boolean;
  derivation?: Record<string, unknown>;
  /** Cópia da organizadora com a alternativa correta assinalada (POSCOMP 2011–2014: `RED_FILL`). */
  answerMarks?: string;
};

/** Catálogos versionados em data/: Inep, trechos auxiliares e SBC (POSCOMP).
 * scripts/lib/source-catalogs.mjs lê os mesmos arquivos para baixar e extrair. */
const OFFICIAL = "official-sources.json", AUXILIARY = "auxiliary-sources.json", POSCOMP = "poscomp-sources.json";

/**
 * Documentos de todos os catálogos. Só o do Inep é obrigatório; sem o arquivo
 * auxiliar ou o do POSCOMP, os documentos dele ficam fora e as fontes que
 * dependem dele não são reconhecidas. O modo estrito exige o auxiliar, que
 * barra trechos derivados de compilações.
 */
export async function sourceCatalog(requireAuxiliary = false): Promise<CatalogDocument[]> {
  const catalogs = await Promise.all([OFFICIAL, AUXILIARY, POSCOMP].map(async (file) => {
    try {
      const catalog = JSON.parse(await readFile(path.resolve("data", file), "utf8"));
      if (!Array.isArray(catalog?.documents))
        fail("Catálogo de procedência inválido. Restaure os arquivos de dados antes de continuar.", 409);
      return catalog.documents as CatalogDocument[];
    }
    catch (error) {
      if (file === OFFICIAL || (error as { code?: string }).code !== "ENOENT") throw error;
      if (file === AUXILIARY && requireAuxiliary)
        fail("Catálogo de procedência indisponível. Restaure os arquivos de dados antes de criar ou publicar questões oficiais.", 409);
      return [];
    }
  }));
  const documents = catalogs.flat().flatMap(withOfficialUrl);
  if (new Set(documents.map((d) => d.id)).size !== documents.length)
    fail("Há identificadores repetidos nos catálogos de fontes.", 400);
  return documents;
}

/**
 * Documento sem PDF da organizadora entra pela página oficial da família, se
 * houver cópia catalogada (migration 038: só com obtenção MIRROR). Sem página
 * ou sem cópia, não pode virar fonte e fica fora.
 */
function withOfficialUrl(document: CatalogDocument): CatalogDocument[] {
  if (document.officialUrl) return [document];
  const page = familyOfCatalog(document.family).officialPageUrl;
  return page && document.mirrorUrl ? [{ ...document, officialUrl: page }] : [];
}
