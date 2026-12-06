// Seletor de exame e curso: busca no topo, o que já tem questões agrupado por família
// e, por último, um grupo compacto com o que está em preparação. Cresce para dezenas
// de cursos sem esconder as opções que dá para escolher.
import { CATALOG, itemMeta } from "./catalog.js";
import { TOTALS, fold, escapeHtml, plural } from "./archive.js";
import { openPanel, listKeys } from "./overlay.js";
import { icon } from "./icons.js";

export const ALL_SCOPE = { id: "all", name: "Todo o acervo", family: "" };

/**
 * @param {HTMLElement} anchor
 * @param {{ current: string, includeAll?: boolean, side?: "bottom" | "right", onPick: (item) => void }} options
 */
export function openSwitcher(anchor, { current, includeAll = false, side = "bottom", onPick }) {
  openPanel({
    label: "Escolher exame e curso",
    className: "switcher",
    anchor,
    side,
    onClose: () => anchor.setAttribute("aria-expanded", "false"),
    build(body, close) {
      body.innerHTML = `
        <div class="sw-search">${icon("search")}<input type="text" placeholder="Buscar exame ou curso" aria-label="Buscar exame ou curso" role="combobox" aria-expanded="true" aria-controls="sw-list" autocomplete="off" spellcheck="false"></div>
        <div class="sw-list" id="sw-list" role="listbox" aria-label="Exames e cursos"></div>`;
      const input = body.querySelector("input");
      const list = body.querySelector(".sw-list");
      const render = () => {
        const words = fold(input.value.trim()).split(/\s+/).filter(Boolean);
        const matches = (text) => words.every((w) => fold(text).includes(w));
        let html = "";
        if (includeAll && matches("todo o acervo todos os exames")) html += option({ id: "all", name: ALL_SCOPE.name, detail: "ENADE e POSCOMP", available: true }, `${plural(TOTALS.questions, "questão", "questões")} · ${plural(TOTALS.editions, "prova", "provas")}`, current);
        const found = CATALOG.map((group) => ({
          ...group,
          items: group.items.filter((item) => matches(`${group.family} ${group.note} ${item.name} ${item.detail ?? ""}`)),
        }));
        for (const group of found) {
          const ready = group.items.filter((item) => item.track);
          if (!ready.length) continue;
          html += `<div class="sw-group" role="group" aria-label="${group.family}"><p class="sw-group-head"><strong>${group.family}</strong><span>${group.note}</span></p>`;
          html += ready.map((item) => option({ ...item, family: group.family, available: true }, itemMeta({ ...item, available: true }), current)).join("");
          html += `</div>`;
        }
        const soon = found.flatMap((group) => group.items.filter((item) => !item.track).map((item) => ({ ...item, family: group.family })));
        if (soon.length) {
          html += `<div class="sw-group sw-soon" role="group" aria-label="Em preparação"><p class="sw-group-head"><strong>Em preparação</strong><span>ainda sem questões no acervo</span></p>`;
          html += soon.map(soonOption).join("");
          html += `</div>`;
        }
        list.innerHTML = html || `<p class="sw-empty">Nenhum exame ou curso com “${escapeHtml(input.value)}”.</p>`;
        keys.selectFirst();
      };
      const keys = listKeys(input, list, (el) => {
        onPick(el.dataset.id);
        close();
      });
      input.addEventListener("input", render);
      render();
      input.focus();
    },
  });
  anchor.setAttribute("aria-expanded", "true");
}

/** Linha compacta de um curso ainda sem questões: aparece, mas não se escolhe. */
function soonOption(item) {
  return `
    <div class="sw-item is-off is-soon" role="option" id="sw-${item.id}" data-id="${item.id}" aria-selected="false" aria-disabled="true">
      <span class="sw-name">${item.family} ${escapeHtml(item.name)}${item.detail ? ` <small>${escapeHtml(item.detail)}</small>` : ""}</span>
    </div>`;
}

function option(item, meta, current) {
  const disabled = !item.available;
  return `
    <div class="sw-item ${disabled ? "is-off" : ""}" role="option" id="sw-${item.id}" data-id="${item.id}" aria-selected="false" ${disabled ? 'aria-disabled="true"' : ""} ${item.id === current ? 'aria-current="true"' : ""}>
      <span class="sw-name">${escapeHtml(item.name)}${item.detail ? `<small>${escapeHtml(item.detail)}</small>` : ""}</span>
      <span class="sw-meta">${meta}</span>
      ${item.id === current ? icon("check", "icon sw-check") : ""}
    </div>`;
}
