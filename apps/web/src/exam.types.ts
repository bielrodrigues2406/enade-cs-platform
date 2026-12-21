import type { CoverImage } from "./landing-collection";
/** OFFICIAL_ONLY: só provas; OFFICIAL: provas e autorais; GENERATED: só geradas por IA; MIXED: as duas. */
export type PracticeSource = "OFFICIAL_ONLY" | "OFFICIAL" | "GENERATED" | "MIXED";
import type { QuestionContent } from "./question-content.component";
import type { KeyFinality } from "./public-pages";

export type RetryPart = "INCORRECT" | "UNANSWERED";
export type AttemptSummary = {
  fromCatalog?: boolean;
  id: string;
  state: "IN_PROGRESS" | "COMPLETED";
  size: number;
  area: string | null;
  createdAt: string;
  finishedAt: string | null;
  answered: number;
  kind?: "PARTIAL" | "EDITION" | "FORMAT";
  formatYear?: number | null;
  /** Treino montado com os erros prontos (ERRORS) ou com as erradas de um treino (RETRY). */
  focus?: "ERRORS" | "RETRY" | null;
  retryPart?: RetryPart | null;
  /** Origem das questões do treino parcial (07/11). */
  source?: PracticeSource;
  /** Prova da edição: prazo do servidor; o cronômetro só o exibe. */
  deadlineAt?: string | null;
  /** Pausada desde; null quando o cronômetro corre. */
  pausedAt?: string | null;
  /** Tempo restante calculado pelo servidor no momento da resposta. */
  remainingMs?: number | null;
  /** Trilha em que o treino parcial foi criado (ADR-018), ou null. */
  track?: string | null;
};
export type Edition = {
  cover?: CoverImage | null;
  id: string; year: number; modality: string; area: string; title: string; officialUrl: string;
  examFamily: string;
  track?: string | null;
  minutes?: number | null;
  questionCount?: number | null;
  objectives: number; general: number; discursive: number;
  /** Números sem objetiva publicada (anuladas ou ainda não conferidas). */
  missing: number[];
  /** Última vez que a pessoa finalizou esta prova. */
  lastResult?: { attemptId: string; correct: number; total: number; finishedAt: string } | null;
};
export type EditionList = { minutes: number; editions: Edition[] };
export type PracticeAvailability = {
  sizes: number[];
  /** Com área escolhida: 5/10/20/30 ou todas as publicadas dela. */
  areaSizes: number[];
  minutesPerQuestion: number;
  defaultSize: number;
  total: number;
  /** Ainda não vistas pela pessoa (estudo, treino ou prova); o sorteio começa por elas. */
  unseen: number;
  areas: { name: string; count: number; unseen: number }[];
  officialOnly?: { total: number; unseen: number; areas: { name: string; count: number; unseen: number }[] };
  /** Geradas por IA publicadas, para o treino só de IA ou misturado. */
  generated?: { total: number; unseen: number; areas: { name: string; count: number; unseen: number }[] | null };
  /** Erros do estudo livre; os prontos já passaram do intervalo de revisão. */
  errors: { total: number; ready: number };
  active: AttemptSummary | null;
  recent: AttemptSummary[];
};
export type PracticeAnswer = { optionId: string | null; marked: boolean; revision: number };
export type PracticeFeedback = {
  correct: boolean | null;
  correctOptionId: string;
  explanation: string;
  explanationCredit: string | null;
  reviewNote?: string | null;
  answerKey?: { title: string; officialUrl: string; page: number; finality?: KeyFinality };
};
export type PracticeItem = {
  position: number;
  question: QuestionContent;
  answer: PracticeAnswer;
  result?: PracticeFeedback;
  /** Família desligada em EXAM_FAMILIES: resposta preservada, conteúdo retirado (ADR-017). */
  withdrawn?: boolean;
};
export type PracticeTotals = { total: number; correct: number; incorrect: number; unanswered: number };
export type BlueprintBlockResult = PracticeTotals & { label: string; first: number; last: number };
export type PracticeView = AttemptSummary & {
  items: PracticeItem[];
  summary: (PracticeTotals & {
    official: number;
    author: number;
    demonstration: number;
    /** Ausentes em resultados anteriores ao treino com questões geradas (07/11). */
    generated?: number;
    byOrigin?: { official: PracticeTotals; generated: PracticeTotals };
    byTopic: (PracticeTotals & { topic: string })[];
    /** Ausente em resultados anteriores à prova completa. */
    byBlock?: { general: PracticeTotals; specific: PracticeTotals };
    /** Blocos definidos pelo exam_blueprint da edição (migration 035). */
    byBlueprintBlock?: BlueprintBlockResult[];
  }) | null;
  edition?: { year: number; modality: string; area?: string; title: string; officialUrl: string; examFamily: string } | null;
  discursive?: { id: string; number: number }[];
};

export type FormatAvailability = {
  format: { year: number; general: number; specific: number; discursive: number; minutes: number };
  counts: { general: number; specific: number; discursive: number };
  missing: { general: number; specific: number; discursive: number };
  available: boolean;
  lastResult: { attemptId: string; correct: number; total: number; finishedAt: string } | null;
};
