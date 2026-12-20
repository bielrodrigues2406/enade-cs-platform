import type { PoolClient } from "pg";
import { db } from "./database.js";
import { imageView, type QuestionImage } from "./question-images.js";
import type { QuestionReadingView, ReadingBlock, ReadingOption } from "./question-reading.js";

/** Questão sem leitura conferida: o cliente mostra o recorte, como antes da ADR-021. */
export const noReading = (): QuestionReadingView => ({ status: "NONE", blocks: [], options: [], figures: [] });

type ReadingRow = { versionId: string; questionId: string; blocks: ReadingBlock[]; options: ReadingOption[] };
type FigureRow = QuestionImage & { questionId: string };

/**
 * Leitura conferida de cada versão pedida. A leitura é da questão lógica, então
 * vale para as versões dela (ADR-021), desde que a versão tenha as mesmas
 * letras: a publicação só confere as da versão atual, e uma tentativa antiga
 * pode apontar para outra. Versão sem leitura válida fica fora do mapa.
 */
export async function readingsForVersions(
  versionIds: readonly string[],
  client?: PoolClient,
): Promise<Map<string, QuestionReadingView>> {
  if (!versionIds.length) return new Map();
  const query = client ?? db;
  const readings = (await query.query<ReadingRow>(
    `SELECT v.id AS "versionId",r.question_id AS "questionId",r.blocks,r.options
     FROM question_version v JOIN question_reading r ON r.question_id=v.question_id
     WHERE v.id=ANY($1::text[])
       AND (SELECT string_agg(o.id,',' ORDER BY o.position) FROM question_option o WHERE o.question_id=v.id)
         = (SELECT string_agg(e.option->>'letter',',' ORDER BY e.n) FROM jsonb_array_elements(r.options) WITH ORDINALITY AS e(option,n))`,
    [versionIds],
  )).rows;
  if (!readings.length) return new Map();
  const figures = (await query.query<FigureRow>(
    `SELECT f.question_id AS "questionId",f.asset_sha256 AS sha256,f.source_page AS page,a.width,a.height
     FROM question_reading_figure f JOIN question_asset a ON a.sha256=f.asset_sha256
     WHERE f.question_id=ANY($1::text[]) ORDER BY f.question_id,f.position`,
    [[...new Set(readings.map((reading) => reading.questionId))]],
  )).rows;
  return new Map(readings.map((reading): [string, QuestionReadingView] => [reading.versionId, {
    status: "CONFERRED",
    blocks: reading.blocks,
    options: reading.options,
    figures: figures.filter((figure) => figure.questionId === reading.questionId).map(imageView),
  }]));
}

export async function readingForVersion(versionId: string): Promise<QuestionReadingView> {
  return (await readingsForVersions([versionId])).get(versionId) ?? noReading();
}
