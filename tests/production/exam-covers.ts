import { readFileSync } from "node:fs";
import type { Pool } from "pg";

/**
 * Capas de rosto do manifesto (data/exam-covers) cujo PDF ainda não está no
 * banco: uma prova TEST ONLY criada com um desses hashes ganha capa de verdade
 * em GET /api/collection. O hash da prova é único, por isso só os livres.
 */
export async function freeCoverHashes(pool: Pool, count: number): Promise<string[]> {
  const manifest = JSON.parse(readFileSync("data/exam-covers/manifest.json", "utf8")) as { covers: { pdfSha256: string; titlePage: boolean }[] };
  const candidates = manifest.covers.filter((cover) => cover.titlePage).map((cover) => cover.pdfSha256);
  const used = new Set((await pool.query<{ sha256: string }>("SELECT sha256 FROM source_document WHERE sha256=ANY($1::text[])", [candidates]))
    .rows.map((row) => row.sha256));
  return candidates.filter((hash) => !used.has(hash)).slice(0, count);
}
