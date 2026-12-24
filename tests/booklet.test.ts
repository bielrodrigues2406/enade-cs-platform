import { test } from "node:test";
import assert from "node:assert/strict";
import {
  centering, neighbour, openingAt, pagesLabel, turningBetween, writingOn, zonesOn, type BookletQuestion, type ExamMark,
} from "../apps/web/src/booklet.js";
import { BookletPages } from "../apps/web/src/booklet-pages.js";
import { PageGrip } from "../apps/web/src/page-grip.js";

// O caderno aberto (ADR-025), sem navegador: páginas à vista, a folha que vira,
// a tinta em cada página e o que acontece quando a folha é solta no meio.

const TOTAL = 8;
const letter = (page: number, top: number) => ({ page, box: [0.05, top, 0.02, 0.01] as [number, number, number, number] });
const QUESTION: BookletQuestion = {
  number: 5, path: "/enade/computacao/2021/q5", subject: "Redes",
  areas: [{ page: 4, box: [0, 0.1, 1, 0.9] }, { page: 5, box: [0, 0.1, 1, 0.3] }],
  letters: { A: letter(5, 0.2), B: letter(5, 0.25), C: letter(5, 0.3) },
};
const booklet = { width: 1080, height: 1485, pages: Array.from({ length: TOTAL }, (_, index) => `/p${index + 1}.webp`), questions: [QUESTION] };

test("the odd page stays on the right; covers stand alone; a narrow screen shows one page", () => {
  assert.deepEqual(openingAt(1, TOTAL, true), { left: null, right: 1 });
  assert.deepEqual(openingAt(4, TOTAL, true), { left: 4, right: 5 });
  assert.deepEqual(openingAt(5, TOTAL, true), { left: 4, right: 5 });
  assert.deepEqual(openingAt(TOTAL, TOTAL, true), { left: 8, right: null });
  assert.deepEqual(openingAt(4, TOTAL, false), { left: null, right: 4 });
});

test("the neighbours skip what is already in view and stop at both covers", () => {
  const middle = openingAt(4, TOTAL, true);
  assert.equal(neighbour(middle, TOTAL, 1), 6);
  assert.equal(neighbour(middle, TOTAL, -1), 3);
  assert.equal(neighbour(openingAt(1, TOTAL, true), TOTAL, -1), null);
  assert.equal(neighbour(openingAt(TOTAL, TOTAL, true), TOTAL, 1), null);
});

test("the leaf carries the page it hides on the front and the next one on the back", () => {
  assert.deepEqual(turningBetween(openingAt(2, TOTAL, true), openingAt(4, TOTAL, true)), { left: 2, right: 5, front: 3, back: 4 });
  assert.deepEqual(turningBetween(openingAt(2, TOTAL, false), openingAt(3, TOTAL, false)), { left: null, right: 3, front: 2, back: null });
});

test("a closed booklet is centred by its only visible side", () => {
  assert.equal(centering(openingAt(1, TOTAL, true), true), -0.5);
  assert.equal(centering(openingAt(4, TOTAL, true), true), 0);
  assert.equal(centering(openingAt(TOTAL, TOTAL, true), true), 0.5);
  assert.equal(centering(openingAt(1, TOTAL, false), false), 0);
});

test("the label names the covers and the pages in view", () => {
  assert.equal(pagesLabel(openingAt(1, TOTAL, true), TOTAL), "Capa");
  assert.equal(pagesLabel(openingAt(4, TOTAL, true), TOTAL), "Páginas 4 e 5 de 8");
  assert.equal(pagesLabel(openingAt(4, TOTAL, false), TOTAL), "Página 4 de 8");
  assert.equal(pagesLabel(openingAt(TOTAL, TOTAL, true), TOTAL), "Contracapa");
});

test("a question on two pages starts on the first and continues on the second", () => {
  assert.deepEqual(zonesOn([QUESTION], 4).map(({ start }) => start), [true]);
  assert.deepEqual(zonesOn([QUESTION], 5).map(({ start }) => start), [false]);
  assert.deepEqual(zonesOn([QUESTION], 6), []);
});

test("the ink lands on the marked letter; a mistake also circles the right one", () => {
  const marks = (mark: ExamMark) => new Map([[mark.number, mark]]);
  const right = writingOn([QUESTION], marks({ number: 5, letter: "B", answer: "B" }), 5);
  assert.deepEqual(right, [{ box: QUESTION.letters.B.box, pen: { chosen: true, verdict: "right" } }]);
  const wrong = writingOn([QUESTION], marks({ number: 5, letter: "C", answer: "A" }), 5);
  assert.deepEqual(wrong.map(({ box, pen }) => [box, pen.verdict]), [[QUESTION.letters.C.box, "wrong"], [QUESTION.letters.A.box, "key"]]);
  assert.deepEqual(writingOn([QUESTION], marks({ number: 5, letter: "B", answer: "B" }), 4), [], "as letras estão na outra página");
  assert.deepEqual(writingOn([QUESTION], marks({ number: 5, letter: "E", answer: "E" }), 5), [], "letra não localizada");
});

