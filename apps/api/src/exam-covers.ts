import { Controller, Get, Param, Res } from "@nestjs/common";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fail } from "./api-error.js";
import type { ApiResponse } from "./http-request.js";
import { publicCatalog, type PublicCatalog } from "./public-catalog.js";

// Capas das provas: a página 1 do PDF oficial, gerada por
// scripts/render-exam-covers.mjs em data/exam-covers, com o manifesto. A capa
// entra no mapa do acervo pelo SHA-256 do PDF da prova e só é servida enquanto
// a edição for pública, como os recortes das questões (ADR-019, item 5).

export type CoverImage = { url: string; width: number; height: number };
/** `titlePage` falso: a página 1 já é a questão 1 (POSCOMP 2026) e não abre o leque. */
export type ExamCover = { titlePage: boolean; images: CoverImage[] };

type ManifestImage = { file: string; width: number; height: number; sha256: string };
type ManifestCover = { document: string; pdfSha256: string; titlePage: boolean; images: ManifestImage[] };
type StoredImage = { pdfSha256: string; bytes: Buffer };

export type CoverStore = {
  /** Capa pelo SHA-256 do PDF da prova. */
  byExam: ReadonlyMap<string, ExamCover>;
  /** Bytes conferidos pelo SHA-256 da imagem, que é o nome no endereço. */
  images: ReadonlyMap<string, StoredImage>;
};

/** O nome é o hash: os bytes nunca mudam. O cache é de um dia para que uma retirada chegue logo. */
const COVER_CACHE = "public, max-age=86400";
const COVER_FILE = /^([a-f0-9]{64})\.webp$/;

const coverDirectory = () => process.env.EXAM_COVER_DIR || path.resolve("data", "exam-covers");
const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const coverUrl = (imageSha256: string) => `/api/exam-covers/${imageSha256}.webp`;

/**
 * Lê o manifesto e as imagens da pasta e confere o hash de cada uma. Uma
 * imagem que não confere é erro de empacotamento e interrompe a leitura; sem
 * manifesto, não há capas e a web desenha as suas.
 */
export async function readCoverStore(directory = coverDirectory()): Promise<CoverStore> {
  const text = await readFile(path.join(directory, "manifest.json"), "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  const byExam = new Map<string, ExamCover>();
  const images = new Map<string, StoredImage>();
  if (text === null) return { byExam, images };
  for (const cover of (JSON.parse(text) as { covers: ManifestCover[] }).covers) {
    for (const image of cover.images) {
      const bytes = await readFile(path.join(directory, path.basename(image.file)));
      if (sha256(bytes) !== image.sha256) throw new Error(`Capa ${image.file}: o conteúdo não confere com o manifesto.`);
      images.set(image.sha256, { pdfSha256: cover.pdfSha256, bytes });
    }
    byExam.set(cover.pdfSha256, {
      titlePage: cover.titlePage,
      images: cover.images.map(({ sha256: imageSha256, width, height }) => ({ url: coverUrl(imageSha256), width, height })),
    });
  }
  return { byExam, images };
}

let store: Promise<CoverStore> | null = null;

/** Capas lidas uma vez por processo: só mudam com uma nova versão do repositório. */
export function examCovers(): Promise<CoverStore> {
  if (!store) {
    const loading = readCoverStore();
    store = loading;
    loading.catch(() => { if (store === loading) store = null; });
  }
  return store;
}

function isPublicExam(catalog: PublicCatalog, pdfSha256: string): boolean {
  return catalog.tracks.some((track) => track.editions.some((edition) => edition.examSha256 === pdfSha256));
}

/** Leitura pública, sem sessão: só a capa de uma edição com página pública. */
@Controller("api/exam-covers")
export class ExamCoversController {
  @Get(":file") async cover(@Param("file") file: string, @Res() res: ApiResponse) {
    const notFound = (): never => fail("Capa não encontrada.", 404);
    const imageSha256 = COVER_FILE.exec(file)?.[1] ?? notFound();
    const image = (await examCovers()).images.get(imageSha256) ?? notFound();
    if (!isPublicExam(await publicCatalog(), image.pdfSha256)) notFound();
    res.setHeader("Content-Type", "image/webp");
    res.setHeader("Content-Length", image.bytes.length);
    res.setHeader("Cache-Control", COVER_CACHE);
    res.send(image.bytes);
  }
}

/** Só a folha de rosto de edições públicas. Algumas provas começam na questão 1. */
export async function titlePages(track: string | null) {
  const pages = new Map<string, CoverImage>();
  const [catalog, covers] = await Promise.all([publicCatalog(), examCovers()]);
  for (const course of catalog.tracks) {
    if (track && track !== course.id) continue;
    for (const exam of course.editions) {
      const cover = covers.byExam.get(exam.examSha256);
      if (cover?.titlePage && cover.images[0]) pages.set(exam.sourceId, cover.images[0]);
    }
  }
  return pages;
}
