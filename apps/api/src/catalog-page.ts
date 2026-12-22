import { filteredQuestions, type CatalogSelection } from "./catalog-selection.js";
import { db } from "./database.js";
import { disciplinePageSql } from "./discipline-page.js";
import { disciplineIndex, disciplines } from "./disciplines.js";
import { titlePages } from "./exam-covers.js";

/** Sugestões do início: oficiais antes das autorais, demonstrações por último, provas recentes primeiro. */
const SUGGESTION_ORDER = `(origin='OFFICIAL') DESC,demonstration,year DESC NULLS LAST,"questionNumber" NULLS LAST,id`;
// Provas oficiais primeiro; autorais e geradas, sem ano, vêm depois.
const CATALOG_ORDER = `year DESC NULLS LAST,modality,"questionNumber" NULLS FIRST,id`;

type Page = { filters: CatalogSelection; limit: number; offset: number };

// A página e a visão da disciplina precisam dos mesmos totais, filtros e limites.
function pageQuery(page: Page) {
  const { sql, values, bind, owner, areaNames } = filteredQuestions(page.filters);
  const limit = bind(page.limit);
  const offset = bind(page.offset);
  const slugs = bind(page.filters.areas.map(area => area.slug));
  const withPage = `${sql}, counts AS (
    SELECT count(*)::integer AS total,
      count(*) FILTER (WHERE answered)::integer AS answered FROM filtered
  ), page_bounds AS (
    SELECT LEAST(${offset}::integer,GREATEST(0,((total-1)/${limit}::integer)*${limit}::integer)) AS effective_offset FROM counts
  )`;
  const projection = `json_build_object(
    'items',COALESCE((SELECT json_agg(i ORDER BY i.year DESC NULLS LAST,i.modality,i."questionNumber" NULLS FIRST,i.id) FROM (
      SELECT id,title,topic,subject,origin,"authorCredit",demonstration,"versionNumber",answered,
        area,year,modality,course,"questionNumber","editionId","familyId"
      FROM filtered ORDER BY ${CATALOG_ORDER} LIMIT ${limit} OFFSET (SELECT effective_offset FROM page_bounds)
    ) i),'[]'::json),
    'total',(SELECT total FROM counts),
    'hasOfficial',EXISTS(SELECT 1 FROM filtered WHERE origin='OFFICIAL'),
    'answeredTotal',(SELECT answered FROM counts),
    'sources',COALESCE((SELECT json_agg(source ORDER BY source.count DESC,source.name) FROM (
      SELECT COALESCE("familyId",'Autorais') AS name,count(*)::integer AS count
      FROM filtered GROUP BY "familyId"
    ) source),'[]'::json),
    'limit',${limit}::integer,'offset',(SELECT effective_offset FROM page_bounds),
    'summary',(SELECT json_build_object(
      'total',count(*)::integer,
      'answered',count(*) FILTER (WHERE answered)::integer,
      'official',count(*) FILTER (WHERE origin='OFFICIAL')::integer,
      'author',count(*) FILTER (WHERE origin<>'OFFICIAL' AND NOT demonstration)::integer,
      'demonstration',count(*) FILTER (WHERE demonstration)::integer
    ) FROM published),
    'suggestions',COALESCE((SELECT json_agg(i ORDER BY i.rank) FROM (
      SELECT *,row_number() OVER (ORDER BY ${SUGGESTION_ORDER}) AS rank FROM (
        -- Uma não respondida por área, para variar o que o início sugere.
        SELECT DISTINCT ON (COALESCE(area,topic)) id,title,topic,subject,origin,"authorCredit",demonstration,
          "versionNumber",answered,area,year,modality,course,"questionNumber"
        FROM published WHERE NOT answered
        ORDER BY COALESCE(area,topic),${SUGGESTION_ORDER}
      ) per_area ORDER BY ${SUGGESTION_ORDER} LIMIT 3
    ) i),'[]'::json),
    'facets',json_build_object(
      'areas',COALESCE((SELECT json_agg(json_build_object(
        'name',u.name,'slug',u.slug,'count',(SELECT count(*)::integer FROM published p WHERE p.area=u.name)
      ) ORDER BY u.ordinality) FROM unnest(${areaNames}::text[],${slugs}::text[]) WITH ORDINALITY u(name,slug,ordinality)),'[]'::json),
      'unclassified',(SELECT count(*)::integer FROM published WHERE area IS NULL),
      'topics',COALESCE((SELECT json_agg(t.subject ORDER BY t.subject) FROM (
        SELECT DISTINCT subject FROM published
      ) t),'[]'::json),
      'years',COALESCE((SELECT json_agg(y.year ORDER BY y.year DESC) FROM (
        SELECT DISTINCT year FROM published WHERE year IS NOT NULL
      ) y),'[]'::json)
    )
  )`;
  return { withPage, projection, values, owner };
}

export async function catalogPage(page: Page) {
  const { withPage, projection, values } = pageQuery(page);
  const result = await db.query(`${withPage} SELECT ${projection} AS catalog`, values);
  const { search, discipline, origin, area, topic, year } = page.filters;
  const catalog = result.rows[0].catalog;
  if (discipline) catalog.discipline = discipline.name;
  if (search && !discipline && !origin && !area && !topic && !year) {
    // A busca continua literal. Só trocamos o escopo se a pessoa escolher a sugestão.
    const match = disciplines.find(d => d.name.localeCompare(search.trim(), "pt-BR", { sensitivity: "base" }) === 0);
    if (match) {
      const entry = (await disciplineIndex()).find(d => d.id === match.id);
      if (entry) catalog.disciplineMatch = { id: entry.id, name: entry.name, count: entry.count };
    }
  }
  return catalog;
}

// Uma instrução só: os números da disciplina e a lista refletem a mesma publicação e as mesmas respostas.
export async function disciplinePage(page: Page, name: string) {
  const { withPage, projection, values, owner } = pageQuery(page);
  const { rows } = await db.query(
    `${withPage} SELECT ${projection} AS catalog, ${disciplinePageSql(owner)} AS overview`, values,
  );
  const { catalog, overview } = rows[0];
  const pages = await titlePages(null).catch(() => null);
  const ids: string[] = overview.covers ?? [];
  overview.covers = ids.map(id => pages?.get(id)?.url).filter(Boolean).slice(0, 3);
  overview.distribution ??= [];
  return { ...catalog, discipline: name, overview };
}
