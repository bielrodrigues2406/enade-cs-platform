// Vitrine de cadernos: uma capa por prova, em prateleiras por exame.
// A busca acende as capas que têm questões sobre o assunto e marca, na faixa
// abaixo de cada capa, onde elas estão no caderno.
import { EDITIONS, FAMILIES, degreeOf, editionShort, escapeHtml, plural } from "./archive.js";

export const SHELVES = [
  { track: "enade-computacao", title: "ENADE Computação" },
  { track: "poscomp", title: "POSCOMP Computação" },
];

// Capas oficiais: a página 1 de cada PDF. No POSCOMP 2026 a página 1 já é a
// questão 1 (o caderno não tem capa); ela entra assim mesmo, como está no PDF.
const OFFICIAL_COVERS = new Set([
  "enade-2005", "enade-2008", "enade-2011",
  "enade-2014-bacharelado", "enade-2014-licenciatura",
  "enade-2017-bacharelado", "enade-2017-licenciatura",
  "enade-2021-bacharelado", "enade-2021-licenciatura",
  "poscomp-2023", "poscomp-2024", "poscomp-2025", "poscomp-2026",
]);
/** Cadernos cuja página 1 não é capa: ficam fora da frente do leque. */
const PAGE_ONE_IS_QUESTION = new Set(["poscomp-2026"]);
export const hasCoverPage = (edition) => !PAGE_ONE_IS_QUESTION.has(coverKey(edition.path));

/** Endereço da página 1 do PDF oficial, renderizada a 600 px de largura. */
export const coverSrc = (edition) => `covers/${coverKey(edition.path)}.webp`;
const officialCover = (edition) => `<img src="${coverSrc(edition)}" alt="" width="600" height="800" decoding="async">`;

/** Capa desenhada: exame, ano e o mapa da prova, um quadrado por questão. */
const madeCover = (edition, degree, ticks) => `
  <span class="vt-made" data-track="${edition.track}">
    <span class="vt-made-family">${FAMILIES[edition.track].family}</span>
    <span class="vt-made-year">${edition.year}${degree ? `<small>${degree}</small>` : ""}</span>
    <span class="vt-made-map" aria-hidden="true">${ticks}</span>
  </span>`;

