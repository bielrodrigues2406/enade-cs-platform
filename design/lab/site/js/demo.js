// Progresso de DEMONSTRAÇÃO para o app logado. As questões são reais; quem
// respondeu, quando e o que acertou é inventado e aparece marcado na tela.
import { EDITIONS, editionByPath } from "./archive.js";

export const DEMO = {
  context: "poscomp",
  edition: "/poscomp/2024",
  current: 24,
  elapsedSeconds: 41 * 60 + 7,
  lastSession: "há 2 dias",
};

/** Gerador determinístico, para o exemplo ser sempre o mesmo. */
function random(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Respostas de exemplo: POSCOMP 2023 inteiro e POSCOMP 2024 até a questão 23. */
export function demoAnswers() {
  const answers = new Map();
  const rand = random(2024);
  const fill = (edition, until, hitRate) => {
    for (const q of edition.questions) {
      if (q.n >= until) continue;
      const right = rand() < hitRate;
      const wrongLetter = q.options.map(([l]) => l).find((l) => l !== q.answer);
      answers.set(q.id, { choice: right ? q.answer : wrongLetter, struck: new Set(), checked: true, demo: true, days: Math.floor(rand() * 12) + 1 });
    }
  };
  fill(editionByPath("/poscomp/2023"), Infinity, 0.64);
  fill(editionByPath(DEMO.edition), DEMO.current, 0.74);
  return answers;
}

/** Fila de revisão: erros recentes primeiro, depois acertos que voltam no intervalo. */
export function reviewQueue(answers, limit = 6) {
  const rows = [];
  for (const edition of EDITIONS.filter((e) => e.track === "poscomp")) {
    for (const q of edition.questions) {
      const s = answers.get(q.id);
      if (!s?.checked) continue;
      const right = s.choice === q.answer;
      if (!right && s.days <= 6) rows.push({ q, reason: `errou há ${s.days} ${s.days === 1 ? "dia" : "dias"}`, kind: "erro", order: s.days });
      else if (right && s.days >= 10) rows.push({ q, reason: `acertou há ${s.days} dias, hora de rever`, kind: "intervalo", order: 20 + s.days });
    }
  }
  return rows.sort((a, b) => a.order - b.order).slice(0, limit);
}
