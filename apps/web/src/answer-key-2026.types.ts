// Tipos do gabarito extraoficial do ENADE 2026 (Ciência da Computação).
// O conteúdo vem da transcrição das fotos do caderno 3103, feita para esta
// página; a resolução é nossa, não do Inep (ver docs/ENADE-2026-GABARITO.md).

/** A prova de 2026 tem quatro alternativas por questão objetiva. */
export type Letter = "A" | "B" | "C" | "D";
export const LETTERS: readonly Letter[] = ["A", "B", "C", "D"];

/** Formação Geral (01 a 15) ou componente específico (16 a 45). */
export type ExamPart = "geral" | "especifico";

/** "media" marca as questões em que a resolução pede uma segunda leitura. */
export type Confidence = "alta" | "media";

/**
 * Um trecho do caderno, na ordem em que aparece na página.
 * Textos aceitam *itálico*, **negrito** e `código` (ver answer-key-2026.inline.ts).
 */
export type Block =
  | { kind: "paragraph"; text: string }
  | { kind: "label"; text: string }
  | { kind: "source"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "code"; text: string; title?: string }
  | { kind: "table"; header: string[]; rows: string[][]; title?: string }
  | { kind: "figure"; src: string; alt: string; width: number; height: number };

export type ObjectiveQuestion = {
  number: number;
  part: ExamPart;
  area: string;
  /** Assunto em poucas palavras, para achar a questão em outro caderno. */
  topic: string;
  blocks: Block[];
  /** Comando da questão, logo antes das alternativas. */
  stem: string;
  options: Record<Letter, string>;
  /** Alternativas que são trechos de código (SQL, Python). */
  optionsAsCode?: boolean;
  answer: Letter;
  confidence: Confidence;
  /** Justificativa curta da resposta, escrita por IA. */
  reasoning: string;
};

/** Questão no acervo comum aos cadernos: o número e a parte vêm do caderno em que aparece. */
export type QuestionContent = Omit<ObjectiveQuestion, "number" | "part">;
export type PoolQuestion = QuestionContent & { id: string };

export type DiscursiveItem = {
  letter: string;
  text: string;
  points: number;
  /** O que uma resposta completa deve conter, escrito por IA. */
  expected: Block[];
};

export type DiscursiveQuestion = {
  area: string;
  blocks: Block[];
  items: DiscursiveItem[];
};
