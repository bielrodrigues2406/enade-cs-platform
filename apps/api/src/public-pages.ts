import { Controller, Get, Param, Query } from "@nestjs/common";
import { db } from "./database.js";
import { fail } from "./api-error.js";
import { examCovers, type CoverStore } from "./exam-covers.js";
import { EXAM_FAMILIES, familyEnabledSql, type ExamFamilyId } from "./exam-families.js";
import { pageTitles } from "./page-head.js";
import { imageView, versionImages } from "./question-images.js";
import {
  collectionQuestion, publicCatalog, type PublicCatalog, type PublicEdition, type PublicQuestionRef, type PublicTrack,
} from "./public-catalog.js";
import { LIST_EXCERPT_LENGTH, summary } from "./public-page-html.js";
import { trackEdition, type TrackEdition } from "./track-catalog.js";

// Páginas públicas de edição e de questão oficial (ADR-019): o endereço vira
// edição ou questão do catálogo, e a questão é lida do banco na versão atual.
// O HTML do servidor (public-page-html.ts) e a API da web usam esta leitura.
// Nada aqui traz a explicação: ela só aparece depois de responder (item 7).

export type PublicPageMatch =
  | { kind: "edition"; track: PublicTrack; edition: PublicEdition }
  | { kind: "question"; track: PublicTrack; edition: PublicEdition; index: number };

export type PublicQuestion = {
  track: PublicTrack;
  edition: PublicEdition;
  ref: PublicQuestionRef;
  /** Posição na edição, a partir de 1. */
  position: number;
  prompt: string;
  presentation: "TEXT" | "IMAGE";
  /** ASSISTED: transcrição conferida por agentes, sem revisão humana. */
  reviewOrigin: "HUMAN" | "ASSISTED" | "IMPORT";
  options: { id: string; letter: string; text: string }[];
  images: { url: string; width: number; height: number; page: number; byteSize: number }[];
  answer: { optionId: string; letter: string };
  sourcePage: number;
  keyPage: number;
  previous: PublicQuestionRef | null;
  next: PublicQuestionRef | null;
};

const LETTERS = "ABCDE";

