// Cadernos do ENEM, lidos da listagem oficial do Inep por tools/build_enem.py.
// As questões ainda não estão no acervo: cada caderno leva ao PDF oficial.
import { plural } from "./archive.js";

const raw = window.ENEM ?? { source: "", cadernos: [] };

/** Página do Inep de onde saíram os cadernos. */
export const ENEM_SOURCE = raw.source;

/**
 * Exemplo da seção das cores, conferido nos microdados e nos PDFs (tools/build_enem.py):
 * em quantas das questões comparadas o número muda de um caderno para o outro, e a
 * primeira frase da questão mostrada nos recortes.
 * @type {{ year: number, day: number, compared: number, renumbered: number, opening: string } | null}
 */
export const ENEM_COLOR_EXAMPLE = raw.colorExample ?? null;

/**
 * @typedef {{ year: number, day: number, caderno: number, color: string, prova: string,
 *   gabarito: string | null, cover: string, reference: boolean, areas: string[], path: string,
 *   example?: { number: number, image: string } }} EnemCaderno
 * `day` 0 é a prova única de 1998 a 2008. `reference` marca o caderno azul de cada dia,
 * o que aparece na estante; os outros servem à seção das cores. `example` é o recorte do
 * começo da questão do exemplo das cores, nos dois cadernos comparados.
 */
/** @type {EnemCaderno[]} */
export const ENEM_CADERNOS = raw.cadernos.map((c) => ({ ...c, path: `/enem/${c.year}/${c.day ? `dia-${c.day}` : "prova"}/caderno-${c.caderno}` }));

const reference = ENEM_CADERNOS.filter((c) => c.reference).sort((a, b) => b.year - a.year || a.day - b.day);
const years = [...new Set(reference.map((c) => c.year))];

export const ENEM_FACTS = { editions: years.length, first: Math.min(...years), last: Math.max(...years) };

/** Prateleiras da página: um caderno por dia de prova, do mais novo ao mais antigo. */
export const ENEM_SHELVES = [
  { id: "dia-1", title: "1º dia", cadernos: reference.filter((c) => c.day === 1) },
  { id: "dia-2", title: "2º dia", cadernos: reference.filter((c) => c.day === 2) },
  { id: "prova-unica", title: "Prova única", cadernos: reference.filter((c) => c.day === 0) },
].filter((shelf) => shelf.cadernos.length);

/** Leque da dobra: os cinco cadernos mais recentes, alternando os dias. */
export const ENEM_FAN = reference.filter((c) => c.day > 0).slice(0, 5).map((c) => c.path);

/** Os cadernos de cores diferentes do mesmo dia, para a seção das cores. */
export const ENEM_COLORS = (() => {
  const others = ENEM_CADERNOS.filter((c) => !c.reference && c.day === 1);
  if (!others.length) return [];
  const { year } = others[0];
  return ENEM_CADERNOS.filter((c) => c.year === year && c.day === 1).sort((a, b) => a.caderno - b.caderno);
})();

/** "Linguagens, Redação e Ciências Humanas". */
export const areasText = (areas) => (areas.length > 1 ? `${areas.slice(0, -1).join(", ")} e ${areas.at(-1)}` : areas[0] ?? "");

/**
 * Áreas de um dia ao longo dos anos, em trechos contíguos com as mesmas áreas:
 * [{ from: 2017, to: 2026, areas: [...] }, { from: 2009, to: 2016, areas: [...] }].
 * A divisão por dia mudou; o texto vem da capa de cada caderno.
 */
export function areaSpans(cadernos) {
  const spans = [];
  for (const c of cadernos) {
    const key = c.areas.join("|");
    const last = spans.at(-1);
    if (last && last.key === key) last.from = c.year;
    else spans.push({ key, from: c.year, to: c.year, areas: c.areas });
  }
  return spans.filter((span) => span.areas.length);
}

/** "18 cadernos, 2009–2026 · caderno 1, azul": o caderno e a cor vão no título da estante, não em cada capa. */
export const shelfMeta = (cadernos) => {
  const list = cadernos.map((c) => c.year);
  const [{ caderno, color }] = cadernos;
  const same = cadernos.every((c) => c.caderno === caderno && c.color === color);
  const which = !same ? "" : caderno ? ` · caderno ${caderno}, ${color.toLowerCase()}` : ` · prova ${color.toLowerCase()}`;
  return `${plural(cadernos.length, "caderno", "cadernos")}, ${Math.min(...list)}–${Math.max(...list)}${which}`;
};
