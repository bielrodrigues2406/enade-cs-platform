import { EXAM_FAMILIES, type ExamFamilyId } from "./exam-families.js";
import { SITE_NAME, escapeMarkup as e, pageTitles, type PageHead, type ServerPage } from "./page-head.js";
import type { PublicEdition, PublicTrack } from "./public-catalog.js";
import type { PublicPageMatch, PublicQuestion } from "./public-pages.js";
import type { Track } from "./track-catalog.js";

// HTML que o servidor entrega nas páginas públicas de trilha, edição e questão
// (ADR-019): cabeçalho, BreadcrumbList e uma prévia legível sem JavaScript. A
// web mostra o mesmo conteúdo e troca a prévia pela versão interativa. Os
// estilos da prévia ficam em apps/web/src/page-preview.css. Todo texto que vem
// do banco passa por `e` (escape) antes de entrar no HTML.

/** `name` vai nos dados estruturados; `label`, se houver, é o texto mais curto do caminho visível. */
type Crumb = { name: string; path: string; label?: string };

/** Crédito da prova na página; o POSCOMP credita também a Fundatec (ADR-017). */
const PAGE_CREDIT: Record<ExamFamilyId, string> = { ENADE: "Inep", PND: "Inep", POSCOMP: "SBC e Fundatec" };
const INDEPENDENCE = "Projeto educacional independente, sem vínculo institucional com Inep, MEC, SBC ou Fundatec.";
const RIGHTS_EMAIL = "direitos@cadernocc.com.br";
const DESCRIPTION_LENGTH = 155;
/** Trecho do enunciado na lista da edição, aqui e na web (campo excerpt da API). */
export const LIST_EXCERPT_LENGTH = 110;

