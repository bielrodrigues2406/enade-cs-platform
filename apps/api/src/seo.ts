import { listTracks, type Track } from "./track-catalog.js";

// SEO no servidor (ADR-018, decisão 8). A web é uma SPA, e nem todo robô
// executa JavaScript: o HTML servido no endereço de uma trilha disponível já
// traz título, descrição, canonical e Open Graph dela. robots.txt e
// sitemap.xml saem da mesma lista de trilhas.

/** Cabeçalho próprio de uma página; `url` é o endereço canônico absoluto. */
export type PageHead = { title: string; description: string; url: string };

const SITE_NAME = "CadernoCC";
/** Fora do índice: a API, as telas de estudo pessoal (erros, treino, conquistas, perfil) e as de equipe. */
const PRIVATE_PATHS = ["/api/", "/caderno", "/treino", "/conquistas", "/perfil", "/curadoria", "/administracao"];
/** Páginas públicas fixas do sitemap, além das trilhas disponíveis. */
const STATIC_PAGES = ["/", "/gabarito-2026"];
/** As trilhas mudam com a publicação; um minuto de atraso no SEO basta. */
const TRACKS_TTL_MS = 60_000;

/** Origem pública (APP_ORIGIN; obrigatória em produção). Fora dela, a do servidor de desenvolvimento. */
export function appOrigin(value = process.env.APP_ORIGIN): string {
  return value || "http://localhost:4200";
}

/** Trilhas disponíveis com cache curto. Um erro do banco não fica em cache. */
export function availableTracks(load: () => Promise<Track[]> = () => listTracks(), ttlMs = TRACKS_TTL_MS) {
  let cached: { at: number; tracks: Promise<Track[]> } | null = null;
  return (): Promise<Track[]> => {
    if (!cached || Date.now() - cached.at > ttlMs) {
      const tracks = load().then((all) => all.filter((track) => track.available));
      const entry = { at: Date.now(), tracks };
      cached = entry;
      tracks.catch(() => { if (cached === entry) cached = null; });
    }
    return cached.tracks;
  };
}

/** Cabeçalho da página de uma trilha. */
export function trackHead(track: Track, origin: string): PageHead {
  return {
    title: `${track.name}: questões oficiais com gabarito · ${SITE_NAME}`,
    description: track.description,
    url: origin + track.path,
  };
}

/** Resolve o cabeçalho de um caminho do site: só endereços de trilha disponível têm um próprio. */
export function trackHeads(tracks: () => Promise<Track[]>, origin: string) {
  return async (path: string): Promise<PageHead | null> => {
    const normalized = path.length > 1 ? path.replace(/\/+$/, "") : path;
    const track = (await tracks()).find((candidate) => candidate.path === normalized);
    return track ? trackHead(track, origin) : null;
  };
}

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeMarkup = (value: string) => value.replace(/[&<>"']/g, (char) => ENTITIES[char]);

/** Troca o título do HTML base pelo da página e acrescenta descrição, canonical e Open Graph. */
export function withHead(template: string, head: PageHead): string {
  const title = escapeMarkup(head.title), description = escapeMarkup(head.description), url = escapeMarkup(head.url);
  const tags = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:locale" content="pt_BR" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
  ].join("\n    ");
  return template
    .replace(/[ \t]*<meta name="description"[^>]*>\n?/, "")
    .replace(/<title>[^<]*<\/title>/, () => tags);
}

export function robotsTxt(origin: string): string {
  return [
    "User-agent: *",
    ...PRIVATE_PATHS.map((path) => `Disallow: ${path}`),
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
}

export function sitemapXml(origin: string, paths: readonly string[]): string {
  const urls = paths.map((path) => `  <url><loc>${escapeMarkup(origin + path)}</loc></url>`);
  return ['<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, "</urlset>", ""].join("\n");
}

type SeoRequest = { method: string; path: string };
type SeoResponse = {
  setHeader(name: string, value: string): unknown;
  type(contentType: string): SeoResponse;
  send(body: string): unknown;
};

/** GET /robots.txt e GET /sitemap.xml, servidos junto com a web. */
export function seoRoutes(tracks: () => Promise<Track[]>, origin: string) {
  return (req: SeoRequest, res: SeoResponse, next: (error?: unknown) => void): void => {
    if (!["GET", "HEAD"].includes(req.method) || (req.path !== "/robots.txt" && req.path !== "/sitemap.xml")) {
      next();
      return;
    }
    const send = (type: string, body: string) => {
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.type(type).send(body);
    };
    if (req.path === "/robots.txt") {
      send("text/plain", robotsTxt(origin));
      return;
    }
    tracks().then(
      (available) => send("application/xml", sitemapXml(origin, [...STATIC_PAGES, ...available.map((track) => track.path)])),
      next,
    );
  };
}
