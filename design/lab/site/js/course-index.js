// "Todos os cursos": o sumário do acervo, por grande área. Curso com questões
// abre a página dele; os demais aparecem em preparação, sem link. Com muitos
// cursos, um filtro por nome, exame ou área fica acima das colunas.
import { TOTALS, escapeHtml, fold, plural } from "./archive.js";
import { CATALOG } from "./catalog.js";
import { EXPANSION_SIM } from "./expansion-sim.js";

/** Quantos cursos o sumário mostra antes de oferecer o filtro. */
const FILTER_FROM = 8;

/** Áreas na ordem do sumário; Computação primeiro porque é onde o acervo começou. */
function groups() {
  const computing = CATALOG.flatMap((group) => group.items.map((item) => ({ ...item, family: group.family })));
  const byArea = new Map([["Computação", computing.map(courseFromCatalog)]]);
  for (const course of EXPANSION_SIM) {
    const area = course.area.replace("Ciências ", "");
    if (!byArea.has(area)) byArea.set(area, []);
    byArea.get(area).push({ id: course.id, family: "ENADE", name: course.name, detail: course.detail, live: false, meta: inepMeta(course.inepYears), simulated: true });
  }
  return [...byArea].map(([area, courses]) => ({ area, courses }));
}

function courseFromCatalog(item) {
  if (!item.track) return { id: item.id, family: item.family, name: item.name, detail: item.detail, live: false, meta: "em preparação" };
  const t = TOTALS.byTrack[item.track];
  return { id: item.id, family: item.family, name: item.name, detail: item.detail, live: true, href: `#/curso/${item.track}`, meta: `${plural(t.editions, "prova", "provas")}, ${t.first}–${t.last}` };
}

const inepMeta = (years) => `${plural(years.length, "prova", "provas")} no Inep, ${Math.min(...years)}–${Math.max(...years)} · em preparação`;

export function courseIndexHtml() {
  const all = groups();
  const total = all.reduce((sum, g) => sum + g.courses.length, 0);
  const live = all.reduce((sum, g) => sum + g.courses.filter((c) => c.live).length, 0);
  return `
    <section class="ci" aria-labelledby="ci-title">
      <header class="ci-head">
        <div>
          <h2 id="ci-title">Todos os cursos</h2>
          <p>${plural(live, "curso já tem", "cursos já têm")} questões; os outros ${total - live} estão em preparação, com as provas que o Inep publicou.</p>
        </div>
        ${total > FILTER_FROM ? `<label class="ci-filter"><span class="sr-only">Filtrar cursos</span><input type="search" placeholder="Filtrar: enfermagem, POSCOMP, saúde…" autocomplete="off" spellcheck="false"></label>` : ""}
      </header>
      <p class="ci-lab">Laboratório: as 17 áreas do ENADE 2027 entram aqui como simulação da expansão, com os dados do dossiê PAN-ENADE1.</p>
      <div class="ci-cols">${all.map(groupHtml).join("")}</div>
      <p class="ci-empty" hidden></p>
    </section>`;
}

function groupHtml({ area, courses }) {
  return `
    <section class="ci-group" data-area="${escapeHtml(area)}">
      <h3>${escapeHtml(area)}</h3>
      <ul>${courses.map((c) => itemHtml(c, area)).join("")}</ul>
    </section>`;
}

function itemHtml(course, area) {
  const words = fold(`${course.family} ${course.name} ${course.detail ?? ""} ${area}`);
  const label = `<span class="ci-name"><small>${course.family}</small>${escapeHtml(course.name)}${course.detail ? `<em>${escapeHtml(course.detail)}</em>` : ""}</span><span class="ci-meta">${course.meta}</span>`;
  return course.live
    ? `<li class="ci-item is-live" data-words="${words}"><a href="${course.href}">${label}</a></li>`
    : `<li class="ci-item" data-words="${words}">${label}</li>`;
}

/** Liga o filtro do sumário. */
export function connectCourseIndex(root) {
  const input = root.querySelector(".ci-filter input");
  if (!input) return;
  // Cada palavra digitada casa com o começo de uma palavra do curso ("enf" acha
  // Enfermagem; "astronomia" não acha Gastronomia).
  const items = [...root.querySelectorAll(".ci-item")].map((el) => ({ el, words: el.dataset.words.split(/\s+/) }));
  const groupsEl = [...root.querySelectorAll(".ci-group")];
  const empty = root.querySelector(".ci-empty");
  input.addEventListener("input", () => {
    const typed = fold(input.value.trim()).split(/\s+/).filter(Boolean);
    for (const item of items) item.el.hidden = !typed.every((w) => item.words.some((word) => word.startsWith(w)));
    for (const group of groupsEl) group.hidden = !group.querySelector(".ci-item:not([hidden])");
    const none = items.every((item) => item.el.hidden);
    empty.hidden = !none;
    empty.textContent = none ? `Nenhum curso com “${input.value.trim()}”.` : "";
  });
}
