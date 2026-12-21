import { matchesShelfQuery, plainWords, programLabel, shelfFamilies, type ExamTrack, type Program } from "./exam-tracks";
import type { Shelf } from "./landing-collection";

/** Uma linha por família publicada. Só há atalho para a estante se o curso for inequívoco. */
export function entryChoices(tracks: readonly ExamTrack[]) {
  return shelfFamilies(tracks.filter(track => track.available && track.counts.official > 0))
    .map(({ family, tracks }) => {
      const only = tracks.length === 1 ? tracks[0] : null;
      const detail = only
        ? (only.name === family.name ? family.category || only.course.name : only.course.name)
        : `${tracks.length} cursos`;
      return { family, only, detail };
    });
}

/** Compartilhar o curso só quando todas as famílias publicadas levam ao mesmo curso. */
export function sharedCourse(choices: ReturnType<typeof entryChoices>) {
  const course = choices[0]?.only?.course;
  return course && choices.every(choice => choice.only?.course.slug === course.slug) ? course.name : null;
}

export type Destination = { label: string; path: string; cover?: string; kind: "edition" | "track" | "program" };

const CONNECTIVES = new Set(["de", "da", "do", "das", "dos", "e", "em"]);

/** Reconhece a sigla ("ADS", "SI") ou o começo das palavras do curso: "redes", "eng comp", "licenciatura". */
function namesProgram(program: Program, terms: readonly string[]): boolean {
  const name = plainWords(program.name).filter(word => !CONNECTIVES.has(word));
  const initials = name.map(word => word[0]).join("");
  const words = [...name, ...plainWords(program.degree ?? "")];
  return terms.length > 0 && terms.every(term =>
    term === initials || (term.length >= 3 && words.some(word => word.startsWith(term))));
}

/** Os cursos citados na busca. Com o ano, leva ao caderno; sem ele, à página do curso. */
export function programDestinations(shelves: readonly Shelf[], query: string, scope: string | null): Destination[] {
  const terms = plainWords(query).filter(word => !CONNECTIVES.has(word));
  const years = terms.filter(term => /^\d{4}$/.test(term));
  return shelves.flatMap(({ track, books }) => {
    if (scope && track.id !== scope) return [];
    const family = track.family.name.toLowerCase();
    const named = terms.filter(term => !years.includes(term) && term !== family);
    return (track.programs ?? []).filter(program => namesProgram(program, named)).flatMap<Destination>(program => {
      const label = `${track.family.name} · ${programLabel(program)}`;
      const editions = books.filter(book => program.paths.includes(book.path));
      if (!years.length) {
        return [{ kind: "program", label, path: `${track.path}?curso=${program.id}`, cover: editions[0]?.cover?.small }];
      }
      return editions.filter(book => years.includes(String(book.year))).map(book =>
        ({ kind: "edition", label: `${label} · ${book.year}`, path: book.path, cover: book.cover?.small }));
    });
  });
}

/** Os termos do índice e os de uma questão têm usos distintos. “ENADE 2021” pode levar a duas modalidades. */
export function destinations(shelves: readonly Shelf[], query: string, scope: string | null): Destination[] {
  const terms = plainWords(query);
  const years = terms.filter(term => /^\d{4}$/.test(term));
  const name = terms.filter(term => !years.includes(term)).join(" ");
  const named = !terms.some(term => term.length >= 3) ? [] : shelves.flatMap<Destination>(({ track, books }) => {
    if ((scope && track.id !== scope) || !matchesShelfQuery(track, name)) return [];
    if (!years.length) return [{ kind: "track", label: track.name, path: track.path }];
    return books.filter(book => years.includes(String(book.year))).map(book => ({
      kind: "edition", label: [track.name, book.year, book.degree].filter(Boolean).join(" · "), path: book.path, cover: book.cover?.small,
    }));
  });
  // "Computação" é o nome da prova: a lista de cursos aparece na página dela.
  return named.length ? named : programDestinations(shelves, query, scope);
}

/** "Uma prova encontrada", "2 cursos encontrados". */
export function destinationCount(found: readonly Destination[]): string {
  const programs = found.every(item => item.kind === "program");
  if (found.length === 1) return programs ? "Um curso encontrado" : "Uma prova encontrada";
  return `${found.length} ${programs ? "cursos encontrados" : "provas encontradas"}`;
}

export function missingFamily(shelves: readonly Shelf[], query: string): string | null {
  const acronym = /^(enem|oab)(?:\s+\d{4})?$/i.exec(query.trim())?.[1].toUpperCase();
  if (!acronym || shelves.some(shelf => shelf.track.family.name.toUpperCase() === acronym)) return null;
  return acronym;
}