export function normalizePath(path: string): string {
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

/** Edição ou questão pública no caminho, ou null. */
export function matchPublicPath(catalog: PublicCatalog, path: string): PublicPageMatch | null {
  const normalized = normalizePath(path);
  const edition = catalog.editionsByPath.get(normalized);
  if (edition) return { kind: "edition", track: trackOf(catalog, edition), edition };
  const question = catalog.questionsByPath.get(normalized);
  if (!question) return null;
  return { kind: "question", track: trackOf(catalog, question.edition), edition: question.edition, index: question.index };
}

function trackOf(catalog: PublicCatalog, edition: PublicEdition): PublicTrack {
  return catalog.tracks.find((track) => track.id === edition.trackId)!;
}

type VersionRow = Pick<PublicQuestion, "prompt" | "presentation" | "reviewOrigin" | "sourcePage" | "keyPage"> & { correctOptionId: string };

/**
 * Lê a questão da posição `index` na edição. Devolve null se a versão deixou
 * de ser pública depois que o catálogo entrou em cache.
 */
export async function loadPublicQuestion(track: PublicTrack, edition: PublicEdition, index: number): Promise<PublicQuestion | null> {
  const ref = edition.questions[index];
  const version = (await db.query<VersionRow>(
    `SELECT q.prompt,q.presentation,q.review_origin AS "reviewOrigin",q.correct_option_id AS "correctOptionId",
       q.source_page AS "sourcePage",q.key_page AS "keyPage"
     FROM question_version q JOIN editorial_question c ON c.current_version_id=q.id
     WHERE q.id=$1 AND q.editorial_status='PUBLISHED' AND q.origin='OFFICIAL' AND ${familyEnabledSql("q")}`,
    [ref.versionId],
  )).rows[0];
  if (!version) return null;
  const options = (await db.query<{ id: string; text: string }>(
    "SELECT id,text FROM question_option WHERE question_id=$1 ORDER BY position", [ref.versionId],
  )).rows.map((option, position) => ({ ...option, letter: LETTERS[position] }));
  const correct = options.find((option) => option.id === version.correctOptionId);
  if (!correct) return null;
  return {
    track, edition, ref,
    position: index + 1,
    prompt: version.prompt,
    presentation: version.presentation,
    reviewOrigin: version.reviewOrigin,
    options,
    images: (await versionImages(ref.versionId)).map(image => ({ ...imageView(image), byteSize: image.byteSize })),
    answer: { optionId: correct.id, letter: correct.letter },
    sourcePage: version.sourcePage,
    keyPage: version.keyPage,
    previous: edition.questions[index - 1] ?? null,
    next: edition.questions[index + 1] ?? null,
  };
}

export function familyView(id: ExamFamilyId) {
  const { name, fullName, authorCredit } = EXAM_FAMILIES[id];
  return { id, name, fullName, authorCredit };
}

const trackView = ({ id, path, name }: PublicTrack) => ({ id, path, name });
const questionLink = (question: PublicQuestionRef | null) =>
  question ? { number: question.number, path: question.path, title: question.title } : null;

function editionSummary(edition: PublicEdition) {
  const { path, segment, label, shortLabel, year, modality, area, exam, answerKey } = edition;
  return { path, segment, label, shortLabel, year, modality, area, exam, answerKey, questionCount: edition.questions.length };
}

/**
 * Contrato de GET /api/tracks/:trackId/editions/:segment (docs/API.md).
 * `practice` são os números do dossiê para a prova: com `fullExam`, a web
 * oferece a prova completa da edição (editionId é o id usado em /provas).
 */
export function editionView(track: PublicTrack, edition: PublicEdition, practice: TrackEdition | null) {
  return {
    ...editionSummary(edition),
    pageTitle: pageTitles.edition(edition.label),
    track: trackView(track),
    family: familyView(edition.familyId),
    editionId: edition.sourceId,
    fullExam: practice?.fullExam ?? false,
    minutes: practice?.minutes ?? null,
    questions: edition.questions.map(({ number, path, canonicalPath, title, topic, excerpt }) =>
      ({ number, path, canonicalPath, title, topic, excerpt: summary(excerpt, LIST_EXCERPT_LENGTH) })),
  };
}

/** Contrato de GET /api/tracks/:trackId/editions/:segment/questions/:number (docs/API.md). */
export function questionView(question: PublicQuestion) {
  const { ref, edition } = question;
  return {
    path: ref.path,
    canonicalPath: ref.canonicalPath,
    pageTitle: pageTitles.question(edition.label, ref.number),
    number: ref.number,
    versionId: ref.versionId,
    title: ref.title,
    topic: ref.topic,
    track: trackView(question.track),
    edition: editionSummary(edition),
    family: familyView(edition.familyId),
    prompt: question.prompt,
    presentation: question.presentation,
    reviewOrigin: question.reviewOrigin,
    options: question.options,
    images: question.images,
    officialAnswer: { ...question.answer, key: { ...edition.answerKey, page: question.keyPage } },
    source: { page: question.sourcePage },
    position: question.position,
    total: edition.questions.length,
    previous: questionLink(question.previous),
    next: questionLink(question.next),
  };
}

const TRACK_ID = /^[a-z][a-z0-9-]{1,63}$/;
/** Ano, com modalidade (`2021-bacharelado`) ou área irmã (`2021-sistemas-de-informacao`); igual em apps/web/src/public-pages.ts. */
const SEGMENT = /^\d{4}(?:-[a-z]{3,20}(?:-[a-z]{1,20}){0,5})?$/;
const NUMBER = /^[1-9]\d{0,2}$/;
const notFound = (): never => fail("Página não encontrada.", 404);

async function findEdition(trackId: string, segment: string) {
  if (!TRACK_ID.test(trackId) || !SEGMENT.test(segment)) notFound();
  const catalog = await publicCatalog();
  const track = catalog.tracks.find((candidate) => candidate.id === trackId);
  const edition = track?.editions.find((candidate) => candidate.segment === segment);
  return track && edition ? { track, edition } : notFound();
}

/** Leitura pública, sem sessão, como GET /api/tracks (ADR-019). */
@Controller("api/tracks/:trackId/editions/:segment")
export class PublicPagesController {
  @Get() async edition(@Param("trackId") trackId: string, @Param("segment") segment: string) {
    const { track, edition } = await findEdition(trackId, segment);
    // A página já conhece a ordem oficial. Envie só a referência do primeiro
    // recorte público, para que o navegador não espere ainda outra ida à API.
    const first = edition.questions[0];
    const [practice, images] = await Promise.all([
      trackEdition(track.id, edition.sourceId),
      first?.imageHashes.length ? versionImages(first.versionId) : [],
    ]);
    const image = images[0];
    const firstImage = image && image.sha256 === first.imageHashes[0]
      ? { url: imageView(image).url, byteSize: image.byteSize } : null;
    return { ...editionView(track, edition, practice), firstImage };
  }

  /** A folha usa as mesmas letras públicas da questão. Nenhuma marcação sai do navegador. */
  @Get("answer-sheet") async sheet(@Param("trackId") trackId: string, @Param("segment") segment: string) {
    const { edition } = await findEdition(trackId, segment);
    const ids = edition.questions.map(question => question.versionId);
    // Não confiar apenas no cache do catálogo se uma versão saiu do ar.
    const { rows } = await db.query<{ id: string; correct: string; options: string[] }>(
      `SELECT q.id, q.correct_option_id AS correct, array_agg(o.id ORDER BY o.position) AS options
       FROM question_version q
       JOIN editorial_question c ON c.current_version_id=q.id
       JOIN question_option o ON o.question_id=q.id
       WHERE q.id=ANY($1) AND q.editorial_status='PUBLISHED' AND q.origin='OFFICIAL'
         AND q.exam_source_id=$2 AND ${familyEnabledSql("q")}
       GROUP BY q.id`, [ids, edition.sourceId],
    );
    const versions = new Map(rows.map(row => [row.id, row]));
    const items = edition.questions.map(({ versionId, number, path }) => {
      const row = versions.get(versionId);
      if (!row || row.options.length > LETTERS.length || row.options.length < 2) return notFound();
      const answer = LETTERS[row.options.indexOf(row.correct)];
      if (!answer) return notFound();
      return { versionId, number, path, letters: LETTERS.slice(0, row.options.length), answer };
    });
    return { editionId: edition.sourceId, items };
  }

  @Get("questions/:number") async question(
    @Param("trackId") trackId: string,
    @Param("segment") segment: string,
    @Param("number") number: string,
  ) {
    const { track, edition } = await findEdition(trackId, segment);
    const index = NUMBER.test(number) ? edition.questions.findIndex((question) => question.number === Number(number)) : -1;
    const question = index < 0 ? null : await loadPublicQuestion(track, edition, index);
    if (!question) return notFound();
    // A leitura continua disponível mesmo se o pacote de capas estiver ausente.
    const covers = await examCovers().catch(() => null);
    const cover = covers?.byExam.get(edition.examSha256);
    const coverUrl = cover?.titlePage ? cover.images[0]?.url ?? null : null;
    return { ...questionView(question), coverUrl };
  }
}

/**
 * Contrato de GET /api/collection (docs/API.md): todas as questões oficiais
 * publicadas, por trilha e edição. O mapa indica o tamanho da prova e quais
 * versões têm resolução, sem enviar enunciados nem comentários.
 */
export function collectionView(catalog: PublicCatalog, covers: CoverStore) {
  return catalogView(catalog, edition => editionMap(edition, covers));
}

function catalogView<T>(catalog: PublicCatalog, project: (edition: PublicEdition) => T) {
  return { tracks: catalog.tracks.map(track => ({ id: track.id, editions: track.editions.map(project) })) };
}

function book({ path, shortLabel, year, questionCount, examSha256 }: PublicEdition, covers: CoverStore) {
  return { path, shortLabel, year, questionCount, cover: covers.byExam.get(examSha256) ?? null };
}

function editionMap(edition: PublicEdition, covers: CoverStore) {
  return { ...book(edition, covers), questions: edition.questions.map(collectionQuestion) };
}

/** A estante precisa da numeração real, inclusive lacunas, mas só abre a primeira questão. */
export function shelfIndex(catalog: PublicCatalog, covers: CoverStore) {
  return catalogView(catalog, edition => ({
    ...book(edition, covers),
    firstPath: edition.questions[0]?.path ?? null,
    numbers: edition.questions.map(question => question.number),
  }));
}

/** Leitura pública, sem sessão, do mesmo catálogo das páginas públicas. */
@Controller("api/collection")
export class CollectionController {
  @Get() async collection(@Query("track") trackId?: unknown) {
    const catalog = await publicCatalog();
    if (trackId === undefined) return collectionView(catalog, await examCovers());
    if (typeof trackId !== "string" || !TRACK_ID.test(trackId)) return notFound();
    const track = catalog.tracks.find(t => t.id === trackId);
    if (!track) return notFound();
    return collectionView({ ...catalog, tracks: [track] }, await examCovers());
  }

  @Get("index") async index() {
    return shelfIndex(await publicCatalog(), await examCovers());
  }

  @Get("edition") async edition(@Query("path") path: unknown) {
    if (typeof path !== "string") return notFound();
    const edition = (await publicCatalog()).editionsByPath.get(path);
    if (!edition) return notFound();
    return { trackId: edition.trackId, ...editionMap(edition, await examCovers()) };
  }
}
