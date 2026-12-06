// ⌘K: "Isso já caiu?" dentro do app. Busca questões, provas e ações num lugar só.
import { EDITIONS, editionShort, escapeHtml, fold, isPartialQuery, search, snippet, plural, questionLabel } from "./archive.js";
import { openPanel, listKeys } from "./overlay.js";
import { icon } from "./icons.js";

const ACTIONS = [
  { id: "inicio", label: "Ir para o início", hint: "Retomar, revisão e domínio por área", href: "#/inicio", icon: "home" },
  { id: "retomar", label: "Retomar POSCOMP 2024", hint: "questão 24", href: "#/prova/poscomp/2024/24", icon: "play" },
  { id: "trocar", label: "Trocar de exame ou curso", hint: "ENADE, POSCOMP, PND", action: "switch", icon: "layers" },
];

let open = false;

/** @param {{ onSwitch: () => void, anchor?: HTMLElement }} options */
export function openPalette({ onSwitch, anchor }) {
  if (open) return;
  open = true;
  openPanel({
    label: "Buscar no acervo",
    className: "palette",
    kind: "dialog",
    anchor,
    onClose: () => { open = false; },
    build(body, close) {
      body.innerHTML = `
        <div class="pl-search">${icon("search")}<input type="text" placeholder="Isso já caiu? Busque um assunto, uma prova ou uma ação" aria-label="Buscar no acervo" role="combobox" aria-expanded="true" aria-controls="pl-list" autocomplete="off" spellcheck="false"><kbd>Esc</kbd></div>
        <div class="pl-list" id="pl-list" role="listbox" aria-label="Resultados"></div>
        <p class="pl-foot"><span><kbd>↑</kbd><kbd>↓</kbd> navegar</span><span><kbd>Enter</kbd> abrir</span><span>busca em ${plural(520, "questão oficial", "questões oficiais")}</span></p>`;
      const input = body.querySelector("input");
      const list = body.querySelector(".pl-list");
      const render = () => {
        const query = input.value.trim();
        const words = fold(query).split(/\s+/).filter(Boolean);
        const actions = ACTIONS.filter((a) => words.every((w) => fold(a.label + " " + a.hint).includes(w)));
        const editions = query ? EDITIONS.filter((e) => words.every((w) => fold(e.label).includes(w))).slice(0, 4) : [];
        const hits = query.length > 1 ? search(query) : [];
        let html = "";
        if (hits.length) {
          html += section(`${plural(hits.length, "questão", "questões")} sobre “${escapeHtml(query)}”`, hits.slice(0, 6).map((q) => item({
            id: `pl-q-${q.edition_path.replace(/\W/g, "")}-${q.n}`,
            href: `#/prova${q.edition_path}/${q.n}`,
            icon: "exams",
            label: questionLabel(q),
            meta: q.topic,
            sub: snippet(q, query, 110),
          })).join(""));
        }
        if (editions.length) html += section("Provas", editions.map((e) => item({ id: `pl-e-${e.path.replace(/\W/g, "")}`, href: `#/prova${e.path}/${e.questions[0].n}`, icon: "exams", label: editionShort(e.label), meta: plural(e.questions.length, "questão", "questões") })).join(""));
        if (actions.length) html += section("Ações", actions.map((a) => item({ id: `pl-a-${a.id}`, href: a.href, action: a.action, icon: a.icon, label: a.label, meta: a.hint })).join(""));
        // Enquanto a palavra começa, a lista anterior fica; o aviso vem só para palavra inteira.
        if (!html && isPartialQuery(query) && list.querySelector(".pl-item")) return;
        list.innerHTML = html || `<p class="pl-empty">Nada sobre “${escapeHtml(query)}” nas 520 questões. Tente outra palavra.</p>`;
        keys.selectFirst();
      };
      const keys = listKeys(input, list, (el) => {
        close();
        if (el.dataset.action === "switch") setTimeout(onSwitch, 60);
        else location.hash = el.dataset.href;
      });
      input.addEventListener("input", render);
      render();
      input.focus();
    },
  });
}

function section(title, html) {
  return `<div class="pl-section" role="group" aria-label="${title.replace(/<[^>]+>/g, "")}"><p class="pl-section-head">${title}</p>${html}</div>`;
}

function item({ id, href = "", action = "", icon: name, label, meta = "", sub = "" }) {
  return `
    <div class="pl-item" role="option" id="${id}" aria-selected="false" data-href="${href}" data-action="${action}">
      ${icon(name)}
      <span class="pl-text"><span class="pl-label">${label}</span>${sub ? `<span class="pl-sub">${sub}</span>` : ""}</span>
      <span class="pl-meta">${meta}</span>
    </div>`;
}
