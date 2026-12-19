import { ttlCache } from "./ttl-cache.js";
import { db } from "./database.js";
import { familyEnabledSql } from "./exam-families.js";

// Une só áreas identificadas por escopo e slug (ADR-018). Uma disciplina
// pode incluir áreas de cursos ou famílias diferentes, inclusive com nomes distintos.
const computing = [
  "algoritmos", "programacao", "teoria-computacao", "compiladores", "arquitetura",
  "sistemas-operacionais", "redes", "sistemas-distribuidos", "banco-de-dados",
  "engenharia-de-software", "ihc", "inteligencia-artificial", "computacao-grafica",
  "seguranca", "sistemas-de-informacao",
];
export const disciplines = [
  { id: "computacao", name: "Computação", keys: computing.map(slug => "course:computacao:" + slug) },
  { id: "matematica", name: "Matemática", keys: ["course:computacao:matematica"] },
  { id: "sociedade-e-etica", name: "Sociedade e ética", keys: ["course:computacao:sociedade-e-etica"] },
  { id: "formacao-geral", name: "Formação Geral", keys: ["family:ENADE:formacao-geral"] },
];

// A área da família tem precedência sobre a do curso. Uma questão aparece uma vez.
export const areaKeySql = `(SELECT coalesce('family:' || a.exam_family_id, 'course:' || a.course_slug) || ':' || a.slug
  FROM question_area a WHERE a.name=q.topic AND (a.exam_family_id=s.exam_family_id OR a.course_slug=c.course_slug)
  ORDER BY a.exam_family_id IS NULL LIMIT 1)`;

async function loadDisciplineIndex() {
  const { rows } = await db.query<{ key: string; name: string; family: string; count: number }>(
    `SELECT ${areaKeySql} AS key,q.topic AS name,s.exam_family_id AS family,count(*)::int AS count
     FROM editorial_question c JOIN question_version q ON q.id=c.current_version_id
     JOIN source_document s ON s.id=q.exam_source_id AND s.kind='EXAM'
     WHERE q.editorial_status='PUBLISHED' AND q.origin='OFFICIAL' AND ${familyEnabledSql("q")}
     GROUP BY 1,2,3 ORDER BY 2,3`,
  );
  return disciplines.flatMap(({ id, name, keys }) => {
    const areas = new Map<string, number>();
    const families = new Set<string>();
    let count = 0;
    for (const row of rows) {
      if (!keys.includes(row.key)) continue;
      areas.set(row.name, (areas.get(row.name) ?? 0) + row.count);
      families.add(row.family);
      count += row.count;
    }
    return count ? [{ id, name, count, families: [...families].sort(),
      areas: Array.from(areas, ([name, count]) => ({ name, count })) }] : [];
  });
}

// Só contagens públicas. A visão da disciplina depende da pessoa e nunca entra aqui.
export const disciplineIndex = ttlCache(loadDisciplineIndex, 60_000);
