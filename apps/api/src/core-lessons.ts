import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import type { CoreArea } from "./core-concepts.js";
import { publicAssetExists } from "./public-assets.js";
import { asRecord } from "./http-request.js";

// Lições da Biblioteca (LIB-2, ver docs/LIBRARY-LESSONS.md): uma por conceito do
// núcleo, com explicação, exemplo resolvido e conferido, erro comum e
// perguntas para fixar. "Como cai no ENADE" não fica aqui: a tela usa as
// questões que o núcleo já liga ao conceito.

const ROOT = process.env.STUDY_CONTENT_DIR || path.resolve("data");
const FIGURE = /^\/(figures|illustrations)\/[A-Za-z0-9-]+\.(svg|webp)$/;

export type Figure = { src: string; alt: string };
export type Lesson = {
  concept: string;
  body: string[];
  figure: Figure | null;
  example: { title: string; code: string | null; steps: string[]; check: string };
  mistake: string;
  recall: { q: string; a: string }[];
  /**
   * Modelo novo (revisão do Codex, §4), opcional enquanto as lições antigas não
   * forem refeitas: objetivo verificável, pré-requisitos, contraexemplo,
   * exercício de transferência com solução conferida e fontes realmente consultadas.
   */
  objective: string | null;
  prerequisites: string[];
  counterexample: { claim: string; why: string } | null;
  transfer: { prompt: string; steps: string[]; check: string } | null;
  /** Só o que foi aberto e lido para escrever a lição, com edição e seção; nunca a bibliografia recomendada. */
  sources: { title: string; edition: string; locator: string; url: string | null }[];
};
export type AreaLessons = { slug: string; cover: string | null; lessons: Map<string, Lesson> };

const text = (value: unknown, where: string, min: number, max: number) => {
  if (typeof value !== "string" || value.trim().length < min || value.length > max) throw new Error(`${where}: texto inválido.`);
  // Mesma regra de redação das questões geradas: sem travessão.
  if (value.includes("—")) throw new Error(`${where}: sem travessão.`);
  return value.trim();
};
const list = <T>(value: unknown, where: string, min: number, max: number, item: (v: unknown, w: string) => T): T[] => {
  if (!Array.isArray(value) || value.length < min || value.length > max) throw new Error(`${where}: de ${min} a ${max} itens.`);
  return value.map((v, i) => item(v, `${where}[${i}]`));
};

/** A imagem precisa existir onde a tela a busca, ou apareceria um quadro vazio. */
function image(src: unknown, where: string) {
  if (typeof src !== "string" || !FIGURE.test(src)) throw new Error(`${where}: caminho de imagem inválido.`);
  if (!publicAssetExists(src)) throw new Error(`${where}: ${src} não encontrado.`);
  return src;
}

function sourceUrl(value: unknown, where: string) {
  if (typeof value !== "string" || value.length > 300 || !/^https:\/\/[^\s]+$/.test(value)) throw new Error(`${where}: endereço https inválido.`);
  return value;
}

