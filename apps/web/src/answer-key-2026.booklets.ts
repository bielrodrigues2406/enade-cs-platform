import { EXTRA_GENERAL_QUESTIONS } from "./answer-key-2026.extra-general";
import { EXTRA_SPECIFIC_3104 } from "./answer-key-2026.extra-specific-3104";
import { EXTRA_SPECIFIC_3105 } from "./answer-key-2026.extra-specific-3105";
import { GENERAL_QUESTIONS } from "./answer-key-2026.general";
import { SPECIFIC_QUESTIONS } from "./answer-key-2026.specific";
import { officialLetter } from "./answer-key-2026.official";
import type { ObjectiveQuestion, QuestionContent } from "./answer-key-2026.types";

// Os cadernos de Ciência da Computação de 2026 compartilham um acervo de
// questões em ordens e blocos diferentes. Cada caderno é uma lista de ids do
// acervo; o número e a parte (FG até a 15) saem da posição na lista.

/** Questões do 3103 entram no acervo como "3103-NN"; as demais têm id próprio. */
const POOL = new Map<string, QuestionContent>([
  ...[...GENERAL_QUESTIONS, ...SPECIFIC_QUESTIONS].map((q) => [`3103-${q.number}`, q] as const),
  ...[...EXTRA_GENERAL_QUESTIONS, ...EXTRA_SPECIFIC_3104, ...EXTRA_SPECIFIC_3105].map((q) => [q.id, q] as const),
]);

const GENERAL_COUNT = 15;
const BOOKLET_SIZE = 45;

/** Ids das questões do 3103 de `first` a `last`, na ordem. */
function from3103(first: number, last: number): string[] {
  return Array.from({ length: last - first + 1 }, (_, i) => `3103-${first + i}`);
}

const FG_3104 = ["fg-meu-sus", "fg-creches", "fg-carolina", "fg-refugiados", "fg-bets"];
const FG_3105 = ["fg-anuncios", "fg-saude-indigena", "fg-demografia", "fg-simuladores", "fg-turismo"];
const CE_3104 = EXTRA_SPECIFIC_3104.map((q) => q.id);
const CE_3105 = EXTRA_SPECIFIC_3105.map((q) => q.id);

/**
 * Ordem de cada caderno, conferida nas fotos e nos PDFs do Inep. O 3102 não
 * foi fotografado: a ordem saiu do PDF oficial (ver docs/ENADE-2026-GABARITO.md).
 */
const BOOKLET_ORDER: Record<string, string[]> = {
  "3101": [...FG_3104, ...FG_3105, ...from3103(1, 5), ...CE_3104, ...CE_3105, ...from3103(16, 25)],
  "3102": [...FG_3105, ...from3103(1, 10), ...CE_3105, ...from3103(16, 35)],
  "3103": [...from3103(1, 45)],
  "3104": [...from3103(6, 15), ...FG_3104, ...from3103(26, 45), ...CE_3104],
  "3105": [...from3103(11, 15), ...FG_3104, ...FG_3105, ...from3103(36, 45), ...CE_3104, ...CE_3105],
};

/** Troca a resolução do Caderno pela letra do Inep e guarda a nossa quando elas divergem. */
function officialAnswer(content: QuestionContent, code: string, number: number): Pick<ObjectiveQuestion, "answer" | "ownAnswer"> {
  const official = officialLetter(code, number);
  if (!official) return { answer: content.answer };
  return official === content.answer ? { answer: official } : { answer: official, ownAnswer: content.answer };
}

export type Booklet = {
  code: string;
  label: string;
  /** Id de cada questão do acervo, para cruzar a numeração entre cadernos. */
  ids: readonly string[];
  questions: readonly ObjectiveQuestion[];
};

function buildBooklet(code: string, ids: string[]): Booklet {
  if (ids.length !== BOOKLET_SIZE) throw new Error(`Caderno ${code}: ${ids.length} questões, esperado ${BOOKLET_SIZE}.`);
  const questions = ids.map((id, index): ObjectiveQuestion => {
    const content = POOL.get(id);
    if (!content) throw new Error(`Caderno ${code}: questão ${id} não está no acervo.`);
    const number = index + 1;
    const part = number <= GENERAL_COUNT ? "geral" : "especifico";
    return { ...content, number, part, ...officialAnswer(content, code, number) };
  });
  return { code, label: `Caderno ${code}`, ids, questions };
}

export const BOOKLETS: readonly Booklet[] = Object.entries(BOOKLET_ORDER).map(([code, ids]) => buildBooklet(code, ids));
export const DEFAULT_BOOKLET = BOOKLETS.find((booklet) => booklet.code === "3103")!;

export function bookletByCode(code: string): Booklet | undefined {
  return BOOKLETS.find((b) => b.code === code);
}

/** Onde a mesma questão aparece nos outros cadernos, como "3104: 21 · 3105: 16". */
export function otherBookletNumbers(booklet: Booklet, number: number): { code: string; number: number }[] {
  const id = booklet.ids[number - 1];
  return BOOKLETS.filter((b) => b.code !== booklet.code)
    .map((b) => ({ code: b.code, number: b.ids.indexOf(id) + 1 }))
    .filter((match) => match.number > 0);
}
