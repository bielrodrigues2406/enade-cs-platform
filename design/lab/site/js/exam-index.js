// "Todas as provas": o sumário do acervo, por exame. Cada exame é uma linha, com o
// nome à esquerda e os cursos à direita (o ENADE, agrupado por grande área). Curso
// com página vira link; o que ainda não tem questões diz "em preparação". Um filtro
// por exame, curso ou área fica acima das linhas.
import { TOTALS, escapeHtml, fold, plural } from "./archive.js";
import { CATALOG } from "./catalog.js";
import { ENEM_FACTS } from "./enem.js";
import { EXPANSION_SIM } from "./expansion-sim.js";

/**
 * @typedef {{ id: string, family: string, name: string, detail?: string, meta: string,
 *   href?: string, live: boolean, title?: string }} IndexItem
 * `live` marca o curso que já tem questões; `href` existe quando há página, mesmo sem questões (ENEM).
 * @typedef {{ area?: string, items: IndexItem[] }} IndexGroup
 * @typedef {{ family: string, name: string, by: string, groups: IndexGroup[], note?: string }} IndexExam
 */

const notes = Object.fromEntries(CATALOG.map((group) => [group.family, group]));

/** Exames na ordem do sumário: o ENEM primeiro, pelo público; depois o ENADE, o POSCOMP e a PND. */
function exams() {
  return [
    { family: "ENEM", name: "Exame Nacional do Ensino Médio", by: "Inep", groups: [{ items: enemItems() }] },
    {
      family: "ENADE",
      name: "Exame Nacional de Desempenho dos Estudantes",
      by: "Inep",
      groups: enadeGroups(),
      note: "Laboratório: as 17 áreas do ENADE 2027 entram aqui como simulação da expansão, com os dados do dossiê PAN-ENADE1.",
    },
    { family: "POSCOMP", name: "Exame Nacional para Ingresso na Pós-Graduação em Computação", by: "SBC", groups: [{ items: catalogItems("POSCOMP") }] },
    { family: "PND", name: "Prova Nacional Docente", by: "Inep", groups: [{ items: [...catalogItems("PND"), otherTeachingDegrees()] }] },
  ];
}

/**
 * A página dos cadernos e as quatro áreas objetivas, que entram uma a uma (ADR-020, D26).
 * @returns {IndexItem[]}
 */
function enemItems() {
  const { editions, first, last } = ENEM_FACTS;
  const areas = ["Linguagens", "Ciências Humanas", "Ciências da Natureza", "Matemática"];
  return [
    { id: "enem", family: "ENEM", name: "Cadernos oficiais", detail: `${first}–${last}`, href: "#/enem", live: false, meta: `${plural(editions, "edição", "edições")}, com o PDF do Inep` },
    ...areas.map((area) => ({ id: `enem-${fold(area).replaceAll(" ", "-")}`, family: "ENEM", name: area, live: false, meta: "questões em preparação" })),
  ];
}

/** Computação primeiro, porque é onde o acervo começou; depois as áreas da simulação. */
function enadeGroups() {
  const byArea = new Map([["Computação", catalogItems("ENADE")]]);
  for (const course of EXPANSION_SIM) {
    const area = course.area.replace("Ciências ", "");
    if (!byArea.has(area)) byArea.set(area, []);
    byArea.get(area).push({ id: course.id, family: "ENADE", name: course.name, detail: course.detail, live: false, meta: inepMeta(course.inepYears) });
  }
  return [...byArea].map(([area, items]) => ({ area, items }));
}

/** @returns {IndexItem[]} */
function catalogItems(family) {
  return notes[family].items.map((item) => {
    if (!item.track) return { id: item.id, family, name: item.name, detail: item.detail, live: false, meta: "em preparação" };
    const t = TOTALS.byTrack[item.track];
    return { id: item.id, family, name: item.name, detail: item.detail, title: item.title, live: true, href: `#/curso/${item.track}`, meta: `${plural(t.editions, "prova", "provas")}, ${t.first}–${t.last}` };
  });
}

/** As demais licenciaturas da PND (ADR-020, D25); o inventário por licenciatura é a tarefa PND-LIC1. */
function otherTeachingDegrees() {
  return { id: "pnd-licenciaturas", family: "PND", name: "Pedagogia e as demais licenciaturas", live: false, meta: "em preparação" };
}

