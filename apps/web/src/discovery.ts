import { matchesShelfQuery, shelfFamilies, type ExamTrack } from "./exam-tracks";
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

export type Destination = { label: string; path: string; cover?: string };

/** Os termos do índice e os de uma questão têm usos distintos. “ENADE 2021” pode levar a duas modalidades. */
export function destinations(shelves: readonly Shelf[], query: string, scope: string | null): Destination[] {
  const terms = query.toLowerCase().trim().split(/\s+/);
  if (!terms.some(term => term.length >= 3)) return [];
  const years = terms.filter(term => /^\d{4}$/.test(term));
  const name = terms.filter(term => !years.includes(term)).join(" ");
  return shelves.flatMap(({ track, books }) => {
    if ((scope && track.id !== scope) || !matchesShelfQuery(track, name)) return [];
    if (!years.length) return [{ label: track.name, path: track.path }];
    return books.filter(book => years.includes(String(book.year))).map(book => ({
      label: [track.name, book.year, book.degree].filter(Boolean).join(" · "), path: book.path, cover: book.cover?.small,
    }));
  });
}

export function missingFamily(shelves: readonly Shelf[], query: string): string | null {
  const acronym = /^(enem|oab)(?:\s+\d{4})?$/i.exec(query.trim())?.[1].toUpperCase();
  if (!acronym || shelves.some(shelf => shelf.track.family.name.toUpperCase() === acronym)) return null;
  return acronym;
}
