import { lessMotion } from "./reading-preferences";

// A edição e sua capa chegam separadamente. Nunca prender a troca numa rede lenta.
export function openEdition(cover: HTMLImageElement | null, navigate: () => void) {
  if (!cover?.naturalWidth || !document.startViewTransition || lessMotion()) return navigate();
  cover.classList.add("opening-cover");
  let target: HTMLImageElement | null = null;
  const transition = document.startViewTransition(async () => {
    navigate();
    target = await findCover();
    if (cover.classList.contains("opening-cover")) target?.classList.add("opening-cover");
  });
  // Girar a tela cancela só a animação. A troca da rota continua.
  void transition?.ready?.catch(() => undefined);
  const clear = () => {
    cover.classList.remove("opening-cover");
    target?.classList.remove("opening-cover");
  };
  if (transition?.finished) void transition.finished.then(clear, clear);
  else clear();
}

function findCover() {
  return new Promise<HTMLImageElement | null>(resolve => {
    const finish = (image: HTMLImageElement | null) => {
      clearTimeout(timer);
      observer.disconnect();
      resolve(image);
    };
    const check = () => {
      const image = document.querySelector<HTMLImageElement>("app-public-edition .pe-intro img");
      if (!image) return;
      observer.disconnect();
      void image.decode().then(() => finish(image), () => finish(null));
    };
    const observer = new MutationObserver(check);
    const timer = setTimeout(() => finish(null), 480);
    observer.observe(document.body, { childList: true, subtree: true });
    check();
  });
}
