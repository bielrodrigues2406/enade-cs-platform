import type { PoolClient } from "pg";
import { db } from "./database.js";

// Formato de uma edição oficial (ADR-017, migration 035): tempo de prova,
// número de objetivas, alternativas por questão e blocos da prova. A escolha da
// linha fica na função SQL exam_blueprint_for, para a API e o banco usarem a
// mesma regra.

export type BlueprintBlock = { label: string; first: number; last: number };

export type Blueprint = {
  id: string;
  minutes: number;
  /** Null quando o número de objetivas variou nas edições da faixa. */
  questionCount: number | null;
  optionCount: number;
  /** Em ordem de prova. Vazio quando o formato não define blocos por número. */
  blocks: BlueprintBlock[];
};

/** Teto de objetivas numa prova completa; o banco aplica o mesmo limite. */
export const MAX_EDITION_QUESTIONS = 200;

/** Colunas da fonte usadas na escolha do formato. */
export const BLUEPRINT_KEY = `s.exam_family_id,s.course_slug,s.modality,s.year`;

/** Formato da edição da fonte; null quando ainda não há formato cadastrado. */
export async function blueprintForSource(
  sourceId: string,
  client: PoolClient | typeof db = db,
): Promise<Blueprint | null> {
  const row = (await client.query<Omit<Blueprint, "blocks">>(
    `SELECT b.id,b.minutes,b.question_count AS "questionCount",b.option_count AS "optionCount"
     FROM source_document s CROSS JOIN LATERAL exam_blueprint_for(${BLUEPRINT_KEY}) b
     WHERE s.id=$1`, [sourceId],
  )).rows[0];
  if (!row) return null;
  const blocks = (await client.query<BlueprintBlock>(
    `SELECT label,first_number AS first,last_number AS last
     FROM exam_blueprint_block WHERE blueprint_id=$1 ORDER BY position`, [row.id],
  )).rows;
  return { ...row, blocks };
}

/** Bloco da prova que contém o número original da questão, se houver. */
export function blockOf(blocks: readonly BlueprintBlock[], number: number | null): BlueprintBlock | null {
  if (number === null) return null;
  return blocks.find((block) => number >= block.first && number <= block.last) ?? null;
}
