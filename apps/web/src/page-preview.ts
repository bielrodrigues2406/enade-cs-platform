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

/** A sessão falhou. Deixe os links da prévia ativos e ofereça a mesma recuperação do app. */
export function showPreviewRetry(retry: () => Promise<void>): void {
  const notice = document.querySelector<HTMLElement>("#page-preview .pp-retry");
  const button = notice?.querySelector("button");
  if (!notice || !button) return;
  notice.hidden = false;
  button.onclick = async () => {
    if (button.getAttribute("aria-disabled") === "true") return;
    button.setAttribute("aria-disabled", "true");
    await retry();
    button.removeAttribute("aria-disabled");
  };
}

/** Tira a prévia e mostra a aplicação; quem estava com o foco na prévia vai para o conteúdo. */
export function revealApp(root: HTMLElement): void {
  const preview = document.getElementById(PREVIEW_ID);
  // O controle sob o dedo ainda pertence à prévia. Deixe o clique nativo
  // terminar antes de trocar o texto pelas capas em outra posição.
  if (preview?.querySelector(".pp-ledger a:active, .pp-home a:active, .pp-sheet summary:active")) {
    const controller = new AbortController();
    const release = () => {
      controller.abort();
      setTimeout(() => swapPreview(root, preview), 0);
    };
    for (const event of ["pointerup", "pointercancel", "blur"]) {
      window.addEventListener(event, release, { signal: controller.signal });
    }
    return;
  }
  swapPreview(root, preview);
}

function swapPreview(root: HTMLElement, preview: HTMLElement | null): void {
  const focused = document.activeElement;
  const atShelf = preview?.classList.contains("pp-home") && location.hash === "#provas-disponiveis";
  const hadFocus = preview?.contains(focused) ?? false;
  const href = hadFocus && focused instanceof HTMLAnchorElement ? focused.href : null;
  preview?.remove();
  root.removeAttribute("hidden");
  const transcript = preview?.querySelector(".pp-transcription");
  if (transcript) {
    const button = root.querySelector<HTMLButtonElement>(".question-tools button[aria-expanded]");
    if (transcript.hasAttribute("open") && button?.ariaExpanded === "false") button.click();
    if (focused?.matches(".pp-transcription summary") && button) {
      button.focus();
      button.scrollIntoView({ block: "center" });
      return;
    }
  }
  if (atShelf) {
    history.replaceState(history.state, "", "#todas-as-provas");
    const shelf = document.getElementById("todas-as-provas");
    shelf?.scrollIntoView();
    if (shelf && !focused?.closest("#provas-disponiveis a")) {
      shelf.focus({ preventScroll: true });
      return;
    }
  }
  if (!hadFocus) return;
  const sameEdition = href && [...root.querySelectorAll<HTMLAnchorElement>(".vt-book")].find(a => a.href === href);
  // Na retomada não há leque. Preserve o destino de quem já tabulou
  // até a capa ou "Ver provas", sem levar o Enter para outra questão.
  if (focused?.classList.contains("in-stage")) {
    const front = root.querySelector<HTMLElement>("a.in-pile");
    if (front) return front.focus();
  }
  if (focused?.classList.contains("in-browse")) {
    const browse = root.querySelector<HTMLElement>(".in-browse, #todas-as-provas");
    if (browse) return browse.focus();
  }
  if (sameEdition) sameEdition.focus();
  else document.getElementById("content")?.focus({ preventScroll: true });
}
