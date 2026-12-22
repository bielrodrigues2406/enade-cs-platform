import { test } from "node:test";
import assert from "node:assert/strict";
import { examProgress, type MyExam } from "../apps/web/src/exam-progress.js";
import type { Shelf } from "../apps/web/src/landing-collection.js";

const book = (year: number, numbers = [1, 2, 4, 5]) => ({ path: `/enade/computacao/${year}`, year, degree: "Bacharelado", numbers, cover: null, firstPath: "" });
const program = { id: "bacharelado", name: "Ciência da Computação", degree: "Bacharelado", paths: ["/enade/computacao/2021", "/enade/computacao/2017"] };
const shelf = (programs?: (typeof program)[]) =>
  ({ track: { family: { name: "ENADE" }, programs }, books: [book(2021), book(2017), book(2005)] }) as unknown as Shelf;
const mine = (right: number[], wrong: number[], year = 2021): MyExam => ({ path: `/enade/computacao/${year}`, right, wrong });

test("a prova começa na primeira questão publicada e continua depois da última respondida", () => {
  const [fresh] = examProgress(shelf([program]), program, []);
  assert.deepEqual(fresh.next, { path: "/enade/computacao/2021/q1", label: "Começar" });
  assert.equal(fresh.summary, "4 questões");
  const [started] = examProgress(shelf([program]), program, [mine([2], [4])]);
  assert.deepEqual(started.next, { path: "/enade/computacao/2021/q5", label: "Continuar na 5" });
  assert.equal(started.summary, "2 de 4 respondidas · 1 certa");
  assert.deepEqual(started.cells.map((cell) => cell.state), ["blank", "right", "wrong", "blank"]);
});

test("sem branco adiante volta ao primeiro que ficou; completa, abre a prova", () => {
  assert.equal(examProgress(shelf([program]), program, [mine([2, 4, 5], [])])[0].next.label, "Continuar na 1");
  assert.deepEqual(examProgress(shelf([program]), program, [mine([1, 2, 4, 5], [])])[0].next, { path: "/enade/computacao/2021", label: "Ver a prova" });
});

test("o curso limita as provas; sem curso, só as respondidas; trilha sem cursos mostra todas", () => {
  const paths = (...args: Parameters<typeof examProgress>) => examProgress(...args).map((row) => row.path.slice(-4));
  assert.deepEqual(paths(shelf([program]), program, []), ["2021", "2017"]);
  assert.deepEqual(paths(shelf([program]), null, [mine([1], [], 2005)]), ["2005"]);
  assert.deepEqual(paths(shelf(), null, []), ["2021", "2017", "2005"]);
});
