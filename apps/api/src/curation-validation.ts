import { fail } from "./api-error.js";
import { object, text } from "./editorial.js";
import type { Provenance } from "./source-store.js";

/**
 * Regras puras de validação do conteúdo editorial (`CQ2-API3b`): procedência
 * oficial, alternativas, gabarito e créditos autorais ou editoriais.
 */

export type Option = { id: string; text: string };

export type { Provenance };

export type Content = {
  origin: "AUTHOR_CREATED" | "OFFICIAL";
  explanationCredit: string;
  provenance: Provenance | null;
  title: string;
  topic: string;
  prompt: string;
  authorCredit: string;
  explanation: string;
  correctOptionId: string;
  options: Option[];
};

const UUID_PATTERN = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const OPTION_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export function parseProvenance(value: unknown): Provenance {
  const raw = object(value);
  if (
    ![raw.examSourceId, raw.keySourceId].every(
      (id) => typeof id === "string" && UUID_PATTERN.test(id),
    ) ||
    ![raw.page, raw.keyPage, raw.questionNumber].every(
      (n) => Number.isInteger(n) && (n as number) > 0 && (n as number) <= 1000,
    )
  ) {
    return fail("Informe fontes, páginas e número original válidos.", 400);
  }
  return {
    examSourceId: raw.examSourceId as string,
    keySourceId: raw.keySourceId as string,
    page: raw.page as number,
    questionNumber: raw.questionNumber as number,
    keyPage: raw.keyPage as number,
  };
}

export function parseOptions(value: unknown, correctOptionIdValue: unknown): { options: Option[]; correctOptionId: string } {
  if (!Array.isArray(value) || value.length < 2 || value.length > 5) {
    return fail("Use de 2 a 5 alternativas.", 400);
  }
  const parsed = value.map((item) => {
    const option = object(item);
    const id = text(option.id, "Identificador de alternativa", 64);
    if (!OPTION_ID_PATTERN.test(id)) {
      return fail("Identificador de alternativa inválido.", 400);
    }
    return { id, text: text(option.text, "Alternativa", 1000) };
  });
  const correctOptionId = text(correctOptionIdValue, "Gabarito", 64);
  if (
    new Set(parsed.map((o) => o.id)).size !== parsed.length ||
    !parsed.some((o) => o.id === correctOptionId)
  ) {
    return fail("Alternativas repetidas ou gabarito incompatível.", 400);
  }
  return { options: parsed, correctOptionId };
}

export function parseCurationContent(body: Record<string, unknown>): Content {
  const origin = body.origin ?? "AUTHOR_CREATED";
  if (origin !== "AUTHOR_CREATED" && origin !== "OFFICIAL") {
    return fail("Origem inválida.", 400);
  }
  let provenance: Provenance | null = null;
  if (origin === "OFFICIAL") {
    provenance = parseProvenance(body.provenance);
  } else if (body.provenance != null) {
    return fail("Questões autorais não recebem procedência oficial.", 400);
  }
  // Oficial: o crédito é o da família da prova, definido em officialCredit().
  const authorCredit =
    origin === "OFFICIAL"
      ? ""
      : text(body.authorCredit, "Crédito autoral", 160);
  const { options, correctOptionId } = parseOptions(body.options, body.correctOptionId);
  return {
    origin,
    provenance,
    explanationCredit:
      origin === "OFFICIAL"
        ? text(body.explanationCredit, "Crédito do comentário editorial", 160)
        : body.explanationCredit === undefined
          ? authorCredit
          : text(body.explanationCredit, "Crédito da explicação", 160),
    title: text(body.title, "Título", 160),
    topic: text(body.topic, "Assunto", 80),
    prompt: text(body.prompt, "Enunciado", 6000),
    authorCredit,
    explanation: text(body.explanation, "Explicação", 4000),
    correctOptionId,
    options,
  };
}
