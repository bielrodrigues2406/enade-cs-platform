import { Controller, Get, Req } from "@nestjs/common";
import { db } from "./database.js";
import type { ApiRequest } from "./http-request.js";
import { publicCatalog, type PublicEdition } from "./public-catalog.js";
import { requireIdentity } from "./session.js";
import { programEditions } from "./study-program.js";
import { trackParam } from "./tracks.js";

// As provas da pessoa: em quais questões de cada edição ela acertou ou errou
// por último. Só números de questão; o gabarito não sai daqui.

export type MyExam = { path: string; right: number[]; wrong: number[] };

/** Última resposta por questão, no estudo livre ou em treino e prova finalizados. */
const LAST_ANSWERS = `
  SELECT DISTINCT ON (version_id) version_id AS id,correct FROM (
    SELECT a.question_id AS version_id,a.option_id=v.correct_option_id AS correct,a.updated_at AS at
    FROM answer a JOIN question_version v ON v.id=a.question_id
    WHERE a.owner_id=$1 AND a.question_id=ANY($2)
    UNION ALL
    SELECT i.version_id,i.option_id=v.correct_option_id,p.finished_at
    FROM practice_item i JOIN practice_attempt p ON p.id=i.attempt_id
    JOIN question_version v ON v.id=i.version_id
    WHERE p.owner_id=$1 AND p.state='COMPLETED' AND i.option_id IS NOT NULL AND i.version_id=ANY($2)
  ) answers ORDER BY version_id,at DESC`;

export async function myExams(owner: string, editions: readonly PublicEdition[]): Promise<MyExam[]> {
  const versions = editions.flatMap((edition) => edition.questions.map((question) => question.versionId));
  const { rows } = await db.query<{ id: string; correct: boolean }>(LAST_ANSWERS, [owner, versions]);
  const last = new Map(rows.map((row) => [row.id, row.correct]));
  return editions.flatMap(({ path, questions }) => {
    const numbers = (correct: boolean) => questions.filter((q) => last.get(q.versionId) === correct).map((q) => q.number);
    const exam = { path, right: numbers(true), wrong: numbers(false) };
    return exam.right.length + exam.wrong.length ? [exam] : [];
  });
}

@Controller("api/me/exams")
export class MyExamsController {
  @Get() async list(@Req() req: ApiRequest) {
    const user = await requireIdentity(req);
    const trackId = await trackParam(req.query?.track);
    const track = (await publicCatalog()).tracks.find((item) => item.id === trackId);
    const editions = (await programEditions(trackId, req.query?.program)) ?? track?.editions ?? [];
    return { exams: await myExams(user.id, editions) };
  }
}
