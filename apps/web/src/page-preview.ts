/**
 * Prévia do servidor (ADR-019, item 4). Nas páginas de trilha, de edição e de
 * questão, o HTML chega com o conteúdo legível sem JavaScript em
 * #page-preview, e a aplicação carrega oculta (<app-root hidden>). Quando a
 * mesma página está pronta na aplicação, as duas trocam de lugar de uma vez:
 * a prévia sai e a aplicação aparece. Se a aplicação não abrir (sem sessão,
 * como um robô), a prévia continua sendo a página.
 */

const PREVIEW_ID = "page-preview";

export function hasPagePreview(): boolean {
  return document.getElementById(PREVIEW_ID) !== null;
}

/** Tira a prévia e mostra a aplicação; quem estava com o foco na prévia vai para o conteúdo. */
export function revealApp(root: HTMLElement): void {
  const preview = document.getElementById(PREVIEW_ID);
  const hadFocus = preview?.contains(document.activeElement) ?? false;
  preview?.remove();
  root.removeAttribute("hidden");
  if (hadFocus) document.getElementById("content")?.focus({ preventScroll: true });
}
