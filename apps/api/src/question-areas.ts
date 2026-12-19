import type { PoolClient } from "pg";
import { db } from "./database.js";
import { enabledFamilies } from "./exam-families.js";

// Áreas das questões (ADR-018, migration 036). Cada curso tem a sua taxonomia
// (Algoritmos, Redes…), e uma família pode ter áreas comuns a todos os cursos
// dela (Formação Geral do ENADE). O nome da área é o `topic` das questões.
// Assuntos livres não são classificados por aproximação.

export type AreaScope = "FAMILY" | "COURSE";
export type QuestionArea = { slug: string; name: string; scope: AreaScope };

/** Curso do conteúdo e, nas questões oficiais, família da prova. */
export type ContentScope = { course: string; family: string | null };

/**
 * A importação de provas pela tela (IMP-1) ainda só recebe o ENADE de
 * Computação. Abrir outro curso ali exige escolher o curso no envio.
 */
export const ENADE_COMPUTACAO: ContentScope = { course: "computacao", family: "ENADE" };

type Queryable = Pick<PoolClient, "query">;

/**
 * Áreas de uma trilha: as da família primeiro (Formação Geral), depois as do
 * curso, por posição. Sem trilha, as de todas as trilhas ligadas; hoje, a
 * Formação Geral e as 17 de Computação.
 */
export async function trackAreas(track: string | string[] | null, client: Queryable = db): Promise<QuestionArea[]> {
  return (await client.query<QuestionArea>(
    `WITH tracks AS (
       SELECT exam_family_id,course_slug,position FROM exam_track
       WHERE exam_family_id=ANY($2::text[]) AND ($1::text[] IS NULL OR id=ANY($1::text[])))
     SELECT a.slug,a.name,CASE WHEN a.exam_family_id IS NULL THEN 'COURSE' ELSE 'FAMILY' END AS scope
     FROM question_area a
     WHERE a.exam_family_id IN (SELECT exam_family_id FROM tracks)
       OR a.course_slug IN (SELECT course_slug FROM tracks)
     ORDER BY a.exam_family_id IS NULL,
       (SELECT min(t.position) FROM tracks t WHERE t.exam_family_id=a.exam_family_id OR t.course_slug=a.course_slug),
       a.position`, [typeof track === "string" ? [track] : track, enabledFamilies()],
  )).rows;
}

/**
 * Nomes de área aceitos na curadoria e na publicação. Questão oficial: as do
 * curso e as da família da prova. Autoral ou gerada: as do curso e as das
 * famílias que oferecem o curso. Não depende de EXAM_FAMILIES.
 */
export async function areaNamesFor(scope: ContentScope, client: Queryable = db): Promise<string[]> {
  return (await client.query<{ name: string }>(
    `SELECT a.name FROM question_area a
     WHERE a.course_slug=$1 OR a.exam_family_id=$2
       OR ($2::text IS NULL AND a.exam_family_id IN (SELECT exam_family_id FROM exam_track WHERE course_slug=$1))
     ORDER BY a.exam_family_id IS NULL,a.position`, [scope.course, scope.family],
  )).rows.map((row) => row.name);
}
