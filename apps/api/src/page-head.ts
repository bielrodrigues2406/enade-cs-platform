// Cabeçalho e prévia que o servidor põe no index.html da web (ADR-018 e ADR-019).
// A web é uma SPA: o HTML de cada página pública já chega com título,
// descrição, canonical, Open Graph e, nas páginas de trilha, edição e questão,
// uma prévia do conteúdo para quem não executa JavaScript.

export const SITE_NAME = "Caderno";

/**
 * Títulos das páginas públicas. O HTML do servidor e a API (campo pageTitle)
 * usam os mesmos, e a web os aplica na navegação sem recarregar a página.
 */
export const pageTitles = {
  track: (trackName: string) => `${trackName}: questões oficiais com gabarito · ${SITE_NAME}`,
  edition: (editionLabel: string) => `${editionLabel}: prova oficial com gabarito · ${SITE_NAME}`,
  question: (editionLabel: string, number: number) => `${editionLabel} · Questão ${number} · ${SITE_NAME}`,
  missing: `Página não encontrada · ${SITE_NAME}`,
};

/** Cabeçalho próprio de uma página; `url` é o endereço canônico absoluto. */
export type PageHead = {
  title: string;
  description: string;
  url: string;
  /** Endereço com a forma de página pública que não existe: fora do índice. */
  noindex?: boolean;
  /** Dados estruturados (JSON-LD) do que a página mostra; hoje só BreadcrumbList. */
  structuredData?: object;
};

/** O que o servidor entrega num caminho da web: cabeçalho, status e, se houver, a prévia do corpo. */
export type ServerPage = { head: PageHead; status?: number; preview?: string; prioritizePreview?: boolean };

/** Página própria de um caminho, ou null para o index.html padrão. */
export type PageResolver = (path: string) => Promise<ServerPage | null>;

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeMarkup = (value: string) => value.replace(/[&<>"']/g, (char) => ENTITIES[char]);

/** JSON dentro de <script>: "<" escapado impede fechar o bloco antes da hora. */
const scriptJson = (value: object) => JSON.stringify(value).replace(/</g, "\\u003c");

/** Troca o título do HTML base pelo da página e acrescenta descrição, canonical, Open Graph e dados estruturados. */
export function withHead(template: string, head: PageHead): string {
  const title = escapeMarkup(head.title), description = escapeMarkup(head.description), url = escapeMarkup(head.url);
  const tags = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    ...(head.noindex ? ['<meta name="robots" content="noindex" />'] : []),
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:locale" content="pt_BR" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    ...(head.structuredData ? [`<script type="application/ld+json">${scriptJson(head.structuredData)}</script>`] : []),
  ].join("\n    ");
  return template
    .replace(/[ \t]*<meta name="description"[^>]*>\n?/, "")
    .replace(/<title>[^<]*<\/title>/, () => tags);
}

const APP_ROOT = /<app-root\b([^>]*)><\/app-root>/;

/** O index.html precisa do app-root vazio para receber a prévia. */
export const hasEmptyAppRoot = (template: string) => APP_ROOT.test(template);

/**
 * Põe a prévia logo depois do app-root, que fica oculto (`hidden`) até a web
 * mostrar a mesma página e trocar uma pela outra (ADR-019, item 4).
 */
export function withPreview(template: string, preview: string): string {
  return template.replace(APP_ROOT, (_match, attributes: string) => `<app-root${attributes} hidden></app-root>\n    ${preview}`);
}
