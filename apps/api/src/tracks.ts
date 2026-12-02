import { fail } from "./api-error.js";
import { db } from "./database.js";
import { enabledFamilies } from "./exam-families.js";

// Trilhas (ADR-018, migration 036): uma família de provas oferecida para um
// curso. A regra de pertencimento fica no banco (track_contains e suas formas
// question_in_track e discursive_in_track). Este módulo lê o parâmetro `track`
// das rotas do aluno e monta a condição SQL que as consultas aplicam.

const TRACK_ID = /^[a-z][a-z0-9-]{1,59}$/;
/** Trilha numa consulta: um parâmetro ($3) ou uma coluna (t.id). */
const TRACK_SQL = /^(\$[1-9][0-9]?|[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*)$/;
const ALIAS = /^[a-z][a-z0-9_]*$/;

/**
 * Lê o parâmetro `track` da query ou do corpo. Ausente, nulo ou vazio: sem
 * trilha, ou seja, todo o acervo das famílias ligadas. Desconhecida, de família
 * desligada, repetida (`?track=a&track=b` chega como lista) ou não textual: 400.
 */
export async function trackParam(value: unknown): Promise<string | null> {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || !TRACK_ID.test(value)) return fail("Trilha inválida.", 400);
  const found = await db.query(
    "SELECT 1 FROM exam_track WHERE id=$1 AND exam_family_id=ANY($2::text[])", [value, enabledFamilies()],
  );
  return found.rowCount ? value : fail("Trilha inválida.", 400);
}

function membership(fn: "question_in_track" | "discursive_in_track", track: string, alias: string) {
  if (!TRACK_SQL.test(track) || !ALIAS.test(alias)) throw new Error(`SQL de trilha inválido: ${track}, ${alias}`);
  return `(${track}::text IS NULL OR ${fn}(${track}, ${alias}))`;
}

/** Condição SQL: a versão de questão `alias` está na trilha `track`. Trilha nula não filtra. */
export const questionInTrackSql = (track: string, alias: string) => membership("question_in_track", track, alias);

/** Condição SQL: a discursiva `alias` está na trilha `track`. Trilha nula não filtra. */
export const discursiveInTrackSql = (track: string, alias: string) => membership("discursive_in_track", track, alias);
