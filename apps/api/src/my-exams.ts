import { Controller, Get, Req } from "@nestjs/common";
import { fail } from "./api-error.js";
import { db } from "./database.js";
import type { ApiRequest } from "./http-request.js";
import { publicCatalog, type PublicEdition } from "./public-catalog.js";
import { requireIdentity } from "./session.js";
import { programEditions } from "./study-program.js";
import { trackParam } from "./tracks.js";

// As provas da pessoa: em quais questões de cada edição ela acertou ou errou
// por último. A lista traz só números de questão. As marcas de uma prova trazem
// também a letra certa, mas só do que a pessoa já respondeu.

/** O que a pessoa escreveu no caderno: a letra marcada e, para corrigir, a letra certa. */
export type ExamMark = { number: number; letter: string; answer: string };
export type MyExam = { path: string; right: number[]; wrong: number[] };

/** A letra vem da posição da alternativa: o identificador dela pode não ser a letra. */
const letterSql = (option: string) => `substr('ABCDE',(SELECT count(*)::int FROM question_option o
    JOIN question_option chosen ON chosen.question_id=o.question_id AND chosen.id=${option}
    WHERE o.question_id=v.id AND o.position<=chosen.position),1)`;

/** Última resposta por questão, no estudo livre ou em treino e prova finalizados. */
const LAST_ANSWERS = `
  SELECT v.id,last.option_id=v.correct_option_id AS correct,
    ${letterSql("last.option_id")} AS letter,${letterSql("v.correct_option_id")} AS answer
  FROM (
    SELECT DISTINCT ON (version_id) version_id,option_id FROM (
      SELECT question_id AS version_id,option_id,updated_at AS at
      FROM answer WHERE owner_id=$1 AND question_id=ANY($2)
      UNION ALL
      SELECT i.version_id,i.option_id,p.finished_at
      FROM practice_item i JOIN practice_attempt p ON p.id=i.attempt_id
      WHERE p.owner_id=$1 AND p.state='COMPLETED' AND i.option_id IS NOT NULL AND i.version_id=ANY($2)
    ) answers ORDER BY version_id,at DESC
  ) last JOIN question_version v ON v.id=last.version_id`;

type LastAnswer = { id: string; correct: boolean; letter: string; answer: string };

async function lastAnswers(owner: string, editions: readonly PublicEdition[]): Promise<LastAnswer[]> {
  const versions = editions.flatMap((edition) => edition.questions.map((question) => question.versionId));
  return (await db.query<LastAnswer>(LAST_ANSWERS, [owner, versions])).rows;
}

/** As marcas da pessoa numa prova, na ordem do caderno. */
export async function examMarks(owner: string, edition: PublicEdition): Promise<ExamMark[]> {
  const last = new Map((await lastAnswers(owner, [edition])).map((row) => [row.id, row]));
  return edition.questions.flatMap(({ number, versionId }) => {
    const row = last.get(versionId);
    return row ? [{ number, letter: row.letter, answer: row.answer }] : [];
  });
}

export async function myExams(owner: string, editions: readonly PublicEdition[]): Promise<MyExam[]> {
  const last = new Map((await lastAnswers(owner, editions)).map((row) => [row.id, row.correct]));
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

  @Get("marks") async marks(@Req() req: ApiRequest) {
    const user = await requireIdentity(req);
    const path = req.query?.path;
    const edition = typeof path === "string" ? (await publicCatalog()).editionsByPath.get(path) : undefined;
    return { marks: edition ? await examMarks(user.id, edition) : fail("Prova não encontrada.", 404) };
  }
}
