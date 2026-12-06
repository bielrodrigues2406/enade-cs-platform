// Página do ENEM: o mesmo modelo das páginas de curso (cadernos oficiais em leque
// que pousam na estante ao rolar), no estado em que o ENEM está hoje: as questões
// ainda não entraram, e cada capa abre o caderno oficial no site do Inep.
import { escapeHtml } from "./archive.js";
import { CoverFlight } from "./cover-flight.js";
import { ENEM_COLORS, ENEM_COLOR_EXAMPLE, ENEM_FACTS, ENEM_FAN, ENEM_SHELVES, ENEM_SOURCE, areaSpans, areasText, shelfMeta } from "./enem.js";
import { siteFooter, siteHeader } from "./landing.js";

/** @param {HTMLElement} root */
export function mountEnemPage(root) {
  root.innerHTML = template();
  const shelfSection = root.querySelector("#en-cadernos");
  const shelf = root.querySelector(".in-shelf .vt");
  const books = [...shelf.querySelectorAll(".vt-book")].map((el) => ({
    el,
    edition: { path: el.dataset.path },
    cover: el.querySelector(".vt-cover"),
    src: el.querySelector(".vt-cover img").getAttribute("src"),
  }));
  const flight = new CoverFlight({
    page: root.querySelector(".in"),
    pile: root.querySelector(".in-pile"),
    layer: root.querySelector(".in-flight"),
    shelf,
    target: shelfSection,
    books,
    fan: ENEM_FAN,
  });

  const behavior = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
  for (const button of root.querySelectorAll("[data-go]")) {
    const target = root.querySelector(`#en-${button.dataset.go}`);
    button.addEventListener("click", () => target.scrollIntoView({ behavior: behavior() }));
  }
  flight.start();
  return () => flight.destroy();
}

function template() {
  const { editions, first, last } = ENEM_FACTS;
  return `
  <div class="lp in en">
    ${siteHeader()}
    <main>
      <section class="in-hero" aria-labelledby="in-title">
        <div class="in-intro">
          <p class="in-kicker"><span>ENEM</span>Exame Nacional do Ensino Médio</p>
          <h1 id="in-title">Estude pelas provas que já caíram.</h1>
          <p class="in-lead">As ${editions} provas do ENEM, de ${first} a ${last}, questão por questão, com o gabarito oficial de cada cor de caderno. As de 2009 a 2025 entram primeiro. Até lá, cada capa abre o caderno oficial no site do Inep.</p>
          <div class="in-actions">
            <button type="button" class="btn btn-ink" data-go="cadernos">Ver os cadernos</button>
            <button type="button" class="btn" data-go="cores">Entender as cores</button>
          </div>
          <p class="in-terms">Grátis, sem anúncios, sem conta e com a fonte oficial em cada questão.</p>
        </div>
        <div class="in-stage">
          <button type="button" class="in-pile" data-go="cadernos" aria-label="Ver os cadernos do ENEM"></button>
          <p class="in-facts"><b>${editions}</b> edições · <b>${first}</b> a <b>${last}</b> · questões em preparação</p>
        </div>
      </section>

      <section class="in-ask" id="en-cadernos" aria-labelledby="en-cadernos-title">
        <div class="in-ask-head">
          <div>
            <h2 id="en-cadernos-title">Os cadernos</h2>
            <p class="lp-lead">Um caderno por dia de prova, sempre o azul. A divisão das áreas entre os dias mudou ao longo dos anos; cada estante mostra a de cada período, como está impressa nas capas.</p>
          </div>
          <p class="en-note"><strong>Questões em preparação.</strong> Por enquanto, cada capa abre o PDF oficial numa nova aba. Os gabaritos e os cadernos das outras cores estão na <a href="${escapeHtml(ENEM_SOURCE)}" target="_blank" rel="noopener">página de provas do Inep</a>.</p>
        </div>
        <div class="in-shelf"><div class="vt">${ENEM_SHELVES.map(shelfHtml).join("")}</div></div>
      </section>

      ${ENEM_COLORS.length ? colorsHtml() : ""}
    </main>
    ${siteFooter()}
    <div class="in-flight" aria-hidden="true"></div>
  </div>`;
}

