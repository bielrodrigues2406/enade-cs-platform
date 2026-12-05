// Página de apresentação: a dobra diz o que é o Caderno, com os cadernos oficiais
// em leque. Ao rolar, as capas pousam na estante, logo abaixo da busca
// "Isso já caiu?", e cada capa abre a prova.
//
// A mesma página serve ao acervo inteiro (`track` nulo, a página inicial) e a cada
// curso (`#/curso/<trilha>`): no curso, o leque, a estante e a busca são só dele.
// A página inicial termina no sumário de todos os cursos.
import { EDITIONS, FAMILIES, TOTALS, plural } from "./archive.js";
import { itemByTrack } from "./catalog.js";
import { connectCourseIndex, courseIndexHtml } from "./course-index.js";
import { CoverFlight } from "./cover-flight.js";
import { closingSection, siteFooter, siteHeader } from "./landing.js";
import { askFields, connectAsk } from "./landing-vitrine.js";
import { openProvaFromCover } from "./open-prova.js";
import { Vitrine, hasCoverPage } from "./vitrine.js";

/** Leque da página inicial, escolhido a dedo: os dois exames e as capas de cor mais marcada. */
const HOME_FAN = [
  "/enade/computacao/2021-bacharelado",
  "/enade/computacao/2017-bacharelado",
  "/poscomp/2025",
  "/enade/computacao/2014-bacharelado",
  "/enade/computacao/2005",
];
const HOME_HASH = "#/variacao/apresentacao";

/** Endereço da página de um escopo da busca, com o assunto digitado. */
const scopeHash = (scope, query) => {
  const base = scope === "all" ? HOME_HASH : `#/curso/${scope}`;
  return query.trim() ? `${base}?q=${encodeURIComponent(query.trim())}` : base;
};

/**
 * @param {HTMLElement} root
 * @param {{ track?: string | null, query?: string }} options
 * `query` abre a página na busca, já preenchida (quem trocou de curso pela busca).
 */
export function mountIntroLanding(root, { track = null, query = "" } = {}) {
  const page = track ? coursePage(track) : homePage();
  root.innerHTML = template(page);
  const ask = root.querySelector(".in-ask");
  const vitrine = new Vitrine({ covers: "official", tracks: page.tracks, linkShelves: !track });
  root.querySelector(".in-shelf").prepend(vitrine.el);

  const flight = new CoverFlight({
    page: root.querySelector(".in"),
    pile: root.querySelector(".in-pile"),
    layer: root.querySelector(".in-flight"),
    shelf: vitrine.el,
    target: ask,
    books: vitrine.books,
    fan: page.fan,
  });
  const stopAsk = connectAsk(root, vitrine, {
    query,
    scope: track ?? "all",
    // Na página do curso, escolher outro escopo leva à página dele (ou à inicial),
    // na busca e com o mesmo assunto.
    pickScope: track ? (id, typed) => { location.hash = scopeHash(id, typed); } : null,
    onLayout: flight.invalidate,
  });
  connectCourseIndex(root);

  const behavior = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
  for (const button of root.querySelectorAll('[data-go="provas"]')) {
    button.addEventListener("click", () => ask.scrollIntoView({ behavior: behavior() }));
  }
  root.querySelector('[data-go="busca"]').addEventListener("click", () => {
    ask.scrollIntoView({ behavior: behavior() });
    root.querySelector("#ask").focus({ preventScroll: true });
  });
  vitrine.el.addEventListener("click", (event) => {
    const link = event.target.closest(".vt-book");
    if (link) openProvaFromCover(event, link);
  });

  flight.start();
  if (query) {
    ask.scrollIntoView();
    root.querySelector("#ask").focus({ preventScroll: true });
  }
  return () => { stopAsk(); flight.destroy(); };
}

/** Textos e escolhas da página inicial: o acervo inteiro. */
function homePage() {
  const years = EDITIONS.map((e) => e.year);
  return {
    tracks: Object.keys(FAMILIES),
    fan: HOME_FAN,
    kicker: "",
    lead: "As provas oficiais do ENADE Computação e do POSCOMP, questão por questão, com o gabarito da banca. Resolva no navegador, confira cada resposta e volte ao que errou.",
    facts: { editions: TOTALS.editions, questions: TOTALS.questions, first: Math.min(...years), last: Math.max(...years) },
    askLead: "Busque um assunto. As provas onde ele caiu se acendem, com o número de questões.",
    index: courseIndexHtml(),
  };
}

/** Textos e escolhas da página de um curso, tirados do catálogo e do acervo. */
function coursePage(track) {
  const item = itemByTrack(track);
  const t = TOTALS.byTrack[track];
  const { family, of } = FAMILIES[track];
  return {
    tracks: [track],
    fan: fanFor(track),
    kicker: `<p class="in-kicker"><span>${family}</span>${item.name}${item.detail ? ` · ${item.detail}` : ""}</p>`,
    lead: `As ${plural(t.editions, "prova oficial", "provas oficiais")} do ${item.title}, de ${t.first} a ${t.last}, questão por questão, com o gabarito ${of}. Resolva no navegador, confira cada resposta e volte ao que errou.`,
    facts: { editions: t.editions, questions: t.questions, first: t.first, last: t.last },
    askLead: `Busque um assunto. As provas do ${item.title} onde ele caiu se acendem.`,
    index: "",
  };
}

/** Leque de um curso: as edições mais recentes que têm capa, em número ímpar (até cinco). */
function fanFor(track) {
  const editions = EDITIONS
    .filter((e) => e.track === track && hasCoverPage(e))
    .sort((a, b) => b.year - a.year || a.label.localeCompare(b.label));
  const count = Math.min(5, editions.length % 2 ? editions.length : editions.length - 1);
  return editions.slice(0, count).map((e) => e.path);
}

function template(page) {
  const { facts } = page;
  return `
  <div class="lp in">
    ${siteHeader()}
    <main>
      <section class="in-hero" aria-labelledby="in-title">
        <div class="in-intro">
          ${page.kicker}
          <h1 id="in-title">Estude pelas provas que já caíram.</h1>
          <p class="in-lead">${page.lead}</p>
          <div class="in-actions">
            <button type="button" class="btn btn-ink" data-go="provas">Escolher uma prova</button>
            <button type="button" class="btn" data-go="busca">Buscar um assunto</button>
          </div>
          <p class="in-terms">Grátis, sem anúncios e com a fonte oficial em cada questão.</p>
        </div>
        <div class="in-stage">
          <button type="button" class="in-pile" data-go="provas" aria-label="Ver as ${facts.editions} provas"></button>
          <p class="in-facts"><b>${facts.editions}</b> cadernos oficiais · <b>${facts.questions}</b> questões · ${facts.first} a ${facts.last}</p>
        </div>
      </section>

      <section class="in-ask" aria-labelledby="in-ask-title">
        <div class="in-ask-head">
          <div>
            <h2 id="in-ask-title">Isso já caiu?</h2>
            <p class="lp-lead">${page.askLead}</p>
          </div>
          <div class="vl-ask">${askFields()}</div>
        </div>
        <div class="in-shelf"></div>
      </section>

      ${page.index}
      ${closingSection()}
    </main>
    ${siteFooter()}
    <div class="in-flight" aria-hidden="true"></div>
  </div>`;
}
