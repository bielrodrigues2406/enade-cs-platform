import { landingPreview } from "./landing-preview.js";
import { EngagementController } from "./engagement.js";
import { FlashcardsController } from "./flashcards.js";
import { CoreConceptsController } from "./core-progress.js";
import { NewsController } from "./news.js";
import "reflect-metadata";
import "dotenv/config";
import {
  Body,
  Controller,
  Get,
  Module,
  Param,
  Put,
  Query,
  Req,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { db, type Answer, type Question } from "./database.js";
export { db } from "./database.js";
import { fail } from "./api-error.js";
import type { ApiRequest } from "./http-request.js";
import { readServiceNotice, serviceNoticeRoute } from "./service-notice.js";
import { webContentPolicy, webShell } from "./web-shell.js";
import { appOrigin, availableTracks, seoRoutes } from "./seo.js";
import { publicCatalog } from "./public-catalog.js";
import { CollectionController, PublicPagesController } from "./public-pages.js";
import { SearchController } from "./public-search.js";
import { ExamCoversController } from "./exam-covers.js";
import { ExamBookletsController } from "./exam-booklets.js";
import { sitePages } from "./site-pages.js";
import { requireIdentity } from "./session.js";
import { AuthController } from "./auth.js";
import { ActivityController } from "./activity.js";
import { requestLimiter } from "./request-limit.js";
import { CurationController } from "./curation.js";
import { QuestionImportsController } from "./question-imports.js";
import { SourcesController } from "./sources.js";
import { StudyResultsController } from "./study-results.js";
import { ReviewController } from "./review.js";
import { CatalogController } from "./catalog.js";
import { RolesController } from "./roles.js";
import { AdminAccountsController } from "./admin-accounts.js";
import { ExamImportsController } from "./exam-imports.js";
import { LessonsController } from "./lessons.js";
import { ClassDashboardController } from "./class-dashboard.js";
import { DiscursiveController } from "./discursive.js";
import { EditionExamController } from "./edition-exam.js";
import { EnadeFormatController } from "./enade-format.js";
import { PracticeDiscursiveController } from "./practice-discursive.js";
import { ProgressController } from "./progress.js";
import { MyExamsController } from "./my-exams.js";
import { AccountProfileController } from "./account-profile.js";
import { StudyPreferencesController } from "./study-preferences.js";
import { AnswerReflectionsController } from "./answer-reflections.js";
import { PracticeController } from "./exam.js";
import {
  QuestionImagesController,
  imageView,
  versionImages,
} from "./question-images.js";
import { generatedFigure } from "./generated-publication.js";
import { readingForVersion } from "./question-reading-view.js";
import { sourceById, publicExam } from "./source-store.js";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { ExamFamiliesController } from "./exam-families-api.js";
import { TracksController } from "./tracks-api.js";
import { optionNotesEnabled, optionNotesSample } from "./option-notes-sample.js";
import { publicExplanationCredit } from "./public-explanation-credit.js";
import { allowsExplanation, enabledFamilies, familyEnabledSql } from "./exam-families.js";

async function published(id: string) {
  if (id.length > 100) fail("Questão não encontrada.", 404);
  const q = (
    await db.query<Question>(
      `SELECT id,title,topic,prompt,origin,author_credit AS "authorCredit",demonstration,version_number AS "versionNumber",explanation,explanation_credit AS "explanationCredit",exam_source_id AS "examSourceId",key_source_id AS "keySourceId",source_page AS "sourcePage",source_question_number AS "sourceQuestionNumber",key_page AS "keyPage",correct_option_id AS "correctOptionId",presentation,review_origin AS "reviewOrigin",subject,review_note AS "reviewNote" FROM question_version WHERE id=$1 AND editorial_status='PUBLISHED' AND ${familyEnabledSql("question_version")}`,
      [id],
    )
  ).rows[0];
  if (!q) fail("Questão não encontrada.", 404);
  q.options = (
    await db.query<{ id: string; text: string }>(
      "SELECT id,text FROM question_option WHERE question_id=$1 ORDER BY position",
      [id],
    )
  ).rows;
  return q;
}
async function feedback(
  answer: { optionId: string; revision: number },
  q: Question,
  eventId?: string,
) {
  const key = q.keySourceId ? await sourceById(q.keySourceId) : null;
  const comment = allowsExplanation(key?.examFamily);
  // D10: diz se o gabarito se declara definitivo ou é o único publicado.
  const finality = key
    ? (
        await db.query<{ finality: string | null }>(
          "SELECT key_finality AS finality FROM source_document WHERE id=$1",
          [key.id],
        )
      ).rows[0].finality
    : null;
  return {
    ...(eventId ? { eventId } : {}),
    explanationCredit: comment ? publicExplanationCredit(q.explanationCredit || q.authorCredit) : null,
    ...(key
      ? {
          answerKey: {
            id: key.id,
            title: key.title,
            officialUrl: key.officialUrl,
            sha256: key.sha256,
            page: q.keyPage,
            finality,
          },
        }
      : {}),
    // D15: ressalva de conteúdo da conferência, só depois da resposta.
    reviewNote: comment ? q.reviewNote : null,
    optionId: answer.optionId,
    revision: answer.revision,
    correct: answer.optionId === q.correctOptionId,
    correctOptionId: q.correctOptionId,
    explanation: comment ? q.explanation : "",
    ...(comment && (await optionNotes(q))),
  };
}
/** Notas de amostra do protótipo, só em desenvolvimento e só com a resposta (ADR-024). */
async function optionNotes(q: Question) {
  if (!q.examSourceId || !optionNotesEnabled()) return {};
  const { sha256 } = await sourceById(q.examSourceId);
  const notes = optionNotesSample(sha256, q.sourceQuestionNumber);
  return notes ? { optionNotes: notes } : {};
}
@Controller("api")
class StudyController {
  @Get("health") async health() {
    await db.query("SELECT 1");
    return { status: "ok", database: "ok" };
  }

  @Get("questions") async catalog(
    @Req() req: any,
    @Query("q") search = "",
    @Query("topic") topic = "",
  ) {
    const user = await requireIdentity(req);
    if (
      typeof search !== "string" ||
      typeof topic !== "string" ||
      search.length > 120 ||
      topic.length > 80
    )
      fail("Filtro inválido.", 400);
    return (
      await db.query(
        `SELECT q.id,q.title,q.topic,q.origin,q.demonstration,q.version_number AS "versionNumber",EXISTS(SELECT 1 FROM answer a WHERE a.question_id=q.id AND a.owner_id=$1) AS answered FROM editorial_question c JOIN question_version q ON q.id=c.current_version_id WHERE editorial_status='PUBLISHED' AND ${familyEnabledSql("q")} AND ($2='' OR topic=$2) AND ($3='' OR strpos(lower(title),lower($3)) > 0 OR strpos(lower(prompt),lower($3)) > 0) ORDER BY q.id LIMIT 50`,
        [user.id, topic, search],
      )
    ).rows;
  }

  @Get("questions/:id") async question(
    @Req() req: any,
    @Param("id") id: string,
  ) {
    const user = await requireIdentity(req);
    const q = await published(id);
    const answer = (
      await db.query<Answer>(
        'SELECT option_id AS "optionId",revision FROM answer WHERE owner_id=$1 AND question_id=$2',
        [user.id, id],
      )
    ).rows[0];
    return {
      id: q.id,
      title: q.title,
      topic: q.topic,
      subject: q.subject,
      prompt: q.prompt,
      origin: q.origin,
      authorCredit: q.authorCredit,
      demonstration: q.demonstration,
      versionNumber: q.versionNumber,
      options: q.options.map(({ id, text }) => ({ id, text })),
      presentation: q.presentation,
      images: (await versionImages(q.id)).map(imageView),
      reading: await readingForVersion(q.id),
      figure: q.origin === "AI_GENERATED" ? await generatedFigure(q.id) : null,
      reviewOrigin: q.reviewOrigin,
      provenance: q.examSourceId
        ? {
            exam: publicExam(await sourceById(q.examSourceId)),
            page: q.sourcePage,
            questionNumber: q.sourceQuestionNumber,
          }
        : null,
      answer: answer ? await feedback(answer, q) : null,
    };
  }

  @Put("questions/:id/answer") async answer(
    @Req() req: ApiRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    const user = await requireIdentity(req);
    const q = await published(id);
    if (!body || typeof body !== "object") fail("Resposta inválida.", 400);
    const { optionId, baseRevision } = body as Record<string, unknown>;
    if (
      typeof optionId !== "string" ||
      !q.options.some((o) => o.id === optionId) ||
      !Number.isSafeInteger(baseRevision) ||
      (baseRevision as number) < 0 ||
      (baseRevision as number) > 1000000
    )
      fail("Alternativa ou revisão inválida.", 400);
    const includeEvent = req.headers["x-study-event"] === "1";
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      // Recheck and lock the credential so logout and answer writes serialize.
      await requireIdentity(req, client, true);
      // Serialize writes for this study owner; revisions reject outdated operations.
      await client.query(
        "SELECT id FROM study_identity WHERE id=$1 FOR UPDATE",
        [user.id],
      );
      const previous = (
        await client.query<Answer>(
          'SELECT option_id AS "optionId",revision FROM answer WHERE owner_id=$1 AND question_id=$2',
          [user.id, id],
        )
      ).rows[0];
      if (
        previous &&
        previous.revision === (baseRevision as number) + 1 &&
        previous.optionId === optionId
      ) {
        // A confirmação pode ter se perdido. Recupere o mesmo evento sem criar outra tentativa.
        const event = includeEvent && (await client.query<{ id: string }>(
          `SELECT id FROM answer_event
           WHERE owner_id=$1 AND version_id=$2 AND option_id=$3 AND origin='STUDY'
           ORDER BY id DESC LIMIT 1`,
          [user.id, id, optionId],
        )).rows[0];
        await client.query("COMMIT");
        return feedback(previous, q, event ? event.id : undefined);
      }
      if ((previous?.revision || 0) !== baseRevision)
        fail(
          "A resposta mudou em outra aba. Reabra a questão antes de responder.",
          409,
        );
      const result = (
        await client.query<Answer>(
          `INSERT INTO answer(owner_id,question_id,option_id,revision,updated_at) VALUES($1,$2,$3,$4,clock_timestamp()) ON CONFLICT(owner_id,question_id) DO UPDATE SET option_id=EXCLUDED.option_id,revision=EXCLUDED.revision,updated_at=clock_timestamp() RETURNING option_id AS "optionId",revision`,
          [user.id, id, optionId, (baseRevision as number) + 1],
        )
      ).rows[0];
      const event = await client.query<{ id: string }>(
        "INSERT INTO answer_event(owner_id,version_id,option_id,correct,origin) VALUES($1,$2,$3,$4,'STUDY') RETURNING id",
        [user.id, id, optionId, optionId === q.correctOptionId],
      );
      await client.query("COMMIT");
      return feedback(result, q, includeEvent ? event.rows[0].id : undefined);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}
@Module({
  controllers: [
    AuthController,
    NewsController,
    ActivityController,
    StudyController,
    StudyResultsController,
    CurationController,
    QuestionImportsController,
    SourcesController,
    ReviewController,
    CatalogController,
    RolesController,
    AdminAccountsController,
    ExamImportsController,
    LessonsController,
    ClassDashboardController,
    DiscursiveController,
    EditionExamController,
    EnadeFormatController,
    PracticeDiscursiveController,
    ProgressController,
    MyExamsController,
    AccountProfileController,
    StudyPreferencesController,
    AnswerReflectionsController,
    PracticeController,
    QuestionImagesController,
    EngagementController,
    FlashcardsController,
    CoreConceptsController,
    ExamFamiliesController,
    TracksController,
    PublicPagesController,
    CollectionController,
    SearchController,
    ExamCoversController,
    ExamBookletsController,
  ],
})
class AppModule {}
const API_CSP = "default-src 'none'; frame-ancestors 'none'";

// Erro de configuração cuja mensagem é segura para exibir ao iniciar.
export class ConfigError extends Error {}

// Número de proxies reversos confiáveis à frente da API. Sem isso, atrás de
// um proxy todos os acessos teriam o mesmo IP e o limite de login seria global.
function trustedProxyHops() {
  const raw = process.env.TRUST_PROXY;
  if (raw === undefined || raw === "") return 0;
  const hops = Number(raw);
  if (!Number.isInteger(hops) || hops < 0 || hops > 3)
    throw new ConfigError("TRUST_PROXY deve ser um inteiro de 0 a 3.");
  return hops;
}
function webRoot() {
  const dir = process.env.WEB_DIST;
  if (!dir) return null;
  const root = resolve(dir);
  if (!existsSync(join(root, "index.html")))
    throw new ConfigError("WEB_DIST não contém index.html.");
  return root;
}
export async function createApp() {
  const notice = readServiceNotice(process.env);
  const production = process.env.NODE_ENV === "production";
  if (production && !/^https:\/\/[^/]+$/.test(process.env.APP_ORIGIN || ""))
    throw new ConfigError(
      "APP_ORIGIN deve ser a origem HTTPS pública em produção.",
    );
  // Família desconhecida em EXAM_FAMILIES impede a subida, em vez de falhar por rota.
  try { enabledFamilies(); } catch (error) { throw new ConfigError((error as Error).message); }
  const hops = trustedProxyHops();
  const web = webRoot();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ["error", "warn"],
    bodyParser: false,
  });
  if (hops) app.set("trust proxy", hops);
  app.disable("x-powered-by");
  app.use(requestLimiter());
  app.use((req: any, res: any, next: any) => {
    const api = req.path === "/api" || req.path.startsWith("/api/");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    );
    res.setHeader("Content-Security-Policy", api ? API_CSP : webContentPolicy());
    if (production)
      res.setHeader(
        "Strict-Transport-Security",
        "max-age=31536000; includeSubDomains",
      );
    if (api) res.setHeader("Cache-Control", "no-store");
    const fetchSite = req.headers["sec-fetch-site"];
    if (
      !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      typeof fetchSite === "string" &&
      fetchSite !== "same-origin" &&
      fetchSite !== "none"
    )
      return res.status(403).json({ message: "Origem não autorizada." });
    if (
      !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      req.headers.origin &&
      req.headers.origin !== appOrigin()
    )
      return res.status(403).json({ message: "Origem não autorizada." });
    // Única escrita não-JSON: o envio dos PDFs de uma importação (IMP-1).
    const upload = req.method === "POST" && req.path === "/api/imports" && !!req.is("multipart/form-data");
    if (
      !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      !req.is("application/json") && !upload
    ) {
      return res
        .status(415)
        .json({ message: "Envie os dados em formato JSON." });
    }
    next();
  });
  app.use(serviceNoticeRoute(notice));
  app.useBodyParser("json", {
    limit: "64kb",
    type: (req: any) =>
      (/^\/api\/curation(?:\/|$)/.test(req.url || "") || req.path === "/api/study-results") &&
      !!req.is("application/json"),
  });
  app.useBodyParser("json", { limit: "16kb" });
  if (web) {
    // Antes dos arquivos estáticos, inclusive para /index.html direto. As
    // trilhas disponíveis e o catálogo público dão o HTML de cada página, o
    // robots.txt e os sitemaps (ADR-018 e ADR-019).
    const tracks = availableTracks();
    app.use(seoRoutes(tracks, publicCatalog, appOrigin()));
    app.use(webShell(web, sitePages(tracks, publicCatalog, appOrigin(), landingPreview(web, appOrigin()))));
    app.useStaticAssets(web, {
      index: false,
      setHeaders: (res: any, path: string) =>
        res.setHeader(
          "Cache-Control",
          /-[A-Za-z0-9_-]{8}\.(?:js|css|woff2)$/.test(path)
            ? "public, max-age=31536000, immutable"
            : "no-cache",
        ),
    });
  }
  await app.init();
  return app;
}