const inepMeta = (years) => `${plural(years.length, "prova", "provas")} no Inep, ${Math.min(...years)}–${Math.max(...years)} · em preparação`;

/** "ENADE Computação e POSCOMP". */
const joinNames = (names) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} e ${names.at(-1)}` : names[0] ?? "");

export function examIndexHtml() {
  const all = exams();
  const items = all.flatMap((exam) => exam.groups.flatMap((group) => group.items));
  const live = items.filter((item) => item.live).map((item) => item.title);
  return `
    <section class="ix" id="provas-todas" aria-labelledby="ix-title">
      <header class="ix-head">
        <div>
          <h2 id="ix-title">Todas as provas</h2>
          <p>${joinNames(live)} já ${live.length === 1 ? "tem" : "têm"} questões. Os demais estão em preparação, com as provas oficiais já publicadas.</p>
        </div>
        <label class="ix-filter"><span class="sr-only">Filtrar exames e cursos</span><input type="search" placeholder="Filtrar: ENEM, enfermagem, licenciatura…" autocomplete="off" spellcheck="false"></label>
      </header>
      <div class="ix-exams">${all.map(examHtml).join("")}</div>
      <p class="ix-empty" hidden></p>
    </section>`;
}

/** @param {IndexExam} exam */
function examHtml(exam) {
  const id = `ix-${fold(exam.family)}`;
  return `
    <section class="ix-exam" aria-labelledby="${id}">
      <header class="ix-id">
        <h3 id="${id}">${exam.family}</h3>
        <p>${exam.name}<span>${exam.by}</span></p>
      </header>
      <div class="ix-body">
        ${exam.note ? `<p class="ix-lab">${escapeHtml(exam.note)}</p>` : ""}
        <div class="ix-groups${exam.groups.length > 1 ? " is-areas" : ""}">${exam.groups.map((group) => groupHtml(group, exam)).join("")}</div>
      </div>
    </section>`;
}

function groupHtml(group, exam) {
  return `
          <section class="ix-group"${group.area ? ` aria-label="${escapeHtml(group.area)}"` : ""}>
            ${group.area ? `<h4>${escapeHtml(group.area)}</h4>` : ""}
            <ul>${group.items.map((item) => itemHtml(item, `${exam.family} ${exam.name} ${group.area ?? ""}`)).join("")}</ul>
          </section>`;
}

/** @param {IndexItem} item */
function itemHtml(item, context) {
  const words = fold(`${context} ${item.name} ${item.detail ?? ""}`);
  const label = `<span class="ix-name">${escapeHtml(item.name)}${item.detail ? `<em>${escapeHtml(item.detail)}</em>` : ""}</span><span class="ix-meta">${item.meta}</span>`;
  const state = [item.href ? "has-page" : "", item.live ? "is-live" : ""].filter(Boolean).join(" ");
  return `<li class="ix-item${state ? ` ${state}` : ""}" data-words="${words}">${item.href ? `<a href="${item.href}">${label}</a>` : label}</li>`;
}

/** Liga o filtro: cada palavra digitada casa com o começo de uma palavra do item, do exame ou da área. */
export function connectExamIndex(root) {
  const input = root.querySelector(".ix-filter input");
  if (!input) return;
  // "enf" acha Enfermagem; "astronomia" não acha Gastronomia.
  const items = [...root.querySelectorAll(".ix-item")].map((el) => ({ el, words: el.dataset.words.split(/\s+/) }));
  const groups = [...root.querySelectorAll(".ix-group")];
  const examsEl = [...root.querySelectorAll(".ix-exam")];
  const notesEl = [...root.querySelectorAll(".ix-lab")];
  const empty = root.querySelector(".ix-empty");
  input.addEventListener("input", () => {
    const typed = fold(input.value.trim()).split(/\s+/).filter(Boolean);
    for (const item of items) item.el.hidden = !typed.every((w) => item.words.some((word) => word.startsWith(w)));
    for (const group of groups) group.hidden = !group.querySelector(".ix-item:not([hidden])");
    for (const exam of examsEl) exam.hidden = !exam.querySelector(".ix-group:not([hidden])");
    for (const note of notesEl) note.hidden = typed.length > 0;
    const none = items.every((item) => item.el.hidden);
    empty.hidden = !none;
    empty.textContent = none ? `Nada com “${input.value.trim()}”.` : "";
  });
}
