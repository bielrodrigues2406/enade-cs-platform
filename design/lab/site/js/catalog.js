// Exames e cursos que o seletor oferece. Só "available" tem questões no acervo;
// os demais aparecem como "em preparação" para mostrar como a lista cresce.
import { TOTALS, plural } from "./archive.js";

export const CATALOG = [
  {
    family: "ENADE",
    note: "Exame Nacional de Desempenho dos Estudantes, do Inep",
    items: [
      { id: "enade-computacao", track: "enade-computacao", title: "ENADE Computação", name: "Computação", detail: "Ciência da Computação e Licenciatura" },
      { id: "enade-si", name: "Sistemas de Informação" },
      { id: "enade-ec", name: "Engenharia de Computação" },
      { id: "enade-ads", name: "Análise e Desenvolvimento de Sistemas", detail: "tecnólogo" },
      { id: "enade-redes", name: "Redes de Computadores", detail: "tecnólogo" },
      { id: "enade-gti", name: "Gestão da Tecnologia da Informação", detail: "tecnólogo" },
    ],
  },
  {
    family: "POSCOMP",
    note: "Exame Nacional para Ingresso na Pós-Graduação em Computação, da SBC",
    items: [{ id: "poscomp", track: "poscomp", title: "POSCOMP", name: "Computação", detail: "ingresso na pós-graduação" }],
  },
  {
    family: "PND",
    note: "Prova Nacional Docente",
    items: [{ id: "pnd-computacao", name: "Computação", detail: "licenciatura" }],
  },
];

export const ALL_ITEMS = CATALOG.flatMap((group) => group.items.map((item) => ({ ...item, family: group.family, available: Boolean(item.track) })));

export const itemById = (id) => ALL_ITEMS.find((item) => item.id === id);
export const itemByTrack = (track) => ALL_ITEMS.find((item) => item.track === track);

/** "274 questões em 4 provas, 2023–2026" ou "em preparação"; `short` omite os anos. */
export function itemMeta(item, { short = false } = {}) {
  if (!item.available) return "em preparação";
  const t = TOTALS.byTrack[item.track];
  const base = `${plural(t.questions, "questão", "questões")} em ${plural(t.editions, "prova", "provas")}`;
  return short ? base : `${base}, ${t.first}–${t.last}`;
}
