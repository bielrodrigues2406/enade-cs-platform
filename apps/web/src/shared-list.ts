/**
 * Lista de questões que cabe em um link. Tudo fica depois do "#", que o
 * navegador não envia ao servidor: o Caderno não guarda a lista nem sabe quem
 * a recebeu.
 *   /lista#t=Grafos&q=enade/computacao/2021-bacharelado:12,15;poscomp/2024:3
 * O link leva o endereço público de cada questão, e não a versão: se o texto de
 * uma questão for corrigido, a lista abre a versão corrigida.
 */
export type SharedList = { title: string; questions: string[] };

export const LIST_PATH = "/lista";
/** O treino aceita até 30 questões escolhidas (POST /api/practice). */
export const LIST_LIMIT = 30;
export const LIST_TITLE_LIMIT = 60;

const GROUP = /^([a-z0-9]+(?:[-/][a-z0-9]+)*):(\d{1,3}(?:,\d{1,3})*)$/;
const QUESTION = /^\/(.+)\/q(\d{1,3})$/;
// Controles e marcas de direção não têm uso em um nome e podem esconder texto.
const INVISIBLE = /[\p{Cc}\p{Cf}]/gu;

export function listTitle(value: string): string {
  return [...value.replace(INVISIBLE, " ").replace(/\s+/g, " ").trim()].slice(0, LIST_TITLE_LIMIT).join("").trim();
}

export function listAddress(list: SharedList): string {
  const groups: { edition: string; numbers: string[] }[] = [];
  for (const path of list.questions.slice(0, LIST_LIMIT)) {
    const match = QUESTION.exec(path);
    if (!match) continue;
    const [, edition, number] = match;
    const last = groups.at(-1);
    if (last?.edition === edition) last.numbers.push(number);
    else groups.push({ edition, numbers: [number] });
  }
  const title = listTitle(list.title);
  const questions = groups.map((group) => `${group.edition}:${group.numbers.join(",")}`).join(";");
  return `${LIST_PATH}#${title ? `t=${encodeURIComponent(title)}&` : ""}q=${questions}`;
}

/** Lê o que vem depois do "#". Entrada não confiável: o que não for endereço de questão é descartado. */
export function parseSharedList(hash: string): SharedList | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const questions = new Set<string>();
  for (const part of (params.get("q") ?? "").split(";")) {
    const match = GROUP.exec(part);
    if (!match) continue;
    for (const number of match[2].split(",")) questions.add(`/${match[1]}/q${Number(number)}`);
  }
  return questions.size ? { title: listTitle(params.get("t") ?? ""), questions: [...questions].slice(0, LIST_LIMIT) } : null;
}