/** Enunciado sem as linhas de marcador de bloco de código (```c) e de figura ([figura]). */
export function withoutMarkers(text: string): string {
  return text.replace(/^```[a-z]*$|^\[figura\]$/gm, "");
}

/** Texto em uma linha, sem marcadores de código e de figura, com até `max` caracteres e sem cortar palavra. */
export function summary(text: string, max = DESCRIPTION_LENGTH): string {
  const line = withoutMarkers(text).replace(/\s+/g, " ").trim();
  if (line.length <= max) return line;
  // O último espaço dentro do limite fecha a última palavra inteira; uma palavra enorme é cortada.
  const room = line.slice(0, max);
  const space = room.lastIndexOf(" ");
  const kept = space > max / 2 ? room.slice(0, space) : room.slice(0, max - 1);
  return `${kept.replace(/[\s,.;:]+$/, "")}…`;
}

function breadcrumbList(crumbs: Crumb[], origin: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem", position: index + 1, name: crumb.name, item: origin + crumb.path,
    })),
  };
}

function trail(crumbs: Crumb[]): string {
  const items = crumbs.map((crumb, index) => index === crumbs.length - 1
    ? `<li aria-current="page">${e(crumb.label ?? crumb.name)}</li>`
    : `<li><a href="${e(crumb.path)}">${e(crumb.label ?? crumb.name)}</a></li>`);
  return `<nav class="pp-trail" aria-label="Você está em"><ol>${items.join("")}</ol></nav>`;
}

function preview(familyId: ExamFamilyId, crumbs: Crumb[], body: string): string {
  return `<div id="page-preview" class="page-preview" data-exam="${e(EXAM_FAMILIES[familyId].slug)}">`
    + `${trail(crumbs)}<article class="pp-sheet">${body}</article></div>`;
}

function kicker(familyId: ExamFamilyId): string {
  return `<p class="pp-kicker">${e(EXAM_FAMILIES[familyId].fullName)} · ${e(PAGE_CREDIT[familyId])}</p>`;
}

const colophon = `<p class="pp-colophon">${INDEPENDENCE} Ajuste de crédito ou retirada: `
  + `<a href="mailto:${RIGHTS_EMAIL}">${RIGHTS_EMAIL}</a>.</p>`;

/** No JSON-LD o nome do site; na página, "Início", como na aplicação. */
const siteCrumb: Crumb = { name: SITE_NAME, label: "Início", path: "/" };
const trackCrumb = (track: { name: string; path: string }): Crumb => ({ name: track.name, path: track.path });
const editionCrumb = (edition: PublicEdition): Crumb => ({ name: edition.label, label: edition.shortLabel, path: edition.path });
const questionCount = (count: number) => `${count} ${count === 1 ? "questão objetiva" : "questões objetivas"}`;

/** Página da trilha: cabeçalho (ADR-018) e a lista das edições com página pública. */
export function trackPage(track: Track, publicTrack: PublicTrack | undefined, origin: string): ServerPage {
  const crumbs = [siteCrumb, trackCrumb(track)];
  const editions = publicTrack?.editions ?? [];
  const list = editions.length
    ? `<h2>Provas com questões publicadas</h2><ol class="pp-ledger">${editions.map((edition) =>
      `<li><a href="${e(edition.path)}">${e(edition.label)}</a> <span class="pp-note">${questionCount(edition.questions.length)}</span></li>`).join("")}</ol>`
    : "";
  const head: PageHead = {
    title: pageTitles.track(track.name),
    description: track.description,
    url: origin + track.path,
    structuredData: breadcrumbList(crumbs, origin),
  };
  const body = `<header class="pp-head">${kicker(track.family.id)}<h1>${e(track.name)}</h1>`
    + `<p class="pp-lede">${e(track.description)}</p></header>${list}${colophon}`;
  return { head, preview: preview(track.family.id, crumbs, body) };
}

/**
 * Mesmo rótulo da web (keyLabel em public-pages.ts da web): o gabarito é o
 * único publicado (D10) ou definitivo, declarado ou conferido antes de D10.
 */
function keyLabel(edition: PublicEdition): string {
  return edition.answerKey.finality === "ONLY_PUBLISHED" ? "Gabarito publicado" : "Gabarito definitivo";
}

/** Página da edição: a prova, os PDFs oficiais e a lista numerada das questões. */
export function editionPage(match: Extract<PublicPageMatch, { kind: "edition" }>, origin: string): ServerPage {
  const { track, edition } = match;
  const crumbs = [siteCrumb, trackCrumb(track), editionCrumb(edition)];
  const count = questionCount(edition.questions.length);
  const rows = edition.questions.map((question) =>
    `<li><a href="${e(question.path)}"><span class="pp-number">Questão ${question.number}</span> `
    + `<span class="pp-topic">${e(question.topic)}</span></a> `
    + `<span class="pp-note">${e(summary(question.excerpt, LIST_EXCERPT_LENGTH))}</span></li>`);
  const head: PageHead = {
    title: pageTitles.edition(edition.label),
    description: `${count} da prova ${edition.label}, com o gabarito oficial (${PAGE_CREDIT[edition.familyId]}) e a página de origem no PDF.`,
    url: origin + edition.path,
    structuredData: breadcrumbList(crumbs, origin),
  };
  const body = `<header class="pp-head">${kicker(edition.familyId)}<h1>${e(edition.label)}</h1>`
    + `<p class="pp-lede">${count} da prova oficial, cada uma com o gabarito e a página de origem no PDF.</p>`
    + `<p class="pp-links"><a href="${e(edition.exam.url)}">Prova oficial (PDF)</a> · `
    + `<a href="${e(edition.answerKey.url)}">${keyLabel(edition)} (PDF)</a></p></header>`
    + `<ol class="pp-ledger">${rows.join("")}</ol>${colophon}`;
  return { head, preview: preview(edition.familyId, crumbs, body) };
}

/** Enunciado como a web o mostra (promptBlocks em question-content.component.ts): trechos entre ``` são código. */
export function promptHtml(prompt: string): string {
  return prompt.split(/^```[a-z]*\n?/m).map((part, index) => {
    const text = part.replace(/^\[figura\]$/gm, "").replace(/^\n+|\n+$/g, "");
    if (!text.trim()) return "";
    return index % 2 ? `<pre class="pp-code"><code>${e(text)}</code></pre>` : `<p class="pp-prompt">${e(text)}</p>`;
  }).join("");
}

function optionsHtml(question: PublicQuestion): string {
  return `<ol class="pp-options">${question.options.map((option) =>
    `<li><span class="pp-letter">${option.letter}</span> ${e(option.text)}</li>`).join("")}</ol>`;
}

function statementHtml(question: PublicQuestion): string {
  if (question.presentation !== "IMAGE" || !question.images.length) return promptHtml(question.prompt) + optionsHtml(question);
  const parts = question.images.length;
  const images = question.images.map((image, index) =>
    `<img src="${e(image.url)}" width="${image.width}" height="${image.height}" `
    + `alt="Questão ${question.ref.number} da prova ${e(question.edition.label)}${parts > 1 ? `, parte ${index + 1} de ${parts}` : ""}, `
    + `recortada da página ${image.page} do PDF oficial. O texto está transcrito abaixo."${index ? ' loading="lazy"' : ""} />`).join("");
  return `<figure class="pp-figure">${images}<figcaption>Recorte da prova original.</figcaption></figure>`
    + `<details class="pp-transcription" open><summary>Transcrição do enunciado</summary>`
    + `${promptHtml(question.prompt)}${optionsHtml(question)}</details>`;
}

/** Resposta oficial atrás de "ver" (ADR-019, decisão a). A explicação nunca entra aqui. */
function answerHtml(question: PublicQuestion): string {
  const { answerKey } = question.edition;
  const note = answerKey.finality === "ONLY_PUBLISHED"
    ? '<p class="pp-note">Este gabarito não foi indicado como definitivo; é o único publicado para a edição.</p>'
    : "";
  return `<details class="pp-key"><summary>Ver o gabarito oficial</summary>`
    + `<p>Alternativa <strong>${question.answer.letter}</strong>. ${keyLabel(question.edition)}: `
    + `<a href="${e(answerKey.url)}">${e(answerKey.title)}</a>, página ${question.keyPage}.</p>${note}</details>`;
}

/** Mesma ressalva da web: a transcrição conferida por agentes não teve revisão humana. */
function transcriptionNote(question: PublicQuestion): string {
  return question.reviewOrigin === "ASSISTED"
    ? "Transcrição automatizada do PDF oficial, conferida por agentes, sem revisão humana. Em caso de diferença, vale o PDF."
    : "Transcrição do PDF oficial. Em caso de diferença, vale o PDF.";
}

function pagerHtml(question: PublicQuestion): string {
  const { previous, next, edition } = question;
  return `<nav class="pp-pager" aria-label="Questões desta prova">`
    + (previous ? `<a rel="prev" href="${e(previous.path)}">← Questão ${previous.number}</a>` : "")
    + `<a href="${e(edition.path)}">Todas as ${edition.questions.length} questões</a>`
    + (next ? `<a rel="next" href="${e(next.path)}">Questão ${next.number} →</a>` : "")
    + "</nav>";
}

/** Página da questão: enunciado, alternativas, gabarito em <details>, crédito e navegação. */
export function questionPage(question: PublicQuestion, origin: string): ServerPage {
  const { edition, ref } = question;
  const crumbs = [siteCrumb, trackCrumb(question.track), editionCrumb(edition), { name: `Questão ${ref.number}`, path: ref.path }];
  const head: PageHead = {
    title: pageTitles.question(edition.label, ref.number),
    description: summary(question.prompt)
      || `Questão ${ref.number} da prova ${edition.label}, com o gabarito oficial e o recorte do PDF.`,
    url: origin + ref.canonicalPath,
    structuredData: breadcrumbList(crumbs, origin),
  };
  const body = `<header class="pp-head">${kicker(edition.familyId)}<h1>${e(edition.label)} · Questão ${ref.number}</h1>`
    + `<p class="pp-meta">${e(ref.topic)}</p></header>`
    + statementHtml(question) + answerHtml(question)
    + `<p class="pp-credit">Questão ${ref.number} da prova <a href="${e(edition.exam.url)}">${e(edition.exam.title)}</a>, `
    + `página ${question.sourcePage}. Crédito: ${e(PAGE_CREDIT[edition.familyId])}. ${transcriptionNote(question)}</p>`
    + pagerHtml(question) + colophon;
  return { head, preview: preview(edition.familyId, crumbs, body) };
}

/** Endereço abaixo de uma trilha disponível que não é página: 404 fora do índice. */
export function missingPage(path: string, origin: string): ServerPage {
  return {
    status: 404,
    head: {
      title: pageTitles.missing,
      description: "Este endereço não corresponde a uma prova ou questão publicada.",
      url: origin + path,
      noindex: true,
    },
  };
}
