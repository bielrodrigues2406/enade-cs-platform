// Shell do app logado: barra lateral (desktop), barra superior e abas (celular),
// seletor de exame/curso e ⌘K. A prova liga o modo foco (barra lateral em trilho).
import { itemById, itemByTrack } from "./catalog.js";
import { editionByPath } from "./archive.js";
import { openSwitcher } from "./switcher.js";
import { openPalette } from "./palette.js";
import { DEMO, demoAnswers, reviewQueue } from "./demo.js";
import { icon } from "./icons.js";
import { mountHome } from "./home.js";
import { mountExam } from "./exam.js";

// Estado da sessão do laboratório: contexto escolhido e respostas (exemplo + o que você marcar).
let context = DEMO.context;
const answers = demoAnswers();
const desktop = matchMedia("(min-width: 901px)");

const BADGES = { ENADE: "ENA", POSCOMP: "POS", PND: "PND" };

export function mountApp(root, hash) {
  const route = parse(hash);
  // Abrir uma prova põe o app no exame dela: a barra lateral nunca diz POSCOMP numa prova do ENADE.
  if (route.name === "prova") context = itemByTrack(editionByPath(route.edition)?.track)?.id ?? context;
  root.innerHTML = template(route);
  const view = root.querySelector("#view");

  const openContext = (anchor) => openSwitcher(anchor, {
    current: context,
    side: desktop.matches && anchor.closest(".side") ? "right" : "bottom",
    onPick: (id) => {
      if (!itemById(id)?.available || id === context) return;
      context = id;
      if (route.name === "inicio") mountApp(root, hash);
      else location.hash = "#/inicio";
    },
  });
  const openSearch = (anchor) => openPalette({ anchor, onSwitch: () => openContext(root.querySelector(desktop.matches ? ".side [data-ctx]" : ".topbar [data-ctx]")) });

  root.querySelectorAll("[data-ctx]").forEach((button) => button.addEventListener("click", () => openContext(button)));
  root.querySelectorAll("[data-search]").forEach((button) => button.addEventListener("click", () => openSearch(button)));

  const onKey = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (!document.querySelector("dialog[open]")) openSearch(null);
    }
  };
  document.addEventListener("keydown", onKey);

  const cleanup = route.name === "prova"
    ? mountExam(view, { editionPath: route.edition, number: route.number, answers })
    : mountHome(view, { context, answers, review: reviewQueue(answers) });
  document.title = route.name === "prova" ? "Caderno: prova" : "Caderno: início";
  return () => {
    document.removeEventListener("keydown", onKey);
    cleanup?.();
  };
}

/** "#/inicio" ou "#/prova/poscomp/2024/24". */
function parse(hash) {
  const parts = hash.split("/").filter(Boolean);
  if (parts[0] === "prova" && parts.length >= 3) {
    return { name: "prova", edition: "/" + parts.slice(1, -1).join("/"), number: Number(parts.at(-1)) };
  }
  return { name: "inicio" };
}

function template(route) {
  const item = itemById(context);
  const review = reviewQueue(answers).length;
  const nav = [
    { href: "#/inicio", icon: "home", label: "Início", current: route.name === "inicio" },
    { href: `#/prova${DEMO.edition}/${DEMO.current}`, icon: "exams", label: "Provas", current: route.name === "prova" },
    { href: "#/inicio", icon: "bank", label: "Banco de questões" },
    { href: "#/inicio", icon: "review", label: "Revisão", badge: review },
    { href: "#/inicio", icon: "cards", label: "Flashcards" },
    { href: "#/inicio", icon: "library", label: "Biblioteca" },
  ];
  return `
  <div class="app ${route.name === "prova" ? "is-focus" : ""}">
    <aside class="side" aria-label="Navegação do app">
      <a class="brand" href="#/" aria-label="Caderno, página inicial"><span class="brand-mark" aria-hidden="true"></span><span class="side-text">Caderno</span></a>
      <button type="button" class="ctx" data-ctx aria-haspopup="dialog" aria-expanded="false" aria-label="Exame: ${item.family} ${item.name}. Trocar">
        <span class="ctx-badge" aria-hidden="true">${BADGES[item.family]}</span>
        <span class="ctx-text side-text"><strong>${item.family}</strong><small>${item.name}</small></span>
        <span class="side-text ctx-chevron">${icon("chevronDown")}</span>
      </button>
      <button type="button" class="side-search" data-search aria-label="Buscar no acervo (⌘K)">${icon("search")}<span class="side-text">Isso já caiu?</span><kbd class="side-text">⌘K</kbd></button>
      <nav class="side-nav">
        ${nav.map((n) => `<a href="${n.href}" ${n.current ? 'aria-current="page"' : ""} title="${n.label}">${icon(n.icon)}<span class="side-text">${n.label}</span>${n.badge ? `<span class="side-badge" aria-label="${n.badge} para hoje">${n.badge}</span>` : ""}</a>`).join("")}
      </nav>
      <div class="side-foot">
        <button type="button" class="account" title="Conta de exemplo"><span class="avatar" aria-hidden="true">VC</span><span class="side-text"><strong>Você</strong><small>conta de exemplo</small></span></button>
      </div>
    </aside>
    <div class="app-main">
      <header class="topbar">
        <a class="brand" href="#/" aria-label="Caderno, página inicial"><span class="brand-mark" aria-hidden="true"></span></a>
        <button type="button" class="ctx ctx-compact" data-ctx aria-haspopup="dialog" aria-expanded="false" aria-label="Exame: ${item.family} ${item.name}. Trocar">
          <strong>${item.family}</strong><span>${item.name}</span>${icon("chevronDown")}
        </button>
        <button type="button" class="icon-btn" data-search aria-label="Buscar no acervo">${icon("search")}</button>
        <span class="avatar" aria-hidden="true">VC</span>
      </header>
      <main class="view" id="view"></main>
      <nav class="tabbar" aria-label="Navegação">
        ${nav.filter((n) => ["Início", "Provas", "Revisão"].includes(n.label)).map((n) => `<a href="${n.href}" ${n.current ? 'aria-current="page"' : ""}>${icon(n.icon)}<span>${n.label}</span>${n.badge ? `<span class="tab-badge">${n.badge}</span>` : ""}</a>`).join("")}
        <button type="button" data-search>${icon("search")}<span>Buscar</span></button>
      </nav>
    </div>
  </div>`;
}
