import type { CoverImage, ExamCover } from "./exam-covers.js";
import { escapeMarkup as e } from "./page-head.js";
import type { PublicEdition } from "./public-catalog.js";
import { programList } from "./study-program.js";

// Partes da prévia do servidor que mostram provas: a lista de cursos de uma
// trilha, a estante de edições e o mapa de questões. A web desenha as mesmas
// partes (program-shelf, cover-shelf e public-edition); os estilos daqui ficam
// em apps/web/src/page-preview.css.

/** Capa de cada prova pelo SHA-256 do PDF, como em CoverStore.byExam. */
export type CoversByExam = ReadonlyMap<string, ExamCover>;

const questionCount = (count: number) => `${count} ${count === 1 ? "questão objetiva" : "questões objetivas"}`;

function coverOf(edition: PublicEdition, covers: CoversByExam): CoverImage | null {
  return covers.get(edition.examSha256)?.images[0] ?? null;
}

/** Decorativa: o título ao lado já diz qual é a prova. Quem chama define a carga da imagem. */
export function coverHtml(edition: PublicEdition, covers: CoversByExam, lazy = false): string {
  const image = coverOf(edition, covers);
  if (!image) return "";
  return `<img class="pp-cover" src="${e(image.url)}" width="${image.width}" height="${image.height}" alt=""${lazy ? ' loading="lazy"' : ""} />`;
}

function yearLink(edition: PublicEdition): string {
  return `<a href="${e(edition.path)}" aria-label="${e(edition.label)}, ${questionCount(edition.questions.length)}">${edition.year}</a>`;
}

function courseRow(name: string, detail: string | null, editions: PublicEdition[], covers: CoversByExam): string {
  return `<li>${coverHtml(editions[0], covers, true)}<h2>${e(name)}${detail ? ` <small>${e(detail)}</small>` : ""}</h2>`
    + `<p class="pp-years">${editions.map(yearLink).join(" ")}</p></li>`;
}

/** Uma linha por curso, com um link por ano. Os cadernos divididos entre cursos fecham a lista. */
function courseList(editions: readonly PublicEdition[], covers: CoversByExam): string | null {
  const programs = programList(editions);
  if (programs.length < 2) return null;
  const byPath = new Map(editions.map((edition) => [edition.path, edition]));
  const rows = programs.map((program) =>
    courseRow(program.name, program.degree, program.paths.flatMap((path) => byPath.get(path) ?? []), covers));
  const owned = new Set(programs.flatMap((program) => program.paths));
  const common = editions.filter((edition) => !owned.has(edition.path));
  if (common.length) rows.push(courseRow("Cadernos comuns", "Uma prova para vários cursos", common, covers));
  return `<ul class="pp-ledger pp-courses">${rows.join("")}</ul>`;
}

/** Trilha sem divisão por curso: as capas lado a lado, da mais recente para a mais antiga. */
function editionShelf(editions: readonly PublicEdition[], covers: CoversByExam): string {
  const books = editions.map((edition) =>
    `<li><a href="${e(edition.path)}" aria-label="${e(edition.label)}, ${questionCount(edition.questions.length)}">`
    + `${coverHtml(edition, covers)}<strong>${edition.year}</strong> `
    + `<span>${edition.questions.length} questões</span></a></li>`);
  return `<ol class="pp-ledger pp-books">${books.join("")}</ol>`;
}

export type TrackExams = { byCourse: boolean; html: string };

/** Provas de uma trilha: por curso quando ela reúne mais de um, em estante quando não. */
export function trackExams(editions: readonly PublicEdition[], covers: CoversByExam): TrackExams {
  const courses = courseList(editions, covers);
  return courses ? { byCourse: true, html: courses }
    : { byCourse: false, html: editions.length ? editionShelf(editions, covers) : "" };
}

/** Mapa da prova: a numeração vem do caderno, e uma lacuna fica visível, sem link. */
export function questionMap(edition: PublicEdition): string {
  const published = new Map(edition.questions.map((question) => [question.number, question]));
  const last = Math.max(edition.questionCount ?? 0, ...published.keys());
  const slots = Array.from({ length: last }, (_, index) => {
    const number = index + 1;
    const label = String(number).padStart(2, "0");
    const question = published.get(number);
    return question
      ? `<li><a href="${e(question.path)}" aria-label="Questão ${number}, ${e(question.topic)}">${label}</a></li>`
      : `<li><span><span class="visually-hidden">Questão </span>${label}<span class="visually-hidden"> indisponível</span></span></li>`;
  });
  return `<nav class="pp-index" aria-labelledby="pp-map-title"><h2 id="pp-map-title">Mapa da <em>prova</em></h2>`
    + `<ol class="pp-map">${slots.join("")}</ol></nav>`;
}
