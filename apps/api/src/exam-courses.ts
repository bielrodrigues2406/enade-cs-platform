import type { PoolClient } from "pg";
import { fail } from "./api-error.js";

// Cursos (ADR-018). O slug identifica o curso no banco (exam_course), no
// catálogo de fontes (data/official-sources.json) e nos arquivos de questões
// geradas. Um curso novo entra por migration, com suas áreas e trilhas.

/** Mesmo formato do CHECK de exam_course.slug. */
export const COURSE_SLUG = /^[a-z][a-z0-9-]{1,39}$/;
/** Curso de documentos e arquivos sem `course`: todo o acervo anterior ao ADR-018. */
export const DEFAULT_COURSE = "computacao";

/** Curso declarado num documento do catálogo ou numa importação; ausente, o padrão. */
export function courseOf(value: unknown): string {
  const course = value ?? DEFAULT_COURSE;
  if (typeof course !== "string" || !COURSE_SLUG.test(course)) return fail("Curso inválido.", 400);
  return course;
}

/** Recusa curso não cadastrado com uma mensagem que diz como abri-lo. */
export async function requireCourse(client: Pick<PoolClient, "query">, course: string): Promise<void> {
  const found = await client.query("SELECT 1 FROM exam_course WHERE slug=$1", [course]);
  if (!found.rowCount) fail(`Curso não cadastrado: ${course}. Um curso novo entra por migration (ADR-018).`, 400);
}
