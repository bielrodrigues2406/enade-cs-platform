import type { PoolClient } from "pg";
import { db } from "./database.js";
import { imageView, type QuestionImage } from "./question-images.js";
import type { QuestionReadingView, ReadingBlock, ReadingOption } from "./question-reading.js";

/** Questão sem leitura conferida: o cliente mostra o recorte, como antes da ADR-021. */
export const noReading = (): QuestionReadingView => ({ status: "NONE", blocks: [], options: [], figures: [] });

type ReadingRow = { versionId: string; blocks: ReadingBlock[]; options: ReadingOption[]; figures: QuestionImage[] };

/**
 * Leitura conferida de cada versão pedida. A leitura é da questão lógica, então
 * vale para as versões dela (ADR-021), desde que a versão tenha as mesmas
 * letras, na mesma ordem: a publicação só confere as da versão atual, e uma
 * tentativa antiga pode apontar para outra. Versão sem leitura válida fica
 * fora do mapa.
 *
 * Blocos e figuras saem da mesma consulta, portanto do mesmo instante: uma
 * retirada ou troca concorrente nunca devolve blocos de uma publicação com as
 * figuras de outra.
 */
export async function readingsForVersions(
  versionIds: readonly string[],
  client?: PoolClient,
): Promise<Map<string, QuestionReadingView>> {
  if (!versionIds.length) return new Map();
  const rows = (await (client ?? db).query<ReadingRow>(
    `SELECT v.id AS "versionId",r.blocks,r.options,
       COALESCE((SELECT json_agg(json_build_object('sha256',f.asset_sha256,'page',f.source_page,'width',a.width,'height',a.height)
                   ORDER BY f.position)
                 FROM question_reading_figure f JOIN question_asset a ON a.sha256=f.asset_sha256
                 WHERE f.question_id=r.question_id),'[]') AS figures
     FROM question_version v JOIN question_reading r ON r.question_id=v.question_id
     WHERE v.id=ANY($1::text[])
       AND ARRAY(SELECT o.id FROM question_option o WHERE o.question_id=v.id ORDER BY o.position)
         = ARRAY(SELECT e.option->>'letter' FROM jsonb_array_elements(r.options) WITH ORDINALITY AS e(option,n) ORDER BY e.n)`,
    [versionIds],
  )).rows;
  return new Map(rows.map((row): [string, QuestionReadingView] => [row.versionId, {
    status: "CONFERRED",
    blocks: row.blocks,
    options: row.options,
    figures: row.figures.map(imageView),
  }]));
}

export async function readingForVersion(versionId: string): Promise<QuestionReadingView> {
  return (await readingsForVersions([versionId])).get(versionId) ?? noReading();
}
