import { fail } from "./api-error.js";

// Famílias de provas oficiais (ADR-017). Espelha as linhas de `exam_family`
// gravadas pela migration 035; tests/exam-families.test.ts confere as duas
// cópias. O banco valida URL e crédito; este módulo dá as mesmas regras à API e
// aos scripts sem consulta, com mensagens legíveis.

export type ExamFamilyId = "ENADE" | "PND" | "POSCOMP";

export type ExamFamily = {
  id: ExamFamilyId;
  slug: string;
  /** Nome curto usado nos títulos das questões ("ENADE 2021 · Questão 9"). */
  name: string;
  fullName: string;
  /** Crédito autoral obrigatório das questões oficiais da família. */
  authorCredit: string;
  /** Famílias de `data/official-sources.json` que pertencem a esta. */
  catalogFamilies: readonly string[];
  /** A URL oficial do PDF precisa começar por um destes prefixos. */
  officialUrlPrefixes: readonly string[];
};

const INEP_PORTAL = "https://www.gov.br/inep/";

export const EXAM_FAMILIES: Readonly<Record<ExamFamilyId, ExamFamily>> = {
  ENADE: {
    id: "ENADE",
    slug: "enade",
    name: "ENADE",
    fullName: "Exame Nacional de Desempenho dos Estudantes",
    authorCredit: "Inep",
    catalogFamilies: ["ENADE", "ENADE_LICENCIATURAS"],
    officialUrlPrefixes: [
      "https://download.inep.gov.br/enade/",
      "https://download.inep.gov.br/educacao_superior/enade/",
      "https://download.inep.gov.br/download/enade/",
      "https://download.inep.gov.br/download/Enade2008_RNP/",
      INEP_PORTAL,
    ],
  },
  PND: {
    id: "PND",
    slug: "pnd",
    name: "PND",
    fullName: "Prova Nacional Docente",
    authorCredit: "Inep",
    catalogFamilies: ["PND"],
    officialUrlPrefixes: ["https://download.inep.gov.br/pnd/", INEP_PORTAL],
  },
  POSCOMP: {
    id: "POSCOMP",
    slug: "poscomp",
    name: "POSCOMP",
    fullName: "Exame Nacional para Ingresso na Pós-Graduação em Computação",
    authorCredit: "SBC",
    catalogFamilies: ["POSCOMP"],
    // Hosts a confirmar no inventário POS-INV1; outro host entra por nova migration.
    officialUrlPrefixes: ["https://www.sbc.org.br/", "https://sbc.org.br/"],
  },
};

export function isExamFamilyId(value: unknown): value is ExamFamilyId {
  return typeof value === "string" && Object.hasOwn(EXAM_FAMILIES, value);
}

export function examFamily(id: string): ExamFamily {
  return isExamFamilyId(id) ? EXAM_FAMILIES[id] : fail("Família de prova desconhecida.", 400);
}

/** Família da plataforma para uma família do catálogo (ENADE_LICENCIATURAS → ENADE). */
export function familyOfCatalog(catalogFamily: string | undefined): ExamFamily {
  const name = catalogFamily ?? "ENADE";
  const found = Object.values(EXAM_FAMILIES).find((family) => family.catalogFamilies.includes(name));
  return found ?? fail(`Família do catálogo sem família de prova: ${name}.`, 400);
}

export function belongsToFamily(url: string, family: ExamFamily): boolean {
  return family.officialUrlPrefixes.some((prefix) => url.startsWith(prefix));
}

/**
 * Título das questões oficiais publicadas. O ENADE distingue a Licenciatura
 * porque a mesma edição tem cadernos de bacharelado e licenciatura; o texto do
 * ENADE não muda, para não republicar questões já publicadas (o título entra no
 * resumo do conteúdo).
 */
export function officialQuestionTitle(
  family: ExamFamily,
  year: number,
  modality: string,
  number: number,
): string {
  const qualifier = family.id === "ENADE" && modality === "LICENCIATURA" ? " · Licenciatura" : "";
  return `${family.name} ${year}${qualifier} · Questão ${number}`;
}
