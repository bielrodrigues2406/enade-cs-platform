import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { identity } from "./session.js";
import { hasEmptyAppRoot, withHead, withPreview, type PageResolver, type ServerPage } from "./page-head.js";

type ShellRequest = { method: string; path: string; headers?: { cookie?: string } };
type ShellResponse = {
  setHeader(name: string, value: string): unknown;
  status(code: number): ShellResponse;
  type(contentType: string): ShellResponse;
  send(body: string): unknown;
};

const NONCE_PLACEHOLDER = "__CSP_NONCE__";

/** Scripts ficam externos; apenas os estilos Angular recebem autorização por página. */
export function webContentPolicy(nonce?: string): string {
  return [
    "default-src 'self'",
    "script-src 'self'",
    `style-src 'self'${nonce ? ` 'nonce-${nonce}'` : ""}`,
    "font-src 'self'",
    "img-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

/** O index.html com o cabeçalho da página e, se houver, a prévia do corpo (ADR-019). */
function render(template: string, page: ServerPage): string {
  let html = withHead(template, page.head);
  // A primeira prova já funciona por link. Deixe a fonte e a capa chegarem antes dos módulos.
  if (page.prioritizePreview) {
    html = html.replace(/(rel="modulepreload"|type="module")/g, '$1 fetchpriority="low"');
  }
  return page.preview ? withPreview(html, page.preview) : html;
}

/**
 * O mesmo nonce vai no cabeçalho e no ngCspNonce lido pelo Angular. Com
 * `pageFor`, trilhas, edições e questões públicas recebem cabeçalho, status e
 * prévia próprios (site-pages.ts); se a consulta falhar, a página sai com o
 * index.html padrão.
 */
export function webShell(root: string, pageFor?: PageResolver) {
  const template = readFileSync(join(root, "index.html"), "utf8");
  if (!template.includes(NONCE_PLACEHOLDER))
    throw new Error("WEB_DIST: index.html precisa do marcador ngCspNonce.");
  if (!/<title>[^<]*<\/title>/.test(template))
    throw new Error("WEB_DIST: index.html precisa de <title>.");
  if (!hasEmptyAppRoot(template))
    throw new Error("WEB_DIST: index.html precisa de <app-root> vazio para receber a prévia.");

  return async (req: ShellRequest, res: ShellResponse, next: () => void): Promise<void> => {
    if (!["GET", "HEAD"].includes(req.method)
      || req.path === "/api" || req.path.startsWith("/api/")
      || (req.path !== "/index.html" && /\.[a-z0-9]+$/i.test(req.path))) {
      next();
      return;
    }
    const send = (page: ServerPage | null, shell = template) => {
      const nonce = randomBytes(16).toString("base64");
      const html = page ? render(shell, page) : shell;
      res.setHeader("Content-Security-Policy", webContentPolicy(nonce));
      res.setHeader("Cache-Control", "no-store");
      res.status(page?.status ?? 200).type("html").send(html.replaceAll(NONCE_PLACEHOLDER, nonce));
    };
    // Só a conta válida terá menu lateral. Um visitante que volta usa a mesma
    // prévia da primeira visita, inclusive com o cookie de produção (Path=/).
    if (req.path === "/" && req.headers?.cookie) {
      const user = await identity({ headers: req.headers }).catch(() => null);
      if (user?.email) {
        send(null, template.replace(/<app-root\b/, "$& data-account-home"));
        return;
      }
    }
    send(pageFor ? await pageFor(req.path).catch(() => null) : null);
  };
}
