import { Body, Controller, HttpCode, Post, Req } from "@nestjs/common";
import { fail } from "./api-error.js";
import { db } from "./database.js";
import { familyEnabledSql } from "./exam-families.js";
import { asRecord, type ApiRequest } from "./http-request.js";
import { requireIdentity } from "./session.js";

type Attempt = { letter: string; correct: boolean };
type QuestionRef = { id: string; title: string; questionNumber: number | null };
type StudyResult = QuestionRef & { first: Attempt; last: Attempt };

// bigserial pode ultrapassar o inteiro seguro do JavaScript. Mantenha os IDs como texto.
function validEventId(id: unknown): id is string {
  return typeof id === "string" && /^[1-9]\d{0,18}$/.test(id) && BigInt(id) <= 9223372036854775807n;
}

function selection(body: unknown): string[] {
  const { eventIds } = asRecord(body);
  if (!Array.isArray(eventIds) || eventIds.length < 1 || eventIds.length > 1000 || !eventIds.every(validEventId)) {
    return fail("Selecione de 1 a 1000 respostas válidas.", 400);
  }
  return eventIds;
}

@Controller("api/study-results")
export class StudyResultsController {
  @Post()
  @HttpCode(200)
  async results(@Req() req: ApiRequest, @Body() body: unknown): Promise<{ items: StudyResult[] }> {
    const user = await requireIdentity(req);
    // Só os envios confirmados nesta seleção, sem misturar outras abas ou o histórico.
    // A ordem das alternativas é a mesma da questão, mesmo se o id não for a letra.
    const { rows } = await db.query<QuestionRef & Attempt>(
      `SELECT v.id, v.title, v.source_question_number AS "questionNumber", e.correct,
          substr('ABCDE', array_position(ARRAY(
            SELECT o.id FROM question_option o WHERE o.question_id=v.id ORDER BY o.position
          ), e.option_id), 1) AS letter
       FROM answer_event e JOIN question_version v ON v.id=e.version_id
       WHERE e.owner_id=$1 AND e.id=ANY($2::bigint[]) AND e.origin='STUDY'
         AND v.editorial_status='PUBLISHED' AND ${familyEnabledSql("v")}
       ORDER BY e.id`,
      [user.id, selection(body)],
    );
    const results = new Map<string, StudyResult>();
    for (const { letter, correct, ...question } of rows) {
      const attempt = { letter, correct };
      const result = results.get(question.id);
      if (result) result.last = attempt;
      else results.set(question.id, { ...question, first: attempt, last: attempt });
    }
    return { items: [...results.values()] };
  }
}
