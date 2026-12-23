import type { Edition } from "./exam.types";
import { courseLabel, type Program } from "./exam-tracks";

/** Provas completas de um curso, da mais recente para a mais antiga. */
export type EditionGroup = { key: string; name: string; detail: string | null; editions: Edition[] };

export const editionCourse = (edition: Pick<Edition, "modality"> & { area?: string | null }) => courseLabel(edition.modality, edition.area);

/**
 * Separa as provas por curso, na ordem dos cursos da trilha. Provas sem curso
 * cadastrado (cadernos compartilhados, edições antigas) vêm no fim, na ordem
 * em que a API as entrega.
 */
export function groupEditions(editions: readonly Edition[], programs: readonly Program[]): EditionGroup[] {
  const groups = new Map<string, EditionGroup>();
  for (const edition of editions) {
    const course = editionCourse(edition);
    // "Bacharelado" e "Licenciatura" são o grau de Ciência da Computação; os outros cursos já vêm pelo nome.
    const program = programs.find((candidate) => candidate.degree === course || candidate.name === course);
    const group = groups.get(course)
      ?? { key: course, name: program?.name ?? course, detail: program?.degree ?? null, editions: [] };
    group.editions.push(edition);
    groups.set(course, group);
  }
  const position = (group: EditionGroup) => {
    const index = programs.findIndex((program) => program.name === group.name && program.degree === group.detail);
    return index < 0 ? programs.length : index;
  };
  return [...groups.values()].sort((a, b) => position(a) - position(b));
}

/** Quais questões da prova não têm objetiva publicada; vazio quando não falta nenhuma. */
export function missingLabel(edition: Pick<Edition, "missing">) {
  const list = edition.missing;
  if (!list.length) return "";
  if (list.length === 1) return `Questão ${list[0]} indisponível nesta edição.`;
  const names = list.length > 3
    ? `${list.length} questões`
    : `Questões ${list.slice(0, -1).join(", ")} e ${list.at(-1)}`;
  return `${names} indisponíveis nesta edição.`;
}
