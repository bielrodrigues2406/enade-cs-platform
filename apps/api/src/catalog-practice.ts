import { filteredQuestions, type CatalogSelection } from "./catalog-selection.js";
import { db } from "./database.js";
import { titlePages } from "./exam-covers.js";
import { eligible, SEEN } from "./practice-eligibility.js";

// Uma questão por família a cada volta, priorizando inéditas dentro de cada família.
// A projeção omite o enunciado, a resposta e o gabarito.
type PlanItem = { id: string; edition: string; family: string; year: number; number: number };
export async function practicePlan(filters: CatalogSelection) {
  const { sql, values, owner } = filteredQuestions(filters);
  const plan = `${sql}, eligible AS (${eligible("OFFICIAL_ONLY")}),
  pool AS (
    SELECT f.id,f."editionId",f."familyId",f.year,f."questionNumber",${SEEN.replaceAll("$OWNER", owner)} AS seen
    FROM filtered f JOIN eligible e ON e.id=f.id
  ), editions AS (
    SELECT *,row_number() OVER (PARTITION BY "editionId" ORDER BY seen,"questionNumber",id) AS in_edition
    FROM pool
  ), ranked AS (
    SELECT *,row_number() OVER (PARTITION BY "familyId" ORDER BY seen,in_edition,year DESC,id) AS turn
    FROM editions
  ), chosen AS (
    SELECT * FROM ranked ORDER BY turn,"familyId" LIMIT 30
  )
  SELECT json_build_object(
    'active',(SELECT json_build_object('id',id,'size',size) FROM practice_attempt
      WHERE owner_id=${owner} AND state='IN_PROGRESS'),
    'items',COALESCE((SELECT json_agg(json_build_object(
      'id',id,'edition',"editionId",'family',"familyId",'year',year,'number',"questionNumber"
    ) ORDER BY turn,"familyId") FROM chosen),'[]'::json)
  ) AS plan`;
  const [result, covers] = await Promise.all([
    db.query(plan, values), titlePages(null).catch(() => null),
  ]);
  const { active, items } = result.rows[0].plan;
  return { active, items: items.map(({ edition, ...item }: PlanItem) => ({
    ...item, cover: covers?.get(edition)?.url ?? null,
  })) };
}