export function parseLessons(data: unknown, area: CoreArea, where: string): AreaLessons {
  const root = asRecord(data);
  if (root.slug !== area.slug) throw new Error(`${where}: slug diferente do núcleo.`);
  const concepts = new Set(area.concepts.map((c) => c.id));
  const lessons = new Map<string, Lesson>();
  list(root.lessons, `${where}.lessons`, 1, 20, (rawLesson, w) => {
    const l = asRecord(rawLesson);
    if (typeof l.concept !== "string" || !concepts.has(l.concept)) throw new Error(`${w}: conceito inexistente no núcleo.`);
    if (lessons.has(l.concept)) throw new Error(`${w}: lição repetida.`);
    const figureRaw = l.figure ? asRecord(l.figure) : null;
    const exampleRaw = asRecord(l.example);
    const counterexampleRaw = l.counterexample === undefined ? null : asRecord(l.counterexample);
    const transferRaw = l.transfer === undefined ? null : asRecord(l.transfer);
    lessons.set(l.concept, {
      concept: l.concept,
      body: list(l.body, `${w}.body`, 4, 8, (p, pw) => text(p, pw, 40, 900)),
      figure: figureRaw ? { src: image(figureRaw.src, `${w}.figure`), alt: text(figureRaw.alt, `${w}.figure.alt`, 20, 400) } : null,
      example: {
        title: text(exampleRaw.title, `${w}.example.title`, 5, 120),
        code: exampleRaw.code === undefined ? null : text(exampleRaw.code, `${w}.example.code`, 5, 1200),
        steps: list(exampleRaw.steps, `${w}.example.steps`, 2, 6, (s, sw) => text(s, sw, 10, 400)),
        // O que foi executado para conferir o exemplo; aparece na tela.
        check: text(exampleRaw.check, `${w}.example.check`, 20, 300),
      },
      mistake: text(l.mistake, `${w}.mistake`, 40, 600),
      recall: list(l.recall, `${w}.recall`, 2, 3, (rawRecall, rw) => {
        const r = asRecord(rawRecall);
        return { q: text(r.q, `${rw}.q`, 10, 200), a: text(r.a, `${rw}.a`, 2, 300) };
      }),
      objective: l.objective === undefined ? null : text(l.objective, `${w}.objective`, 20, 300),
      prerequisites: l.prerequisites === undefined ? [] : list(l.prerequisites, `${w}.prerequisites`, 1, 4, (id, pw) => {
        if (typeof id !== "string" || !concepts.has(id) || id === l.concept) throw new Error(`${pw}: pré-requisito fora do núcleo da área.`);
        return id;
      }),
      counterexample: counterexampleRaw === null ? null : {
        claim: text(counterexampleRaw.claim, `${w}.counterexample.claim`, 10, 200),
        why: text(counterexampleRaw.why, `${w}.counterexample.why`, 40, 900),
      },
      transfer: transferRaw === null ? null : {
        prompt: text(transferRaw.prompt, `${w}.transfer.prompt`, 40, 900),
        steps: list(transferRaw.steps, `${w}.transfer.steps`, 2, 6, (s, sw) => text(s, sw, 10, 500)),
        check: text(transferRaw.check, `${w}.transfer.check`, 20, 300),
      },
      sources: l.sources === undefined ? [] : list(l.sources, `${w}.sources`, 1, 5, (rawSource, rw) => {
        const r = asRecord(rawSource);
        return {
          title: text(r.title, `${rw}.title`, 5, 200),
          edition: text(r.edition, `${rw}.edition`, 2, 120),
          locator: text(r.locator, `${rw}.locator`, 2, 200),
          url: r.url === undefined ? null : sourceUrl(r.url, `${rw}.url`),
        };
      }),
    });
  });
  return { slug: area.slug, cover: root.cover === undefined ? null : image(root.cover, `${where}.cover`), lessons };
}

let cache: Promise<Map<string, AreaLessons>> | null = null;

/** Lido uma vez, como o núcleo: o conteúdo só muda com novo deploy. */
export function loadLessons(areas: CoreArea[]): Promise<Map<string, AreaLessons>> {
  cache ??= buildLessons(areas).catch((error) => { cache = null; throw error; });
  return cache;
}

async function buildLessons(areas: CoreArea[]) {
  const dir = path.join(ROOT, "lessons");
  const names = existsSync(dir) ? (await readdir(dir)).filter((n) => n.endsWith(".json")).sort() : [];
  const bySlug = new Map<string, AreaLessons>();
  for (const name of names) {
    const data = JSON.parse(await readFile(path.join(dir, name), "utf8"));
    const area = areas.find((a) => a.slug === data?.slug);
    if (!area) throw new Error(`${name}: área inexistente no núcleo.`);
    bySlug.set(area.slug, parseLessons(data, area, name));
  }
  return bySlug;
}
