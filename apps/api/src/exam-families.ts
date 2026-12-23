import { fail } from "./api-error.js";
import { siblingAreaSlug } from "./exam-courses.js";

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
  /**
   * Página oficial do exame na organizadora (migration 038). Vale como URL
   * oficial só para documento que a organizadora não publicou em PDF e que
   * entra pela cópia catalogada; sem página, toda fonte precisa de PDF oficial.
   */
  officialPageUrl: string | null;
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
    officialPageUrl: null,
  },
  PND: {
    id: "PND",
    slug: "pnd",
    name: "PND",
    fullName: "Prova Nacional Docente",
    authorCredit: "Inep",
    catalogFamilies: ["PND"],
    officialUrlPrefixes: ["https://download.inep.gov.br/pnd/", INEP_PORTAL],
    officialPageUrl: null,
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
    officialPageUrl: "https://www.sbc.org.br/poscomp/",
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
  edition: { year: number; modality: string; area: string },
  number: number,
): string {
  const { year, modality, area } = edition;
  // Caderno de área irmã (adendo à ADR-018) diz a área; os do curso principal, só a licenciatura.
  const qualifier = siblingAreaSlug(area) ? ` · ${area}`
    : family.id === "ENADE" && modality === "LICENCIATURA" ? " · Licenciatura" : "";
  return `${family.name} ${year}${qualifier} · Questão ${number}`;
}

/**
 * Famílias servidas por esta instância (variável EXAM_FAMILIES, ex.: "ENADE,PND").
 * Ausente ou vazia: todas. Desligar uma família oculta as questões dela das
 * rotas públicas sem migration e sem apagar dados (ADR-017: canal de retirada e
 * instância que serve só o Inep). Nome desconhecido é erro de configuração.
 */
export function enabledFamilies(value = process.env.EXAM_FAMILIES): ExamFamilyId[] {
  const all = Object.keys(EXAM_FAMILIES) as ExamFamilyId[];
  if (!value?.trim()) return all;
  const ids = value.split(",").map((id) => id.trim().toUpperCase());
  for (const id of ids)
    if (!isExamFamilyId(id))
      throw new Error(`EXAM_FAMILIES: família desconhecida "${id}". Use ${all.join(", ")}.`);
  return all.filter((id) => ids.includes(id));
}

/**
 * Condição SQL para uma versão de questão (`alias` é o nome da tabela ou do
 * alias de question_version): autoral, gerada ou de prova de família ligada.
 * Com todas ligadas, não acrescenta custo. Os nomes vêm de EXAM_FAMILIES, não
 * da variável, então podem entrar no texto da consulta.
 */
export function familyEnabledSql(alias: string): string {
  if (!/^[a-z][a-z0-9_]*$/.test(alias)) throw new Error(`Alias SQL inválido: ${alias}`);
  const enabled = enabledFamilies();
  if (enabled.length === Object.keys(EXAM_FAMILIES).length) return "TRUE";
  const list = enabled.map((id) => `'${EXAM_FAMILIES[id].id}'`).join(",");
  return `(${alias}.exam_source_id IS NULL OR EXISTS(SELECT 1 FROM source_document family_source
    WHERE family_source.id=${alias}.exam_source_id AND family_source.exam_family_id IN (${list})))`;
}

/** D26: só liberar comentários do ENEM após revisão por área. */
export function allowsExplanation(family?: string): boolean {
  return family !== "ENEM";
}