const coverKey = (path) => path.replace(/^\/enade\/computacao\//, "enade-").replace(/^\/poscomp\//, "poscomp-");

/** Atraso da onda que acende as faixas: da esquerda para a direita, capa a capa. */
const WAVE_BOOK_MS = 28;
const WAVE_TICK_MS = 3;

export class Vitrine {
  /**
   * @param {{ covers?: "official" | "made", tracks?: string[], linkShelves?: boolean }} options
   * `tracks` limita as prateleiras (página de um curso); `linkShelves` faz o título
   * da prateleira levar à página do curso.
   */
  constructor({ covers = "official", tracks = SHELVES.map((s) => s.track), linkShelves = false } = {}) {
    this.covers = covers;
    this.linkShelves = linkShelves;
    this.el = document.createElement("div");
    this.el.className = "vt";
    this.el.innerHTML = SHELVES.filter((shelf) => tracks.includes(shelf.track)).map((shelf) => this.renderShelf(shelf)).join("");
    this.shelves = [...this.el.querySelectorAll(".vt-shelf")];
    this.books = [...this.el.querySelectorAll(".vt-book")].map((el) => {
      const edition = EDITIONS.find((e) => e.path === el.dataset.path);
      return {
        el,
        edition,
        src: coverSrc(edition),
        cover: el.querySelector(".vt-cover"),
        ticks: [...el.querySelectorAll(".vt-tick")],
        meta: el.querySelector(".vt-meta"),
        badge: el.querySelector(".vt-badge"),
      };
    });
  }

  renderShelf({ track, title }) {
    const editions = EDITIONS.filter((e) => e.track === track).sort((a, b) => b.year - a.year || a.label.localeCompare(b.label));
    const years = editions.map((e) => e.year);
    let bookIndex = 0;
    return `
      <section class="vt-shelf" data-track="${track}" aria-labelledby="vt-${track}">
        <header class="vt-head">
          <h2 id="vt-${track}">${this.linkShelves ? `<a href="#/curso/${track}">${title}</a>` : title}</h2>
          <p>${plural(editions.length, "prova", "provas")}, ${Math.min(...years)}–${Math.max(...years)}, gabarito ${FAMILIES[track].of}</p>
          <p class="vt-none" hidden></p>
        </header>
        <ol class="vt-row">${editions.map((e) => `<li>${this.renderBook(e, bookIndex++)}</li>`).join("")}</ol>
      </section>`;
  }

  renderBook(edition, index) {
    const degree = degreeOf(edition.label);
    const total = edition.questions.length;
    const ticks = edition.questions.map((q, i) => `<i class="vt-tick" data-n="${q.n}" style="--d: ${index * WAVE_BOOK_MS + i * WAVE_TICK_MS}ms"></i>`).join("");
    const official = this.covers === "official" && OFFICIAL_COVERS.has(coverKey(edition.path));
    return `
      <a class="vt-book" href="#/prova${edition.path}/${edition.questions[0].n}" data-path="${edition.path}" aria-label="${editionShort(edition.label)}, ${plural(total, "questão", "questões")}">
        <span class="vt-cover">${official ? officialCover(edition) : madeCover(edition, degree, ticks)}<span class="vt-badge" aria-hidden="true"></span></span>
        <span class="vt-title"><strong>${edition.year}</strong>${degree ? `<span>${degree}</span>` : ""}</span>
        <span class="vt-meta">${plural(total, "questão", "questões")}</span>
        ${official ? `<span class="vt-print" style="--cols: ${total}" aria-hidden="true">${ticks}</span>` : ""}
      </a>`;
  }

  /** Acende as capas com resultado; `results` nulo volta ao estado de vitrine. */
  paint(results, query = "") {
    const hits = new Map();
    for (const q of results ?? []) {
      if (!hits.has(q.edition_path)) hits.set(q.edition_path, []);
      hits.get(q.edition_path).push(q.n);
    }
    this.el.classList.toggle("is-searching", Boolean(results));
    for (const book of this.books) {
      const found = hits.get(book.edition.path) ?? [];
      const total = book.edition.questions.length;
      book.el.classList.toggle("is-hit", Boolean(results) && found.length > 0);
      book.el.classList.toggle("is-miss", Boolean(results) && found.length === 0);
      for (const tick of book.ticks) tick.classList.toggle("on", found.includes(Number(tick.dataset.n)));
      book.badge.textContent = found.length ? String(found.length) : "";
      book.meta.innerHTML = !results
        ? plural(total, "questão", "questões")
        : found.length ? `<b>${found.length}</b> de ${total}` : `nenhuma de ${total}`;
      const first = found.length ? Math.min(...found) : book.edition.questions[0].n;
      book.el.href = `#/prova${book.edition.path}/${first}`;
      book.el.setAttribute("aria-label", `${editionShort(book.edition.label)}, ${results
        ? `${found.length ? plural(found.length, "questão", "questões") : "nenhuma questão"} sobre “${query}”`
        : plural(total, "questão", "questões")}`);
    }
    // Com várias prateleiras, a que não tem resultado vira uma linha em vez de capas
    // apagadas. Sozinha (página de um curso), ela fica: as capas são o caminho às provas.
    for (const shelf of this.shelves) {
      const empty = Boolean(results) && this.shelves.length > 1 && !shelf.querySelector(".vt-book.is-hit");
      const note = shelf.querySelector(".vt-none");
      shelf.classList.toggle("is-empty", empty);
      note.hidden = !empty;
      note.innerHTML = empty ? `Nenhuma questão sobre <strong>“${escapeHtml(query)}”</strong> aqui.` : "";
    }
  }

  /** Mostra só as prateleiras do escopo escolhido. */
  scope(scope) {
    for (const shelf of this.el.querySelectorAll(".vt-shelf")) shelf.hidden = scope !== "all" && shelf.dataset.track !== scope;
  }
}