/** Quadros de animação à mão: a folha só anda quando o teste manda. */
function openPages({ spread = true, motionless = false } = {}) {
  let frame: FrameRequestCallback | null = null, settled = 0;
  Object.assign(globalThis, {
    requestAnimationFrame: (callback: FrameRequestCallback) => { frame = callback; return 1; },
    cancelAnimationFrame: () => { frame = null; },
  });
  const pages = new BookletPages(() => motionless, () => settled++);
  pages.booklet.set(booklet);
  pages.spread.set(spread);
  return { pages, land: () => frame?.(performance.now() + 10_000), settled: () => settled };
}

test("turning shows the destination at once and lands when the animation ends", () => {
  const { pages, land, settled } = openPages();
  pages.step(1);
  assert.deepEqual(pages.leaf(), { left: null, right: 3, front: 1, back: 2 });
  assert.deepEqual(pages.destination(), { left: 2, right: 3 });
  assert.deepEqual(pages.opening(), { left: null, right: 1 });
  land();
  assert.equal(pages.leaf(), null);
  assert.deepEqual(pages.opening(), { left: 2, right: 3 });
  assert.equal(settled(), 1);
});

test("asking for another page finishes the leaf in the air instead of waiting", () => {
  const { pages, land } = openPages();
  pages.step(1);
  pages.step(1);
  assert.deepEqual(pages.opening(), { left: 2, right: 3 });
  land();
  assert.deepEqual(pages.opening(), { left: 4, right: 5 });
});

test("the leaf follows the finger and goes back when let go too early", () => {
  const { pages, land } = openPages();
  assert.equal(pages.lift(2), true);
  pages.carry(-0.5);
  assert.ok(Math.abs(pages.turn.position() - 1 / 3) < 1e-9, "borda a meia página: 60 graus");
  pages.release(false);
  land();
  assert.deepEqual(pages.opening(), { left: null, right: 1 });
  assert.equal(pages.leaf(), null);
});

test("pulling backwards starts with the leaf on the other side; one page leaves edge-on", () => {
  const { pages } = openPages();
  pages.place(4);
  pages.lift(3);
  assert.equal(pages.progress(), 0);
  pages.carry(2);
  assert.equal(pages.progress(), 1);
  const phone = openPages({ spread: false }).pages;
  phone.lift(2);
  phone.carry(-1);
  assert.equal(phone.turn.position(), 0.5);
  assert.equal(phone.progress(), 1);
});

test("with reduced motion the page changes without a leaf", () => {
  const { pages } = openPages({ motionless: true });
  pages.goTo(5);
  assert.equal(pages.leaf(), null);
  assert.deepEqual(pages.opening(), { left: 4, right: 5 });
});

test("after a drag, only the click that comes with the release is ignored", async () => {
  const { pages } = openPages();
  const grip = new PageGrip(pages, () => 500, () => false);
  const event = (type: string, clientX: number) =>
    ({ type, clientX, clientY: 0, timeStamp: clientX, button: 0, isPrimary: true, currentTarget: { setPointerCapture() {} } }) as unknown as PointerEvent;
  Object.assign(globalThis, { visualViewport: null });
  grip.press(event("pointerdown", 400));
  grip.move(event("pointermove", 200));
  grip.drop(event("pointerup", 200));
  assert.equal(grip.dragged, true);
  await new Promise((resolve) => setTimeout(resolve));
  assert.equal(grip.dragged, false);
});

/** Um gesto na horizontal, em pixels, com a página de 500 px. */
function swipe(path: number[], ms: number) {
  Object.assign(globalThis, { visualViewport: null });
  const { pages, land } = openPages();
  pages.place(4);
  const grip = new PageGrip(pages, () => 500, () => false);
  const event = (type: string, clientX: number, timeStamp: number) =>
    ({ type, clientX, clientY: 0, timeStamp, button: 0, isPrimary: true, pointerId: 1, currentTarget: { setPointerCapture() {} } }) as unknown as PointerEvent;
  grip.press(event("pointerdown", path[0], 0));
  path.slice(1).forEach((x, index) => grip.move(event("pointermove", x, ms * (index + 1) / path.length)));
  grip.drop(event("pointerup", path.at(-1)!, ms));
  land();
  return pages.opening();
}

test("a quick flick turns the leaf; a short slow pull or a quick change of mind does not", () => {
  const stay = { left: 4, right: 5 };
  assert.deepEqual(swipe([400, 380, 300], 120), { left: 6, right: 7 });
  assert.deepEqual(swipe([100, 120, 200], 120), { left: 2, right: 3 });
  assert.deepEqual(swipe([400, 380, 300], 2000), stay);
  assert.deepEqual(swipe([400, 380, 600], 120), stay);
});
