import { DEFAULT_BOOKLET, type Booklet } from "./answer-key-2026.booklets";
import { DISCURSIVE_QUESTION } from "./answer-key-2026.discursive";
import { LETTERS, type ExamPart, type Letter, type ObjectiveQuestion } from "./answer-key-2026.types";

// Ponto de entrada do gabarito do ENADE 2026: dados da prova, cadernos,
// gabarito do Inep e as contas puras da página (placar, áreas e busca).

export const ANSWER_KEY_EXAM = {
  title: "ENADE 2026",
  course: "Ciência da Computação · Bacharelado",
  appliedOn: "29 de novembro de 2026",
  publishedOn: "30 de novembro de 2026",
} as const;

export { BOOKLETS, DEFAULT_BOOKLET, bookletByCode, otherBookletNumbers, type Booklet } from "./answer-key-2026.booklets";
export { OFFICIAL_KEY, OFFICIAL_BOOKLET_KEYS } from "./answer-key-2026.official";
/** As 45 objetivas do caderno 3103, na ordem do caderno. */
export const OBJECTIVE_QUESTIONS: readonly ObjectiveQuestion[] = DEFAULT_BOOKLET.questions;
/** A discursiva é compartilhada entre os cadernos. */
export { DISCURSIVE_QUESTION };

export const PART_LABEL: Record<ExamPart, string> = {
  geral: "Formação Geral",
  especifico: "Componente específico",
};

/** Questões do acervo em que a resolução do Caderno difere do gabarito do Inep. */
export function divergentQuestionIds(booklets: readonly Booklet[]): string[] {
  const ids = booklets.flatMap((booklet) => booklet.questions.flatMap((q, i) => (q.ownAnswer ? [booklet.ids[i]] : [])));
  return [...new Set(ids)];
}

/**
 * Questão com ressalva: a resolução pede uma segunda leitura (confiança média)
 * ou marcou uma letra diferente da do Inep. Contagem, filtro, folha, índice e
 * comentário usam esta mesma regra.
 */
export function hasCaution(question: ObjectiveQuestion): boolean {
  return question.confidence === "media" || question.ownAnswer !== undefined;
}

/** Respostas marcadas por quem confere: número da questão → letra. */
export type Marks = Readonly<Record<number, Letter>>;

export type PartScore = { part: ExamPart; right: number; answered: number; total: number };
export type Score = { right: number; answered: number; total: number; parts: PartScore[] };

/** Conta acertos por parte e no total. Só conta as questões que a pessoa marcou. */
export function scoreMarks(questions: readonly ObjectiveQuestion[], marks: Marks): Score {
  const parts = (["geral", "especifico"] as const).map((part): PartScore => {
    const inPart = questions.filter((q) => q.part === part);
    const answered = inPart.filter((q) => marks[q.number]);
    const right = answered.filter((q) => marks[q.number] === q.answer);
    return { part, right: right.length, answered: answered.length, total: inPart.length };
  });
  return {
    right: parts.reduce((sum, p) => sum + p.right, 0),
    answered: parts.reduce((sum, p) => sum + p.answered, 0),
    total: questions.length,
    parts,
  };
}

/** Número com dois dígitos, como no caderno: 1 → "01". */
export function questionLabel(number: number): string {
  return number.toString().padStart(2, "0");
}

export function isLetter(value: unknown): value is Letter {
  return typeof value === "string" && (LETTERS as readonly string[]).includes(value);
}

/** Uma área do componente específico e as questões que caíram nela. */
export type AreaCount = { area: string; numbers: number[] };

/** Quantas questões de cada área, da mais cobrada para a menos; empate em ordem alfabética. */
export function areaBreakdown(questions: readonly ObjectiveQuestion[]): AreaCount[] {
  const byArea = new Map<string, number[]>();
  for (const question of questions) byArea.set(question.area, [...(byArea.get(question.area) ?? []), question.number]);
  return [...byArea]
    .map(([area, numbers]) => ({ area, numbers }))
    .sort((a, b) => b.numbers.length - a.numbers.length || a.area.localeCompare(b.area, "pt-BR"));
}

/** Minúsculas e sem acentos, para a busca achar "pagina" em "página". */
export function normalizeForSearch(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Uma folha do caderno paginado: questão objetiva (1–45) ou a discursiva (folha 16). */
export type NotebookLeaf =
  | { kind: "objective"; number: number }
  | { kind: "discursive" };

/** Monta caminho + query (?caderno=&q=) para a folha pedida, preservando demais parâmetros. */
export function answerKeyLeafPath(pathname: string, search: string, code: string, leaf: NotebookLeaf): string {
  const params = new URLSearchParams(search);
  params.set("caderno", code);
  if (leaf.kind === "discursive") params.set("q", "discursiva");
  else if (leaf.number === 1) params.delete("q");
  else params.set("q", String(leaf.number));
  const query = params.toString();
  return pathname + (query ? `?${query}` : "");
}

/** Todo o texto da questão em uma linha normalizada: assunto, texto-base, comando e alternativas. */
export function searchableText(question: ObjectiveQuestion): string {
  const blocks = question.blocks.flatMap((block) => {
    switch (block.kind) {
      case "list": return block.items;
      case "table": return [...block.header, ...block.rows.flat()];
      case "figure": return [block.alt];
      default: return [block.text];
    }
  });
  return normalizeForSearch([question.topic, question.area, ...blocks, question.stem, ...Object.values(question.options)].join(" "));
}
