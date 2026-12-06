import { escapeMarkup } from "./page-head.js";
import type { PublicCatalog, PublicQuestionRef, PublicTrack } from "./public-catalog.js";
import { listTracks, type Track } from "./track-catalog.js";
import { ttlCache } from "./ttl-cache.js";

// Arquivos de SEO servidos junto com a web (ADR-018, decisão 8, e ADR-019):
// robots.txt e os sitemaps. /sitemap.xml é um índice: as páginas fixas e as
// trilhas ficam em /sitemaps/paginas.xml; as edições e as questões de cada
// trilha, em /sitemaps/{trilha}.xml. O HTML de cada página sai de site-pages.ts.

/** Fora do índice: a API, as telas de estudo pessoal (erros, treino, conquistas, perfil) e as de equipe. */
const PRIVATE_PATHS = ["/api/", "/caderno", "/treino", "/conquistas", "/perfil", "/curadoria", "/administracao"];
/** Exceções na API: os recortes das páginas de questão (ADR-019, item 5) e as capas da página inicial. */
const PUBLIC_API_PATHS = ["/api/question-images/", "/api/exam-covers/"];
/** Páginas públicas fixas do sitemap, além das trilhas disponíveis. */
const STATIC_PAGES = ["/", "/gabarito-2026"];
const PAGES_SITEMAP = "/sitemaps/paginas.xml";
const TRACK_SITEMAP = /^\/sitemaps\/([a-z][a-z0-9-]{1,63})\.xml$/;
/** As trilhas mudam com a publicação; um minuto de atraso no SEO basta. */
const TRACKS_TTL_MS = 60_000;

/** Origem pública (APP_ORIGIN; obrigatória em produção). Fora dela, a do servidor de desenvolvimento. */
export function appOrigin(value = process.env.APP_ORIGIN): string {
  return value || "http://localhost:4200";
}

/** Trilhas disponíveis com cache curto. Um erro do banco não fica em cache. */
export function availableTracks(load: () => Promise<Track[]> = () => listTracks(), ttlMs = TRACKS_TTL_MS) {
  return ttlCache(async () => (await load()).filter((track) => track.available), ttlMs);
}

export function robotsTxt(origin: string): string {
  return [
    "User-agent: *",
    ...PUBLIC_API_PATHS.map((path) => `Allow: ${path}`),
    ...PRIVATE_PATHS.map((path) => `Disallow: ${path}`),
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
}

/** Um endereço do sitemap; `images` são caminhos de recortes mostrados na página. */
export type SitemapEntry = { path: string; lastmod?: Date | null; images?: readonly string[] };

const day = (date: Date) => date.toISOString().slice(0, 10);
const lastmodTag = (date: Date | null | undefined) => (date ? `<lastmod>${day(date)}</lastmod>` : "");

/** A data mais recente, ou null se nenhuma for conhecida. */
function latest(dates: readonly (Date | null)[]): Date | null {
  return dates.reduce<Date | null>((newest, date) => (date && (!newest || date > newest) ? date : newest), null);
}

const trackLastmod = (track: PublicTrack) => latest(track.editions.flatMap((edition) => edition.questions.map((q) => q.publishedAt)));

export function urlsetXml(origin: string, entries: readonly SitemapEntry[]): string {
  const withImages = entries.some((entry) => entry.images?.length);
  const urls = entries.map((entry) => `  <url><loc>${escapeMarkup(origin + entry.path)}</loc>${lastmodTag(entry.lastmod)}`
    + (entry.images ?? []).map((image) => `<image:image><image:loc>${escapeMarkup(origin + image)}</image:loc></image:image>`).join("")
    + "</url>");
  const namespaces = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'
    + (withImages ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' : "");
  return ['<?xml version="1.0" encoding="UTF-8"?>', `<urlset ${namespaces}>`, ...urls, "</urlset>", ""].join("\n");
}

export function sitemapIndexXml(origin: string, sitemaps: readonly SitemapEntry[]): string {
  const entries = sitemaps.map((sitemap) =>
    `  <sitemap><loc>${escapeMarkup(origin + sitemap.path)}</loc>${lastmodTag(sitemap.lastmod)}</sitemap>`);
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries, "</sitemapindex>", ""].join("\n");
}

/** Páginas fixas e trilhas disponíveis; a trilha com edições públicas leva a data da última publicação. */
export function pagesSitemap(tracks: readonly Track[], catalog: PublicCatalog): SitemapEntry[] {
  const published = new Map(catalog.tracks.map((track) => [track.id, trackLastmod(track)]));
  return [
    ...STATIC_PAGES.map((path) => ({ path })),
    ...tracks.map((track) => ({ path: track.path, lastmod: published.get(track.id) ?? null })),
  ];
}

const questionImages = (question: PublicQuestionRef) => question.imageHashes.map((sha) => `/api/question-images/${sha}.webp`);

/** Edições e questões de uma trilha. A questão repetida fica de fora: o endereço dela aponta para outro (canonical). */
export function trackSitemap(track: PublicTrack): SitemapEntry[] {
  return track.editions.flatMap((edition) => [
    { path: edition.path, lastmod: latest(edition.questions.map((question) => question.publishedAt)) },
    ...edition.questions
      .filter((question) => question.canonicalPath === question.path)
      .map((question) => ({ path: question.path, lastmod: question.publishedAt, images: questionImages(question) })),
  ]);
}

type SeoFile = { type: "text/plain" | "application/xml"; body: string };

async function seoFile(path: string, tracks: () => Promise<Track[]>, catalog: () => Promise<PublicCatalog>, origin: string)
  : Promise<SeoFile | null> {
  if (path === "/robots.txt") return { type: "text/plain", body: robotsTxt(origin) };
  if (path === "/sitemap.xml") {
    const sitemaps = (await catalog()).tracks.map((track) => ({ path: `/sitemaps/${track.id}.xml`, lastmod: trackLastmod(track) }));
    return { type: "application/xml", body: sitemapIndexXml(origin, [{ path: PAGES_SITEMAP }, ...sitemaps]) };
  }
  if (path === PAGES_SITEMAP) {
    const [available, current] = await Promise.all([tracks(), catalog()]);
    return { type: "application/xml", body: urlsetXml(origin, pagesSitemap(available, current)) };
  }
  const trackId = TRACK_SITEMAP.exec(path)?.[1];
  const track = trackId ? (await catalog()).tracks.find((candidate) => candidate.id === trackId) : undefined;
  return track ? { type: "application/xml", body: urlsetXml(origin, trackSitemap(track)) } : null;
}

type SeoRequest = { method: string; path: string };
type SeoResponse = {
  setHeader(name: string, value: string): unknown;
  type(contentType: string): SeoResponse;
  send(body: string): unknown;
};

/** GET /robots.txt, /sitemap.xml e /sitemaps/*.xml. Outro caminho, ou sitemap de trilha sem página pública, segue adiante (404). */
export function seoRoutes(tracks: () => Promise<Track[]>, catalog: () => Promise<PublicCatalog>, origin: string) {
  return (req: SeoRequest, res: SeoResponse, next: (error?: unknown) => void): void => {
    const candidate = req.path === "/robots.txt" || req.path === "/sitemap.xml" || req.path.startsWith("/sitemaps/");
    if (!["GET", "HEAD"].includes(req.method) || !candidate) {
      next();
      return;
    }
    seoFile(req.path, tracks, catalog, origin).then((file) => {
      if (!file) {
        next();
        return;
      }
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.type(file.type).send(file.body);
    }, next);
  };
}
