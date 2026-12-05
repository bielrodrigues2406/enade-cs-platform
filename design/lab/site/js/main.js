// Laboratório: rotas por hash. "#/" página inicial, "#/inicio" home logada,
// "#/prova/<prova>/<questão>" prova completa.
import { mountLanding } from "./landing.js";
import { ROUTED } from "./open-prova.js";

const root = document.getElementById("root");
let unmount = () => {};

// Rolagem como numa aplicação de rotas: página nova abre no topo (ou onde a tela
// decidir, como a busca já preenchida), e voltar no histórico devolve a posição
// guardada naquela entrada.
history.scrollRestoration = "manual";

async function route() {
  const hash = location.hash.replace(/^#/, "") || "/";
  const saved = history.state?.scrollY;
  unmount();
  scrollTo(0, 0);
  unmount = (await mount(hash)) ?? (() => {});
  if (saved != null) scrollTo(0, saved);
  dispatchEvent(new Event(ROUTED));
}

let saveTimer = 0;
addEventListener("scroll", () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => history.replaceState({ ...history.state, scrollY }, ""), 150);
}, { passive: true });

/** Monta a tela da rota e devolve a função que a desmonta. */
async function mount(hash) {
  if (hash === "/" || hash === "") {
    document.title = "Caderno: Isso já caiu?";
    return mountLanding(root);
  }
  // Página de apresentação: intenção na dobra, cadernos em leque e a busca abaixo.
  // Com "?q=", as duas abrem na busca já preenchida (troca de escopo pela busca).
  const intro = hash.match(/^\/variacao\/apresentacao(?:\?q=(.*))?$/);
  if (intro) {
    const { mountIntroLanding } = await import("./landing-intro.js");
    document.title = "Caderno: estude pelas provas que já caíram";
    return mountIntroLanding(root, { query: decodeURIComponent(intro[1] ?? "") });
  }
  // Página de um curso: a mesma apresentação, com leque, estante e busca só do curso.
  const course = hash.match(/^\/curso\/(enade-computacao|poscomp)(?:\?q=(.*))?$/);
  if (course) {
    const { mountIntroLanding } = await import("./landing-intro.js");
    document.title = `Caderno: provas ${course[1] === "poscomp" ? "do POSCOMP" : "do ENADE Computação"}`;
    return mountIntroLanding(root, { track: course[1], query: decodeURIComponent(course[2] ?? "") });
  }
  // Página do ENEM: o mesmo modelo, com os cadernos oficiais; as questões ainda não entraram.
  if (hash === "/enem") {
    const { mountEnemPage } = await import("./enem-page.js");
    document.title = "Caderno: provas do ENEM";
    return mountEnemPage(root);
  }
  // Variações da página inicial com vitrine: "#/variacao/oficial" ou "#/variacao/caderno", com "?q=" opcional.
  const variation = hash.match(/^\/variacao\/(oficial|caderno)(?:\?q=(.*))?$/);
  if (variation) {
    const { mountVitrineLanding } = await import("./landing-vitrine.js");
    document.title = "Caderno: Isso já caiu? (vitrine)";
    return mountVitrineLanding(root, { covers: variation[1] === "oficial" ? "official" : "made", query: decodeURIComponent(variation[2] ?? "") });
  }
  const { mountApp } = await import("./shell.js");
  return mountApp(root, hash);
}

addEventListener("hashchange", route);
route();
