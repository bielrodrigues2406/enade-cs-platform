import { plural, type BookCover, type Shelf } from "./landing-collection";
import type { Program } from "./exam-tracks";

/** Questões que a pessoa acertou e errou por último em uma prova (GET /api/me/exams). */
export type MyExam = { path: string; right: number[]; wrong: number[] };
export type ExamProgress = {
  path: string;
  title: string;
  cover: BookCover | null;
  cells: { number: number; state: "right" | "wrong" | "blank" }[];
  summary: string;
  /** Onde continuar: a primeira em branco depois da última respondida. */
  next: { path: string; label: string };
};

/** As provas do curso; sem curso escolhido, só as que já têm resposta. */
export function examProgress({ track, books }: Shelf, program: Program | null, exams: readonly MyExam[]): ExamProgress[] {
  const mine = new Map(exams.map((exam) => [exam.path, exam]));
  const shown = program ? books.filter((book) => program.paths.includes(book.path))
    : track.programs?.length ? books.filter((book) => mine.has(book.path)) : books;
  return shown.map(({ path, year, degree, cover, numbers }) => {
    const exam = mine.get(path);
    const cells = numbers.map((number) => ({
      number, state: exam?.right.includes(number) ? "right" as const : exam?.wrong.includes(number) ? "wrong" as const : "blank" as const,
    }));
    const right = cells.filter((cell) => cell.state === "right").length;
    const answered = cells.filter((cell) => cell.state !== "blank").length;
    return {
      path, cover, cells,
      title: [`${track.family.name} ${year}`, program ? null : degree].filter(Boolean).join(" · "),
      summary: answered
        ? `${answered} de ${numbers.length} respondidas · ${plural(right, "certa", "certas")}`
        : plural(numbers.length, "questão", "questões"),
      next: nextStep(path, cells, answered),
    };
  });
}

function nextStep(path: string, cells: ExamProgress["cells"], answered: number): ExamProgress["next"] {
  if (!answered) return { path: `${path}/q${cells[0].number}`, label: "Começar" };
  const blanks = cells.filter((cell) => cell.state === "blank");
  const last = Math.max(...cells.filter((cell) => cell.state !== "blank").map((cell) => cell.number));
  const blank = blanks.find((cell) => cell.number > last) ?? blanks[0];
  return blank ? { path: `${path}/q${blank.number}`, label: `Continuar na ${blank.number}` } : { path, label: "Ver a prova" };
}
