import { examCovers } from "./exam-covers.js";
import type { PageResolver, ServerPage } from "./page-head.js";
import type { PublicCatalog } from "./public-catalog.js";
import { editionPage, missingPage, questionPage, trackPage } from "./public-page-html.js";
import { loadPublicQuestion, matchPublicPath, normalizePath, type PublicPageMatch } from "./public-pages.js";
import type { Track } from "./track-catalog.js";

// O que o servidor entrega em cada caminho da web (ADR-018 e ADR-019): a
// página de uma trilha disponível, de uma edição ou de uma questão pública,
// com cabeçalho e prévia; 404 para o que fica abaixo de uma trilha e não é
// página; o index.html padrão para o resto.

export function sitePages(
  tracks: () => Promise<Track[]>, catalog: () => Promise<PublicCatalog>, origin: string,
  landing: (tracks: Track[], catalog: PublicCatalog) => Promise<ServerPage | null>,
): PageResolver {
  return async (path) => {
    const normalized = normalizePath(path);
    const [available, current] = await Promise.all([tracks(), catalog()]);
    if (path === "/") return landing(available, current);
    const track = available.find((candidate) => candidate.path === normalized);
    if (track) return trackPage(track, current.tracks.find((candidate) => candidate.id === track.id), origin, (await examCovers()).byExam);
    const match = matchPublicPath(current, normalized);
    const page = match && await publicPage(match, origin);
    if (page) return page;
    const underTrack = available.some((candidate) => normalized.startsWith(`${candidate.path}/`));
    return underTrack ? missingPage(normalized, origin) : null;
  };
}

async function publicPage(match: PublicPageMatch, origin: string): Promise<ServerPage | null> {
  if (match.kind === "edition") return editionPage(match, origin, (await examCovers()).byExam);
  const question = await loadPublicQuestion(match.track, match.edition, match.index);
  return question && questionPage(question, origin);
}