function shelfHtml(shelf) {
  const spans = areaSpans(shelf.cadernos);
  return `
    <section class="vt-shelf" aria-labelledby="en-${shelf.id}">
      <header class="vt-head">
        <h2 id="en-${shelf.id}">${shelf.title}</h2>
        <p>${shelfMeta(shelf.cadernos)}</p>
        ${spans.length ? `<ul class="en-areas">${spans.map((s) => `<li><span>${s.from === s.to ? s.from : `${s.from}–${s.to}`}</span>${areasText(s.areas)}</li>`).join("")}</ul>` : ""}
      </header>
      <ol class="vt-row en-row">${shelf.cadernos.map((c) => `<li>${bookHtml(c)}</li>`).join("")}</ol>
    </section>`;
}

const dayLabel = (c) => (c.day ? `${c.day}º dia` : "prova única");

function bookHtml(c) {
  const what = `ENEM ${c.year}, ${dayLabel(c)}, caderno ${c.caderno ? `${c.caderno} ` : ""}${c.color.toLowerCase()}`;
  return `
    <a class="vt-book" href="${escapeHtml(c.prova)}" target="_blank" rel="noopener" data-path="${c.path}" aria-label="${what}: PDF oficial do Inep, abre em nova aba">
      <span class="vt-cover"><img src="${escapeHtml(c.cover)}" alt="" width="600" height="825" decoding="async"></span>
      <span class="vt-title"><strong>${c.year}</strong></span>
      <span class="vt-meta">PDF do Inep <span aria-hidden="true">↗</span></span>
    </a>`;
}

function colorsHtml() {
  const { year } = ENEM_COLORS[0];
  const pair = ENEM_COLORS.filter((c) => c.example);
  return `
      <section class="en-colors" id="en-cores" aria-labelledby="en-cores-title">
        <div class="en-colors-text">
          <h2 id="en-cores-title">Qualquer cor, a&nbsp;mesma prova.</h2>
          <p class="lp-lead">O ENEM sai em cadernos de cores diferentes. As questões são as mesmas, em outra ordem, e por isso cada cor tem o seu gabarito.</p>
          <ol class="en-swatches" aria-label="Cadernos do 1º dia do ENEM ${year}">
            ${ENEM_COLORS.map(swatchHtml).join("")}
          </ol>
          <p class="en-plan">Quando as questões entrarem, cada uma vai estar aqui uma vez só. Você informa a cor do seu caderno e o número da questão nele, e o Caderno abre a mesma questão, com o gabarito da sua cor.</p>
        </div>
        ${pair.length === 2 && ENEM_COLOR_EXAMPLE ? exampleHtml(pair, ENEM_COLOR_EXAMPLE) : ""}
      </section>`;
}

function swatchHtml(c) {
  return `
            <li>
              <a href="${escapeHtml(c.prova)}" target="_blank" rel="noopener" aria-label="Caderno ${c.caderno} ${c.color.toLowerCase()}, ENEM ${c.year}: PDF oficial do Inep, abre em nova aba">
                <img src="${escapeHtml(c.cover)}" alt="" width="600" height="825" decoding="async">
              </a>
              <span>${c.caderno} · ${c.color}</span>
            </li>`;
}

/** A mesma questão recortada dos dois cadernos, com o número de cada um. */
function exampleHtml([from, to], { year, day, compared, renumbered, opening }) {
  const count = renumbered === compared ? `as ${compared} questões` : `${renumbered} das ${compared} questões`;
  const clip = (c) => `
            <li>
              <p>Caderno ${c.caderno} · ${c.color} · <b>questão ${c.example.number}</b></p>
              <img src="${escapeHtml(c.example.image)}" alt="Questão ${c.example.number} do caderno ${c.color.toLowerCase()}: ${escapeHtml(opening)}" width="722" height="239" decoding="async">
            </li>`;
  return `
        <figure class="en-example">
          <ol class="en-clips">${clip(from)}${clip(to)}</ol>
          <figcaption>No ${day}º dia do ENEM ${year}, ${count} fora da língua estrangeira mudam de número do caderno ${from.color.toLowerCase()} para o ${to.color.toLowerCase()}. A ${from.example.number} de um é a ${to.example.number} do outro.</figcaption>
        </figure>`;
}
