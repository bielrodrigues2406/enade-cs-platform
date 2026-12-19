import { Body, Controller, Get, HttpCode, Post, Put, Req } from "@nestjs/common";
import { db } from "./database.js";
import { fail } from "./api-error.js";
import { requireIdentity } from "./session.js";
import { evaluateAchievements, type AchievementView } from "./achievements.js";
import { asRecord, type ApiRequest } from "./http-request.js";

// Engajamento (ENG-1): meta diária de questões, sequência e conquistas.
// Os dias seguem o horário de Brasília. Conta cada
// questão uma vez por dia, no estudo livre ou em treino/prova.

export const TIME_ZONE = "America/Sao_Paulo";
export const DEFAULT_GOAL = 5;

/** Questões distintas respondidas por dia (data local), dos últimos 400 dias. */
export async function dailyCounts(owner: string): Promise<Map<string, number>> {
  const rows = (await db.query<{ day: string; n: number }>(
    `WITH events AS (
       SELECT (answered_at AT TIME ZONE '${TIME_ZONE}')::date AS day,v.question_id AS q
       FROM answer_event e JOIN question_version v ON v.id=e.version_id
       WHERE e.owner_id=$1 AND e.origin='STUDY'
       UNION
       SELECT (i.updated_at AT TIME ZONE '${TIME_ZONE}')::date,i.question_id
       FROM practice_item i JOIN practice_attempt p ON p.id=i.attempt_id
       WHERE p.owner_id=$1 AND i.option_id IS NOT NULL)
     SELECT to_char(day,'YYYY-MM-DD') AS day,count(DISTINCT q)::int AS n FROM events
     WHERE day >= (now() AT TIME ZONE '${TIME_ZONE}')::date - 400 GROUP BY day`, [owner],
  )).rows;
  return new Map(rows.map((row) => [row.day, row.n]));
}

/** Data local "AAAA-MM-DD" de hoje, e aritmética simples de dias. */
export function localToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
}
export function addDays(day: string, delta: number) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}
/** Segunda-feira da semana do dia (a folga vale uma por semana). */
function weekOf(day: string) {
  const date = new Date(`${day}T12:00:00Z`);
  return addDays(day, -((date.getUTCDay() + 6) % 7));
}

/**
 * Sequência de dias com a meta batida, terminando hoje (ou ontem, se hoje
 * ainda não bateu). Um dia sem meta por semana é perdoado: não conta, mas
 * não quebra. Devolve também os dias perdoados, para a tela mostrar.
 */
export function currentStreak(counts: Map<string, number>, goal: number, today: string) {
  const met = (day: string) => (counts.get(day) ?? 0) >= goal;
  let day = met(today) ? today : addDays(today, -1);
  let streak = 0;
  const forgiven: string[] = [];
  for (let i = 0; i < 400; i++, day = addDays(day, -1)) {
    if (met(day)) { streak++; continue; }
    const week = weekOf(day);
    const usedThisWeek = forgiven.some((d) => weekOf(d) === week);
    // Só perdoa entre dias batidos: o dia anterior precisa ter meta.
    if (streak > 0 && !usedThisWeek && met(addDays(day, -1))) { forgiven.push(day); continue; }
    break;
  }
  return { streak, forgiven };
}

/** Maior sequência já feita (mesma regra da folga), para a conquista e o perfil. */
export function bestStreak(counts: Map<string, number>, goal: number, today: string) {
  let best = 0;
  for (const day of counts.keys())
    if ((counts.get(day) ?? 0) >= goal && day <= today)
      best = Math.max(best, currentStreak(counts, goal, day).streak);
  return best;
}

export async function goalOf(owner: string) {
  return (await db.query<{ daily_target: number }>(
    "SELECT daily_target FROM study_goal WHERE identity_id=$1", [owner],
  )).rows[0]?.daily_target ?? null;
}

export type Engagement = {
  goal: number; goalChosen: boolean; today: number; streak: number; best: number;
  /** Últimos 28 dias, do mais antigo a hoje: questões, meta batida e folga. */
  days: { day: string; count: number; met: boolean; forgiven: boolean }[];
  achievements: AchievementView[];
};

export async function engagement(owner: string): Promise<Engagement> {
  const [counts, chosenGoal] = await Promise.all([dailyCounts(owner), goalOf(owner)]);
  // Mantém o cálculo das séries históricas sem apresentar o padrão como uma escolha.
  const goal = chosenGoal ?? DEFAULT_GOAL;
  const today = localToday();
  const { streak, forgiven } = currentStreak(counts, goal, today);
  const best = Math.max(streak, bestStreak(counts, goal, today));
  const days = Array.from({ length: 28 }, (_, i) => addDays(today, i - 27)).map((day) => {
    const count = counts.get(day) ?? 0;
    return { day, count, met: count >= goal, forgiven: forgiven.includes(day) };
  });
  const achievements = await evaluateAchievements(owner, {
    best: chosenGoal === null ? 0 : best,
    metGoal: chosenGoal !== null && [...counts.values()].some((n) => n >= goal),
  });
  return { goal, goalChosen: chosenGoal !== null, today: counts.get(today) ?? 0, streak, best, days, achievements };
}

@Controller("api")
export class EngagementController {
  @Get("me/engagement") async get(@Req() req: ApiRequest) {
    const user = await requireIdentity(req);
    return engagement(user.id);
  }

  @Put("me/goal") async setGoal(@Req() req: ApiRequest, @Body() body: unknown) {
    const user = await requireIdentity(req);
    const target = Number(asRecord(body).dailyTarget);
    if (!Number.isInteger(target) || target < 1 || target > 50) fail("Escolha uma meta de 1 a 50 questões por dia.", 400);
    await db.query(
      `INSERT INTO study_goal(identity_id,daily_target) VALUES($1,$2)
       ON CONFLICT(identity_id) DO UPDATE SET daily_target=$2,updated_at=clock_timestamp()`, [user.id, target],
    );
    return engagement(user.id);
  }

  /** O aviso animado já apareceu: não repete. */
  @Post("me/achievements/seen") @HttpCode(200) async seen(@Req() req: ApiRequest) {
    const user = await requireIdentity(req);
    await db.query("UPDATE achievement_unlock SET seen_at=clock_timestamp() WHERE identity_id=$1 AND seen_at IS NULL", [user.id]);
    return { status: "SEEN" };
  }
}
