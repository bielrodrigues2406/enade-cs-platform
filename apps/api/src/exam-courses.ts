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

/**
 * Áreas de avaliação do Inep que dividem o curso com a área principal e têm
 * caderno próprio no mesmo ano (adendo de 21/12/2026 à ADR-018). A área entra
 * no segmento público da edição (ADR-019) e no título da questão: sem ela,
 * Sistemas de Informação cairia no endereço de Ciência da Computação, e os
 * cursos superiores de tecnologia de um mesmo ano, no mesmo endereço entre si.
 * O slug é fixo; mudá-lo quebra endereços já indexados.
 */
const SIBLING_AREAS: ReadonlyMap<string, string> = new Map([
  ["Sistemas de Informação", "sistemas-de-informacao"],
  ["Engenharia de Computação", "engenharia-de-computacao"],
  ["Análise e Desenvolvimento de Sistemas", "analise-e-desenvolvimento-de-sistemas"],
  ["Redes de Computadores", "redes-de-computadores"],
  ["Gestão da Tecnologia da Informação", "gestao-da-tecnologia-da-informacao"],
]);

/** Slug do segmento público de um caderno de área irmã; `null` para a área principal do curso. */
export function siblingAreaSlug(area: string): string | null {
  return SIBLING_AREAS.get(area) ?? null;
}
