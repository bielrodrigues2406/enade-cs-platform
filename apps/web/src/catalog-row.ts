import { modalityLabel } from "./exam-tracks";
import { originLabel } from "./origin-label";

/** Campos de uma linha do banco usados no título e no metadado. */
export type CatalogRowFields = {
  title: string;
  topic: string;
  subject?: string | null;
  origin: string;
  demonstration?: boolean;
  authorCredit?: string | null;
  modality?: string | null;
  year?: number | null;
  editionId?: string | null;
  familyId?: string | null;
  questionNumber?: number | null;
};

/**
 * Título da linha do banco. Na questão oficial, o título é só a referência
 * ("POSCOMP 2026 · Questão 1"); o assunto informa mais e vira o título, e a
 * referência desce para o metadado. Nas autorais e geradas, o título já é o
 * assunto. Sem assunto próprio, fica o título.
 */
export function catalogRowLabel(row: CatalogRowFields): { heading: string; reference: string | null } {
  const subject = row.subject?.trim();
  if (row.origin === "OFFICIAL" && subject && subject !== row.topic) return { heading: subject, reference: row.title };
  return { heading: row.title, reference: null };
}

/**
 * Metadado da linha: área, referência da prova, ano, curso e origem. O ano só
 * aparece quando o título e a referência ainda não o mostram.
 */
export function catalogRowMeta(row: CatalogRowFields): string[] {
  const { heading, reference } = catalogRowLabel(row);
  const year = row.year && !`${heading} ${reference ?? ""}`.includes(String(row.year)) ? String(row.year) : null;
  const course = row.origin === "OFFICIAL" && row.modality ? modalityLabel(row.modality) : null;
  return [row.topic, reference, year, course, originLabel(row)].filter((part): part is string => !!part);
}

/** A mesma edição pode reaparecer em outra parte da busca. Só junte vizinhas. */
export function editionHeading(row: CatalogRowFields, previous?: CatalogRowFields): string | null {
  if (!hasEdition(row)) return null;
  if (previous && hasEdition(previous) && row.editionId === previous.editionId && originLabel(row) === originLabel(previous)) return null;
  return [row.familyId + " " + row.year, row.modality && modalityLabel(row.modality), originLabel(row)].filter(Boolean).join(" · ");
}

export function hasEdition(row: CatalogRowFields): boolean {
  return !!(row.origin === "OFFICIAL" && row.editionId && row.familyId && row.year && row.questionNumber);
}
