# Inventário e auditoria de manutenção humana (`CQ-2` — Etapa 1)

Data: **03/12/2026** · Executor: **Antigravity** · Critérios: [ENGINEERING-AND-DELIVERY §1.3](ENGINEERING-AND-DELIVERY.md#13-manutenção-humana-e-passagem-à-fábrica-de-software) (exigência de Gabriel em 30/10/2026 para passagem à fábrica de software).

> [!NOTE]
> Este documento cumpre o **passo 1 do `CQ-2`** (inventariar módulos, responsabilidades, tamanho, acoplamentos e lotes de refatoração) e registra a entrega do **Lote 1 (`CQ2-API1`)**. `CQ-2` **ainda não está concluído**: só se encerra quando todos os lotes abaixo forem executados, testados e revisados de forma independente.

---

## 1. Mapa quantitativo da base (03/12/2026)

Medição direta por inspeção estática da base no topo da pilha (`docs/adr-017-poscomp-editais-verification`@`4ee751f`):

| Camada | Arquivos | Linhas (LOC) | Maiores arquivos / pontos de atenção |
| --- | ---: | ---: | --- |
| **API (`apps/api/src`)** | 61 (`.ts`) | 8.883 | `assisted-publication.ts` (`561 L` → **refatorado no Lote 1**), `exam.ts` (`539 L`), `curation.ts` (`491 L`), `question-imports.ts` (`437 L`), `main.ts` (`394 L`), `source-store.ts` (`358 L`), `admin-accounts.ts` (`356 L`) |
| **Web TS (`apps/web/src`)** | 74 (`.ts`) | 11.135 | `main.ts` (`1.425 L`, 11 sinais de tela — `ARCH-VIEW1` do Claude), `exam.component.ts` (`660 L`), `curation.component.ts` (`530 L`), `home.component.ts` (`380 L`), `admin.component.ts` (`377 L`) |
| **Web HTML/CSS (`apps/web/src`)** | 93 (`.html`/`.css`) | 18.626 | `styles.css` (`4.653 L` global), `app.component.html` (`751 L`), `curation.component.html` (`689 L`), `answer-key-2026.component.css` (`650 L`) |
| **Scripts (`scripts/`)** | 28 (`.ts`/`.mjs`) | 4.431 | `scripts/lib/question-extraction.mjs` (`1.122 L`), `scripts/extract-questions.mjs` (`486 L`), `scripts/download-sources.mjs` (`316 L`), `scripts/import-source.ts` (`291 L`) |

Conformidade com [ENGINEERING-AND-DELIVERY §1.1](ENGINEERING-AND-DELIVERY.md#11-organização-da-interface): **0** componentes Angular com `template` inline ou `styles` inline em TypeScript (`0` violações de separação HTML/CSS/TS).

---

## 2. Achados verificados por leitura direta de código

### 2.1 `apps/api/src/assisted-publication.ts` (`561 L`) — **CORRIGIDO NO LOTE 1 (`CQ2-API1`)**

- **Achados originais (leitura linha a linha):**
  1. `publishAssisted` acumulava **232 linhas** (`L330–L561`), misturando validação de pacote, leitura de arquivo em disco (`data/question-reviews/`), validação por questão, verificação/armazenamento de recortes WebP, montagem de conteúdo/digest e inserção transacional em 6 tabelas dentro de um único laço `for`.
  2. `parseReview` tinha **76 linhas** (`L104–L179`) e **não era exportada**, obrigando scripts e revisores a acionar `publishAssisted` com catálogo vazio apenas para validar o formato de um arquivo de conferência.
  3. O tipo `Verdict` (`L48–L61`) reunia campos de `APPROVED` e `BLOCKED` num único tipo plano, mascarado com dois casts `as Verdict` que escondiam campos ausentes (`L136`, `L171`).
  4. Variáveis sombreadas no mesmo fluxo (`outside` em `L377` e `L406`; `stored` em `L363` e `L456`).
- **Refatoração executada (comportamento, mensagens de erro, limites savepoint vs abort e ordem das chaves de `assisted_digest` 100% preservados):**
  - Extraído [`apps/api/src/assisted-publication-validation.ts`](../apps/api/src/assisted-publication-validation.ts) com toda a validação pura (sem banco nem disco): união discriminada `Verdict = BlockedVerdict | ApprovedVerdict`, `parseReview` exportada, `parseCropFragments`, `parsePageGeometry`, `validateItemProvenance`, `chooseExplanation`, `resolveKeyFinality` e `buildPublishedContent`.
  - [`apps/api/src/assisted-publication.ts`](../apps/api/src/assisted-publication.ts) reduzido a funções coesas de orquestração e persistência (`loadAndValidateBundle`, `findOutOfScopeFlags`, `storeVerifiedCrops`, `persistPublishedVersion`, `publishApprovedVerdict`, `publishAssisted` em ~45 linhas), reexportando `parseReview` e `HARNESS_REQUIRED_FROM`.
  - Adicionados testes unitários sem banco em [`tests/assisted-publication-parse.test.ts`](../tests/assisted-publication-parse.test.ts) cobrindo papéis, harness, D11, geometria de recortes, procedência PND/blueprint e ordem canônica do `assisted_digest`, além da suíte completa de PostgreSQL em `tests/assisted-publication.test.ts`.

### 2.2 Hotspots remanescentes mapeados para lotes futuros (não alterados neste PR)

| Lote | Módulos-alvo | Achados concretos verificados no código | Conflito atual com `claude/elegant-einstein-u5hxy5`? |
| --- | --- | --- | --- |
| **`CQ2-API1`** | `assisted-publication.ts` + `assisted-publication-validation.ts` | **Concluído no PR #87** (`publishAssisted` 232 L → ~45 L, união `Verdict`, `parseReview` exportada, testes unitários). | Nenhum |
| **`CQ2-API2`** | `apps/api/src/question-imports.ts` + `question-imports-validation.ts` | **Concluído no PR #88:** validação pura (recibo Calibri, análise assistida, itens do relatório, flags e `canonicalDigest`) extraída para `question-imports-validation.ts`; `importQuestionReport` decomposta em helpers (`loadCatalogSource`, `upsertIntakeRow`, `bindEditedAnswerKey`); novos testes unitários em `tests/question-imports-validation.test.ts`. | Nenhum |
| **`CQ2-API3a`** | `http-request.ts`, `source-store.ts`, `session.ts`, `editorial.ts`, `activity.ts`, `request-limit.ts`, `sources.ts`, `auth.ts`, `roles.ts`, `curation.ts`, `exam.ts`, `question-imports.ts` | **Concluído no PR #88:** contratos estruturais `ApiRequest`/`ApiResponse` eliminaram `> 50` anotações `@Req() req: any` / `@Res() res: any` nos controladores e middlewares centrais; `importDocument` (`source-store.ts`, 126 L) decomposta em `validateImportInput` e `ensureArchivedPdf`. | Nenhum |
| **`CQ2-API3b`** | `apps/api/src/exam.ts` (`view`, `start`), `curation.ts` + `curation-validation.ts`, `admin-accounts.ts`, `lessons.ts`, `account-profile.ts`, `exam-imports.ts`, `exam-import-publish.ts`, `core-concepts.ts`, `core-lessons.ts`, `generated-formats.ts`, `generated-publication.ts`, `study-content.ts`, `discursive.ts`, `engagement.ts`, `flashcards.ts`, `core-progress.ts`, `catalog.ts`, `class-dashboard.ts`, `edition-exam.ts`, `news.ts`, `password-policy.ts`, `progress.ts`, `review.ts`, `roles.ts` | **Concluído (sem conflito):** `curation-validation.ts` extraída com `parseCurationContent`/`parseProvenance`/`parseOptions` + `tests/curation-validation.test.ts`; `view()` e `PracticeController.start()` decompostas em `exam.ts`; todos os **89** usos restantes de `: any` eliminados em 22 arquivos da API com `ApiRequest`/`ApiResponse`/`asRecord`/`pgErrorCode` (restam apenas `main.ts` e `question-images.ts`, aguardando merge de `SEO-Q1`). | Nenhum (`main.ts` e `question-images.ts` intocados) |
| **`CQ2-WEB1` (`ARCH-VIEW1`)** | `apps/web/src/main.ts` (`1.425 L`), `curation.component.ts` (`530 L`), `styles.css` (`4.653 L`) | `main.ts` mantém 11 sinais soltos de tela (lote `ARCH-VIEW1` reservado ao Claude após merge do `#80`/`SEO-Q1`); `curation.component.ts:71` ainda inicializa `authorCredit: "Inep"` para `OFFICIAL` (resíduo pré-multiexame); `styles.css` precisa de mapa de seções / extração gradual para folhas por domínio. | **Sim** em `main.ts` (aguardar merge do Claude) |
| **`CQ2-SCR1`** | `scripts/lib/question-extraction.mjs` → `extraction-layout.mjs`, `extraction-segmentation.mjs`, `extraction-graphics.mjs`, `extraction-classification.mjs` | **Concluído no PR #89:** monólito de `1.121` linhas dividido em 4 módulos acíclicos por estágio (`layout`, `segmentation`, `graphics`, `classification`), com `question-extraction.mjs` preservado como barrel 100% compatível (todos os 23 exports e 72 testes unitários verdes, zero conflito com `extract-questions.mjs` e `poscomp-extraction.mjs`). | Nenhum |

---

## 3. Guia rápido para mantenedores humanos (localização das regras principais)

| Domínio | Onde está a regra | Entrada HTTP / CLI | Validação principal |
| --- | --- | --- | --- |
| **Famílias, cursos, trilhas e blueprints** | `apps/api/src/exam-families.ts`, `exam-courses.ts`, `tracks.ts`, `exam-blueprint.ts` | `GET /api/tracks`, `GET /api/tracks/:id` | `tests/exam-families.test.ts`, `tests/tracks.test.ts` |
| **Catálogo e arquivo de fontes oficiais** | `apps/api/src/source-catalog.ts`, `source-store.ts`, `scripts/download-sources.mjs` | `npm run import:sources`, `/api/curation/sources` | `tests/source-download.test.ts`, `tests/sources.test.ts` |
| **Extração de PDFs (ENADE/PND/POSCOMP)** | `scripts/lib/question-extraction.mjs`, `scripts/lib/poscomp-extraction.mjs` | `npm run extract:questions` | `tests/question-extraction.test.ts`, `tests/poscomp-extraction.test.ts` |
| **Publicação assistida por agentes** | `apps/api/src/assisted-publication-validation.ts` (regras) + `assisted-publication.ts` (transação) | `npm run publish:assisted`, `scripts/bootstrap-content.ts` | `tests/assisted-publication-parse.test.ts`, `tests/assisted-publication.test.ts` |
| **Treinos e provas completas** | `apps/api/src/exam.ts`, `edition-exam.ts`, `enade-format.ts`, `practice-eligibility.ts` | `/api/practice/*` | `tests/exam.test.ts`, `tests/edition-exam.test.ts` |
| **Curadoria e fila de importação** | `apps/api/src/curation.ts`, `question-imports.ts`, `exam-imports.ts` | `/api/curation/*` | `tests/curation.test.ts`, `tests/question-imports.test.ts` |
| **Autenticação, papéis e contas (LGPD)** | `apps/api/src/auth.ts`, `session.ts`, `roles.ts`, `admin-accounts.ts` | `/api/auth/*`, `/api/admin/*` | `tests/accounts.test.ts`, `tests/admin-accounts.test.ts`, `tests/security-hardening.test.ts` |
