// Painéis sobrepostos: popover ancorado (desktop), gaveta inferior (celular) e
// caixa central (⌘K). Usam <dialog> modal: foco preso, Esc e fundo inerte.
import { Spring, PRESETS, prefersReducedMotion } from "./spring.js";

const phone = matchMedia("(max-width: 640px)");

/**
 * @param {{ label: string, className?: string, anchor?: HTMLElement, kind?: "popover" | "dialog", side?: "bottom" | "right", build: (body: HTMLElement, close: () => void) => void, onClose?: () => void }} options
 */
export function openPanel({ label, className = "", anchor, kind = "popover", side = "bottom", build, onClose = () => {} }) {
  const dialog = document.createElement("dialog");
  const sheet = phone.matches;
  dialog.className = `panel panel-${sheet ? "sheet" : kind} ${className}`;
  dialog.setAttribute("aria-label", label);
  dialog.innerHTML = sheet ? `<div class="panel-grip" aria-hidden="true"><span></span></div><div class="panel-body"></div>` : `<div class="panel-body"></div>`;
  const body = dialog.querySelector(".panel-body");
  document.body.append(dialog);

  let closing = false;
  const motion = new Spring(0, PRESETS.sheet, (t) => paint(t));
  function paint(t) {
    if (sheet) {
      dialog.style.transform = `translateY(${((1 - t) * 100).toFixed(2)}%)`;
      return;
    }
    dialog.style.opacity = String(Math.min(1, Math.max(0, t)));
    dialog.style.transform = `translateY(${((1 - t) * -6).toFixed(2)}px) scale(${(0.97 + 0.03 * t).toFixed(4)})`;
  }

  // Trocar de página (voltar do navegador, link, atalho ou a própria escolha feita
  // no painel) fecha o painel na hora, mesmo no meio da animação de saída: a tela
  // por baixo já é outra, então não há para onde animar nem para onde devolver o
  // foco (quem decide o foco é a página nova).
  let gone = false;
  function dropOnRoute() {
    closing = gone = true;
    dialog.close();
    dialog.remove();
    onClose();
  }
  addEventListener("hashchange", dropOnRoute, { once: true });

  function close() {
    if (closing) return;
    closing = true;
    motion.to(0).then(() => {
      if (gone) return;
      gone = true;
      removeEventListener("hashchange", dropOnRoute);
      dialog.close();
      dialog.remove();
      onClose();
      anchor?.focus({ preventScroll: true });
    });
  }

  build(body, close);
  dialog.showModal();
  if (!sheet && kind === "popover" && anchor) place(dialog, anchor, side);
  paint(0);
  motion.to(1);

  dialog.addEventListener("cancel", (event) => { event.preventDefault(); close(); });
  dialog.addEventListener("click", (event) => { if (event.target === dialog && !sheet) close(); });
  dialog.addEventListener("pointerdown", (event) => { if (sheet && event.target === dialog) close(); });
  if (sheet) dragToDismiss(dialog, motion, close);
  return { dialog, close };
}

function place(dialog, anchor, side) {
  const a = anchor.getBoundingClientRect();
  const width = dialog.offsetWidth;
  const height = dialog.offsetHeight;
  let left = side === "right" ? a.right + 8 : a.left;
  let top = side === "right" ? a.top : a.bottom + 8;
  left = Math.max(12, Math.min(left, innerWidth - width - 12));
  top = Math.max(12, Math.min(top, innerHeight - height - 12));
  dialog.style.left = `${left}px`;
  dialog.style.top = `${top}px`;
  dialog.style.transformOrigin = side === "right" ? "left top" : "top left";
}

/** Arrastar a gaveta para baixo: segue o dedo e decide pela distância ou pela velocidade. */
function dragToDismiss(dialog, motion, close) {
  const grip = dialog.querySelector(".panel-grip");
  let start = null;
  grip.addEventListener("pointerdown", (event) => {
    start = { y: event.clientY, t: performance.now(), h: dialog.offsetHeight, last: event.clientY, lastT: performance.now() };
    grip.setPointerCapture(event.pointerId);
  });
  grip.addEventListener("pointermove", (event) => {
    if (!start) return;
    const dy = Math.max(0, event.clientY - start.y);
    motion.jump(1 - dy / start.h);
    start.velocity = (event.clientY - start.last) / Math.max(1, performance.now() - start.lastT);
    start.last = event.clientY;
    start.lastT = performance.now();
  });
  const end = (event) => {
    if (!start) return;
    const dy = event.clientY - start.y;
    const velocity = start.velocity ?? 0;
    const h = start.h;
    start = null;
    if (dy > h * 0.3 || velocity > 0.6) close();
    else motion.to(1, prefersReducedMotion() ? 0 : -velocity * 1000 / h);
  };
  grip.addEventListener("pointerup", end);
  grip.addEventListener("pointercancel", end);
}

/** Navegação por setas numa lista de opções (role="option"), pulando as desabilitadas. */
export function listKeys(input, list, onPick) {
  const options = () => [...list.querySelectorAll('[role="option"]:not([aria-disabled="true"])')];
  const active = () => list.querySelector('[role="option"][aria-selected="true"]');
  const select = (el) => {
    for (const option of list.querySelectorAll('[role="option"]')) option.setAttribute("aria-selected", String(option === el));
    if (el) {
      input.setAttribute("aria-activedescendant", el.id);
      el.scrollIntoView({ block: "nearest" });
    }
  };
  input.addEventListener("keydown", (event) => {
    const all = options();
    const index = all.indexOf(active());
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      select(all[(index + step + all.length) % all.length]);
    } else if (event.key === "Enter" && active()) {
      event.preventDefault();
      onPick(active());
    }
  });
  list.addEventListener("click", (event) => {
    const option = event.target.closest('[role="option"]:not([aria-disabled="true"])');
    if (option) onPick(option);
  });
  list.addEventListener("pointermove", (event) => {
    const option = event.target.closest('[role="option"]:not([aria-disabled="true"])');
    if (option && option !== active()) select(option);
  });
  return { selectFirst: () => select(options()[0]), select };
}
