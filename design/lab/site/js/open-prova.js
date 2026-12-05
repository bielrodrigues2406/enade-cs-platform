// Abrir a prova pela capa: a capa cresce até virar a folha da questão.
// Sem View Transitions, com movimento reduzido ou com tecla modificadora
// (nova aba), o link segue o caminho normal.

/** Evento que `main.js` dispara quando a rota terminou de montar a tela. */
export const ROUTED = "lab:routed";
/** Tempo máximo de espera pela tela nova antes de soltar a transição. */
const ROUTE_TIMEOUT_MS = 1500;

/** @param {MouseEvent} event @param {HTMLAnchorElement} link */
export function openProvaFromCover(event, link) {
  const modified = event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  if (modified || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  event.preventDefault();
  link.querySelector(".vt-cover").classList.add("is-opening");
  document.startViewTransition(() => new Promise((resolve) => {
    addEventListener(ROUTED, resolve, { once: true });
    setTimeout(resolve, ROUTE_TIMEOUT_MS);
    location.hash = link.getAttribute("href");
  }));
}
