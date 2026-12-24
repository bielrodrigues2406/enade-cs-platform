import { Controller, Get, Param, Res } from "@nestjs/common";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fail } from "./api-error.js";
import type { ApiResponse } from "./http-request.js";
import { publicCatalog, type PublicEdition } from "./public-catalog.js";

// O caderno inteiro de uma prova, para abrir e folhear (ADR-025): as páginas do
// PDF oficial em imagens e onde cada questão está. Gerado por
// scripts/render-exam-pages.mjs em data/exam-pages. Como as capas, só é servido
// enquanto a edição for pública.

/** [esquerda, topo, largura, altura], em fração da página. */
type Box = [number, number, number, number];
type Place = { page: number; box: Box };
type PrintedQuestion = { number: number; areas: Place[]; letters: Record<string, Place> };
type Manifest = {
  examSha256: string; width: number; height: number;
  pages: { file: string; sha256: string }[];
  questions: PrintedQuestion[];
};
type StoredPage = { examSha256: string; file: string };

export type BookletStore = {
  /** Caderno pelo SHA-256 do PDF da prova. */
  byExam: ReadonlyMap<string, Manifest>;
  /** O nome no endereço é o SHA-256 da imagem. */
  pages: ReadonlyMap<string, StoredPage>;
};

/** Um dia, como as capas: uma retirada chega logo. */
const PAGE_CACHE = "public, max-age=86400";
const PAGE_FILE = /^([a-f0-9]{64})\.webp$/;
const SHA256 = /^[a-f0-9]{64}$/;

const bookletDirectory = () => process.env.EXAM_PAGES_DIR || path.resolve("data", "exam-pages");

/** Só os manifestos ficam na memória. As imagens são lidas do disco quando alguém abre a página. */
export async function readBookletStore(directory = bookletDirectory()): Promise<BookletStore> {
  const byExam = new Map<string, Manifest>();
  const pages = new Map<string, StoredPage>();
  const entries = await readdir(directory, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  for (const entry of entries.filter((item) => item.isDirectory())) {
    const folder = path.join(directory, entry.name);
    const manifest = JSON.parse(await readFile(path.join(folder, "manifest.json"), "utf8")) as Manifest;
    byExam.set(manifest.examSha256, manifest);
    for (const { file, sha256 } of manifest.pages)
      pages.set(sha256, { examSha256: manifest.examSha256, file: path.join(folder, path.basename(file)) });
  }
  return { byExam, pages };
}

let store: Promise<BookletStore> | null = null;

/** Lido uma vez por processo: só muda com uma nova versão do repositório. */
function examBooklets(): Promise<BookletStore> {
  if (!store) {
    const loading = readBookletStore();
    store = loading;
    loading.catch(() => { if (store === loading) store = null; });
  }
  return store;
}

/** Endereço do caderno, quando as páginas da prova já foram geradas. */
export async function bookletUrl({ examSha256 }: PublicEdition): Promise<string | null> {
  return (await examBooklets()).byExam.has(examSha256) ? `/api/exam-booklets/${examSha256}` : null;
}

/** Só as questões publicadas ganham endereço. As demais aparecem na página, como foram impressas. */
export function bookletView({ width, height, pages, questions }: Manifest, edition: PublicEdition) {
  const published = new Map(edition.questions.map((question) => [question.number, question]));
  return {
    width, height,
    pages: pages.map(({ sha256 }) => `/api/exam-pages/${sha256}.webp`),
    questions: questions.flatMap((printed) => {
      const question = published.get(printed.number);
      return question ? [{ ...printed, path: question.path, subject: question.subject ?? question.topic }] : [];
    }),
  };
}

async function publicEditionOf(examSha256: string): Promise<PublicEdition | undefined> {
  return (await publicCatalog()).tracks.flatMap((track) => track.editions).find((edition) => edition.examSha256 === examSha256);
}

/** Leitura pública, sem sessão. */
@Controller("api")
export class ExamBookletsController {
  @Get("exam-booklets/:exam") async booklet(@Param("exam") exam: string) {
    const notFound = (): never => fail("Caderno não encontrado.", 404);
    const manifest = SHA256.test(exam) ? (await examBooklets()).byExam.get(exam) : undefined;
    const edition = manifest && await publicEditionOf(exam);
    return manifest && edition ? bookletView(manifest, edition) : notFound();
  }

  @Get("exam-pages/:file") async page(@Param("file") file: string, @Res() res: ApiResponse) {
    const notFound = (): never => fail("Página não encontrada.", 404);
    const page = (await examBooklets()).pages.get(PAGE_FILE.exec(file)?.[1] ?? notFound()) ?? notFound();
    if (!await publicEditionOf(page.examSha256)) notFound();
    const bytes = await readFile(page.file);
    res.setHeader("Content-Type", "image/webp");
    res.setHeader("Content-Length", bytes.length);
    res.setHeader("Cache-Control", PAGE_CACHE);
    res.send(bytes);
  }
}
