import {
  formatMapLabel,
  formatMinutesLabel,
  latestFormat,
  type ExamTrack,
  type TrackArea,
  type TrackFormat,
} from "./exam-tracks";
import { fanPaths, joinNames, ofCredit, ofTrack, plural, type Shelf } from "./landing-collection";

// Página de um curso (PORT-2), a mesma apresentação da página inicial com o
// acervo de uma trilha só: o leque, a estante e a busca são dela, e no lugar
// de "Todas as provas" vem "Como é a prova." com o formato e as áreas do
// dossiê (GET /api/tracks/:id). Regras puras, testadas em tests/course-page.test.ts.

/** Complemento do título do curso, sem repetir nome ou sigla. */
export function courseKicker(track: ExamTrack, shelf: Shelf | null): string {
  if (track.name === track.family.name) return track.family.fullName;
  const degrees = new Set((shelf?.books ?? []).flatMap((book) => (book.degree ? [book.degree] : [])));
  return joinNames([...degrees]);
}

const yearSpan = (first: number, last: number) => (first === last ? `de ${first}` : `de ${first} a ${last}`);

/**
 * Texto da dobra, com as contagens de GET /api/tracks (já carregado), para não
 * mudar quando o acervo chega. Sem provas publicadas, diz que estão a caminho.
 */
export function courseLead(track: ExamTrack): string {
  const credit = ofCredit(track.family.authorCredit);
  if (!track.available || !track.counts.editions || !track.years) {
    return "Questões oficiais em preparação.";
  }
  const editions = track.counts.editions;
  const exams = editions === 1 ? "A prova oficial" : `As ${plural(editions, "prova oficial", "provas oficiais")}`;
  return `${exams} ${yearSpan(track.years.first, track.years.last)}, com o gabarito ${credit}.`;
}

export const courseAskLead = (track: ExamTrack) =>
  `Busque um assunto. As provas ${ofTrack(track)} onde ele caiu se acendem.`;

/** Leque do curso: as provas mais recentes com página de rosto, em número ímpar. */
export const courseFan = (shelf: Shelf | null) => (shelf ? fanPaths([shelf], []) : []);

/** Endereço de outro escopo da busca, com o assunto digitado: a página do curso ou a inicial. */
export function scopePath(path: string, query: string): string {
  const typed = query.trim();
  return typed ? `${path}?${new URLSearchParams({ q: typed })}` : path;
}

/** Um bloco do formato vigente: a faixa de questões e a parte da barra que ele ocupa. */
export type FormatPart = { label: string; range: string; count: number };
export type FormatSummary = {
  since: number;
  facts: string;
  parts: FormatPart[];
  /** Descrição do mapa para leitores de tela. */
  mapLabel: string;
};

/** Formato vigente (o de início mais recente que tem blocos), com a barra de blocos. */
export function currentFormat(formats: readonly TrackFormat[]): FormatSummary | null {
  const latest = latestFormat(formats);
  if (!latest) return null;
  return {
    since: latest.yearFrom,
    facts: formatFacts(latest),
    parts: latest.blocks.map((block) => ({
      label: block.label,
      range: `Q${block.first}–Q${block.last}`,
      count: block.last - block.first + 1,
    })),
    mapLabel: formatMapLabel(latest),
  };
}

/** "2026 em diante", "2004–2025": o período de um formato. */
function periodLabel(format: TrackFormat): string {
  if (format.yearTo >= 2100) return `${format.yearFrom} em diante`;
  return format.yearFrom === format.yearTo ? String(format.yearFrom) : `${format.yearFrom}–${format.yearTo}`;
}

/** "45 questões · 4 h · 4 alternativas", só com o que o formato informa. */
function formatFacts(format: TrackFormat): string {
  const counted = format.questionCount ?? format.blocks.reduce((total, block) => total + block.last - block.first + 1, 0);
  const questions = counted ? plural(counted, "questão", "questões") : null;
  return [questions, formatMinutesLabel(format.minutes), `${format.optionCount} alternativas`].filter(Boolean).join(" · ");
}

export type FormatPeriod = { years: string; facts: string };

/** Todos os formatos da trilha, do mais recente ao mais antigo. */
export function formatPeriods(formats: readonly TrackFormat[]): FormatPeriod[] {
  return [...formats]
    .sort((a, b) => b.yearFrom - a.yearFrom)
    .map((format) => ({ years: periodLabel(format), facts: formatFacts(format) }));
}

export type AreaRow = { name: string; count: string; total: number };

/**
 * Áreas da trilha com questões, a base comum do exame primeiro (a Formação
 * Geral do ENADE) e depois as do curso, na ordem da API.
 */
export function areaRows(areas: readonly TrackArea[]): AreaRow[] {
  const ordered = [...areas.filter((area) => area.scope === "FAMILY"), ...areas.filter((area) => area.scope === "COURSE")];
  return ordered.flatMap((area) => {
    const total = area.official + area.authored + area.generated;
    if (!total) return [];
    const parts = [
      area.official ? plural(area.official, "oficial", "oficiais") : "",
      area.authored ? plural(area.authored, "autoral", "autorais") : "",
      area.generated ? `${area.generated.toLocaleString("pt-BR")} geradas por IA` : "",
    ].filter(Boolean);
    return [{ name: area.name, count: parts.join(" · "), total }];
  });
}
