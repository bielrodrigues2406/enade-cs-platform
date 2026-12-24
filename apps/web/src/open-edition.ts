import { lessMotion } from "./reading-preferences";

/** A capa da estante pousa na página da prova. */
export function openEdition(cover: HTMLImageElement | null, navigate: () => void) {
  fly(cover?.naturalWidth ? cover : null, navigate, "app-public-edition .pe-intro img", "opening-cover");
}

/** A página do caderno se aproxima e vira a folha da mesa de prova. */
export function openQuestion(page: HTMLElement | null, navigate: () => void) {
  fly(page, navigate, "app-exam-paper .page", "opening-page");
}

// A tela de destino e o papel chegam separadamente. Nunca prender a troca numa rede lenta.
function fly(source: HTMLElement | null, navigate: () => void, landing: string, name: string) {
  if (!source || !document.startViewTransition || lessMotion()) return navigate();
  source.classList.add(name);
  let target: HTMLElement | null = null;
  const transition = document.startViewTransition(async () => {
    navigate();
    target = await findLanding(landing);
    if (source.classList.contains(name)) target?.classList.add(name);
  });
  // Girar a tela cancela só a animação. A troca da rota continua.
  void transition?.ready?.catch(() => undefined);
  const clear = () => {
    source.classList.remove(name);
    target?.classList.remove(name);
  };
  if (transition?.finished) void transition.finished.then(clear, clear);
  else clear();
}

function findLanding(selector: string) {
  return new Promise<HTMLElement | null>(resolve => {
    const finish = (element: HTMLElement | null) => {
      clearTimeout(timer);
      observer.disconnect();
      resolve(element);
    };
    const check = () => {
      const element = document.querySelector<HTMLElement>(selector);
      if (!element) return;
      observer.disconnect();
      if (!(element instanceof HTMLImageElement)) return finish(element);
      void element.decode().then(() => finish(element), () => finish(null));
    };
    const observer = new MutationObserver(check);
    const timer = setTimeout(() => finish(null), 480);
    observer.observe(document.body, { childList: true, subtree: true });
    check();
  });
}
