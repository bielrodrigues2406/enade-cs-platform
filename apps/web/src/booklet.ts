import type { Pen } from "./pen-mark.component";

// O caderno aberto (ADR-025): que páginas ficam à vista, qual folha vira e o que
// está escrito em cada página. Só regras; a tela está em booklet-reader.

/** [esquerda, topo, largura, altura], em fração da página. */
export type Box = [number, number, number, number];
type Place = { page: number; box: Box };
export type BookletQuestion = {
  number: number; path: string; subject: string;
  /** Uma questão pode ocupar mais de uma página. */
  areas: Place[];
  letters: Record<string, Place>;
};
export type Booklet = { width: number; height: number; pages: string[]; questions: BookletQuestion[] };
/** A letra que a pessoa marcou por último e a letra certa (GET /api/me/exams/marks). */
export type ExamMark = { number: number; letter: string; answer: string };

/** As páginas à vista. Sem página de um lado, aparece a mesa. */
export type Opening = { left: number | null; right: number | null };
/** Uma folha virando: por baixo, as páginas que ela descobre e cobre; na folha, a frente e o verso. */
export type Turning = Opening & { front: number | null; back: number | null };

/** Num caderno impresso, a página ímpar fica à direita. Na tela estreita, uma página por vez. */
export function openingAt(page: number, total: number, spread: boolean): Opening {
  if (!spread) return { left: null, right: page };
  const right = page % 2 ? page : page + 1;
  return { left: right > 1 ? right - 1 : null, right: right <= total ? right : null };
}

/** Página seguinte ou anterior às que estão à vista; null na capa e na contracapa. */
export function neighbour({ left, right }: Opening, total: number, direction: 1 | -1): number | null {
  const page = direction > 0 ? (right ?? left)! + 1 : (left ?? right)! - 1;
  return page >= 1 && page <= total ? page : null;
}

/** A folha entre duas aberturas. `before` vem antes no caderno, seja qual for o sentido do movimento. */
export const turningBetween = (before: Opening, after: Opening): Turning =>
  ({ left: before.left, right: after.right, front: before.right, back: after.left });

export const visiblePages = ({ left, right }: Opening): number[] => [left, right].filter((page) => page !== null);

/** Quanto o caderno anda para o centro, em larguras de página: fechado, só há um lado. */
export function centering({ left, right }: Opening, spread: boolean): number {
  if (!spread) return 0;
  if (left === null) return -0.5;
  return right === null ? 0.5 : 0;
}

/** `start` é onde a questão começa; as demais áreas são continuação em outra página. */
export type Zone = { question: BookletQuestion; box: Box; start: boolean };
export const zonesOn = (questions: readonly BookletQuestion[], page: number): Zone[] =>
  questions.flatMap((question) => question.areas.flatMap((area, index) => area.page === page ? [{ question, box: area.box, start: !index }] : []));

export type Writing = { box: Box; pen: Pen };

/** O que está escrito a caneta na página: a letra marcada, a correção e, no erro, a letra certa. */
export function writingOn(questions: readonly BookletQuestion[], marks: ReadonlyMap<number, ExamMark>, page: number): Writing[] {
  return questions.flatMap(({ number, letters }) => {
    const mark = marks.get(number);
    if (!mark) return [];
    const right = mark.letter === mark.answer;
    const written: [string, Pen][] = [[mark.letter, { chosen: true, verdict: right ? "right" : "wrong" }]];
    if (!right) written.push([mark.answer, { chosen: false, verdict: "key" }]);
    return written.flatMap(([letter, pen]) => letters[letter]?.page === page ? [{ box: letters[letter].box, pen }] : []);
  });
}

export function pagesLabel(opening: Opening, total: number): string {
  const pages = visiblePages(opening);
  if (pages[0] === 1) return "Capa";
  if (pages.length === 1 && pages[0] === total) return "Contracapa";
  return `${pages.length > 1 ? "Páginas" : "Página"} ${pages.join(" e ")} de ${total}`;
}
