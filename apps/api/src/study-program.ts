import { fail } from "./api-error.js";
import { publicCatalog, type PublicEdition } from "./public-catalog.js";

export type StudyProgram = { id: string; name: string; degree: string | null };

/** A edição pública já distingue a área e a habilitação. O ano não faz parte da escolha. */
export function studyProgram(edition: Pick<PublicEdition, "trackId" | "segment" | "area" | "modality">): StudyProgram | null {
  if (edition.trackId !== "enade-computacao" || edition.modality === "COMUM") return null;
  const id = edition.segment.slice(5);
  if (!id) return null;
  const degree = id === "bacharelado" ? "Bacharelado" : id === "licenciatura" ? "Licenciatura" : null;
  return { id, name: edition.area, degree };
}

/** Só fontes oficiais publicadas. Um filtro inválido nunca alarga a seleção. */
export async function programEditions(track: string | null, value: unknown) {
  if (value === undefined) return null;
  if (!track || typeof value !== "string" || !/^[a-z][a-z-]{1,79}$/.test(value)) return fail("Curso inválido.", 400);
  const group = (await publicCatalog()).tracks.find(t => t.id === track);
  const editions = group?.editions.filter(e => studyProgram(e)?.id === value);
  if (!editions?.length) return fail("Curso indisponível nesta prova.", 400);
  return editions;
}

export async function programSources(track: string | null, value: unknown) {
  return (await programEditions(track, value))?.map(e => e.sourceId) ?? null;
}

/** Cadernos comuns continuam no índice histórico da trilha, sem duplicar as edições. */
export function programList(editions: readonly PublicEdition[]) {
  const entries = new Map<string, StudyProgram & { paths: string[] }>();
  for (const edition of editions) {
    const program = studyProgram(edition);
    if (!program) continue;
    const entry = entries.get(program.id) ?? { ...program, paths: [] as string[] };
    entry.paths.push(edition.path);
    entries.set(program.id, entry);
  }
  const rank = (p: StudyProgram) => p.id === "bacharelado" ? 0 : p.id === "licenciatura" ? 1 : 2;
  return [...entries.values()].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, "pt-BR"));
}
