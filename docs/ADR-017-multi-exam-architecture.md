# ADR 017 — Arquitetura multiexame, desacoplamento de turmas e direção "Caderno Editorial"

Status: proposta aprovada por Gabriel em 02/12/2026 (sessão `/grill-me`, decisões D20–D24); responde ao parecer técnico `PAN-CORE1`. A parte de desacoplamento de UI (`CLEAN-IFSP`) entra neste PR; a migration `035` entra no próximo PR dedicado.

## Contexto

Com a publicação do gabarito extraoficial do ENADE 2026 (cadernos 3101, 3103, 3104 e 3105) e a estabilidade da plataforma em produção (`cadernocc.com.br`), Gabriel definiu o próximo salto estratégico: evoluir o produto para um **motor aberto multiexame nacional** de provas públicas brasileiras (começando por **POSCOMP**, seguido de **ENADE 2027 / PND** e futuras famílias), sem perder fidelidade oficial nem a manutenibilidade humana do monólito modular (Angular 22 + NestJS + PostgreSQL 17).

## Diagnóstico dos acoplamentos reais no código (`PAN-CORE1`)

Auditoria direta nas migrations aplicadas (`001`–`034`) e nos módulos da API identificou cinco travas concretas para operar exames fora de ENADE Ciência da Computação:

1. **Provedor e URL presos ao Inep (`migrations/005_official_sources.sql`, `migrations/006_source_acquisition.sql`):**
   - `source_document.official_url` tem `CHECK` aceitando apenas `download.inep.gov.br` e `www.gov.br/inep`;
   - `source_document.modality` restringe a `BACHARELADO`, `LICENCIATURA`, `CST` e `COMUM`;
   - a trigger `validate_official_provenance()` exige `NEW.author_credit = 'Inep'` fixo.
2. **Identidade única por prova sem ocorrência por caderno (`migrations/005_official_sources.sql`):**
   - `editorial_question` aceita apenas um `(official_exam_id, official_question_number)`, impedindo modelar nativamente a mesma questão aparecendo em cadernos permutados (como `3101`/`3103`/`3104`/`3105` no ENADE 2026 ou cores de caderno no ENEM) com ordem de alternativas e estado (`ACTIVE` / `ANNULLED`) próprios da aplicação.
3. **Regras de prova e formato fixas no código (`apps/api/src/edition-exam.ts`, `apps/api/src/enade-format.ts`):**
   - `EDITION_MINUTES = 240` e bloco `Formação Geral` fixos em `edition-exam.ts`;
   - `enade-format.ts` exige exatamente `5` alternativas (`count(*) = 5`), `year < 2026` e área de Computação — travando tanto o **ENADE 2026 oficial** (4 alternativas A–D) quanto o **POSCOMP** (70 objetivas em 3 blocos: 20 Matemática + 30 Fundamentos + 20 Tecnologia, 4 h).
4. **Taxonomia plana (`apps/api/src/question-areas.ts`):**
   - 18 áreas fixas em um único array TypeScript misturando `Formação Geral` com áreas de Computação, sem separação por domínio nem mapeamento para blocos do exame.
5. **Resíduo institucional de Aulas/Turmas (`migrations/017_classes_and_attendance.sql`, `apps/api/src/lessons.ts`, `apps/web/src/study-navigation.ts`):**
   - `class_member.enrollment` valida regex de prontuário IFSP (`^[A-Z]{2}[0-9]{6,8}X?$`), `study_class` não possui isolamento por organização e `Aulas` continuava visível no menu de estudo e na página pública mesmo após o PR #69 remover matrícula do cadastro.

## Decisões (D20–D24)

1. **D20 — Motor aberto multiexame nacional:** a arquitetura passa a suportar múltiplas famílias de exames públicos sobre o mesmo monólito modular, preservando fidelidade rigorosa ao PDF oficial (recorte original + transcrição pesquisável/acessível + gabarito definitivo e retificações). Fase 1 prova a arquitetura com **POSCOMP**; Fase 2 abre **ENADE 2027 / PND**.
2. **D21 — Desacoplamento imediato de Aulas/Turmas na UI (`CLEAN-IFSP`):** remover `Aulas` da navegação lateral, do shell e da página pública agora, deixando o produto 100% voltado ao estudo aberto. As tabelas (`study_class`, `class_member`, `lesson`, `attendance`) e a API permanecem preservadas sem migration destrutiva; eventual retorno como produto B2B exigirá isolamento por organização e vínculo sem regex institucional.
3. **D22 — Contexto multiexame, modalidades explícitas e rotas SEO:** adotar seletor de exame/trilha no topo combinado com rotas limpas por exame/curso/modalidade (ex.: `/poscomp`, `/enade/computacao`), mantendo **Bacharelado, Licenciatura, CST/Tecnólogo, Pós-graduação e Docente (PND)** como dimensões explícitas (nunca achatadas) e redirecionando rotas legadas (`/questoes`, `/provas`, `/gabarito-2026`) sem quebrar links existentes.
4. **D23 — Piloto completo do POSCOMP 2022–2026 antes do acervo histórico:** inventariar todas as edições da SBC/Fundatec (2002–2026, registrando 2020 e 2021 sem prova) e publicar primeiro o piloto completo de **2022–2026** (~5 edições / ~350 questões) com recorte, transcrição, gabarito definitivo, explicações comentadas conferidas e prova completa cronometrada (70 questões, 4 h). Com esforço e qualidade medidos, decidir a estratégia de publicação para **2002–2019** (~1.250 questões).
5. **D24 — Direção "Caderno Editorial", qualidade absoluta e sustentabilidade sem anúncios:**
   - Elevar todas as superfícies (`Landing`, `Início`, `Banco`, `Provas`, `Biblioteca`) ao acabamento editorial estabelecido em `/gabarito-2026` (referências: *Stripe Press*, *Readwise Reader* e *Linear*): papel quente `#f4f3ef`, tinta `#151e2f`, serifa literária `Source Serif 4`, fios precisos, densidade limpa sem caixas empilhadas, atalhos rápidos de teclado e Dudu contido.
   - Introduzir um token semântico de lombada/carimbo por família de exame (`--color-exam-spine`, calculado em OKLCH com contraste WCAG AA/AAA) preservando a identidade única de coleção.
   - **Sem anúncios/AdSense** (protege a leitura editorial e a CSP estrita). Questões e provas oficiais permanecem **sempre gratuitas**; sustentabilidade futura prevista via patrocínio editorial estático (sem scripts rastreadores) / apoio voluntário e, apenas se houver demanda validada, camada opcional para recursos avançados de custo variável. Domínio `cadernocc.com.br` mantido durante a Fase 1; marca guarda-chuva definida somente ao entrar o primeiro curso fora de Computação.

## Contrato planejado para a Migration `035` (PR 2)

Preservando o monólito modular e sem alterar migrations aplicadas:

- **`exam_family`**: `id` (`enade`, `poscomp`, `pnd`, …), `slug`, `name`, `author_credit`, `allowed_url_prefixes text[]`, `accent_token`.
- **`source_document`**: adicionar `exam_family_id text NOT NULL DEFAULT 'enade' REFERENCES exam_family(id)`, `course_slug text NOT NULL DEFAULT 'computacao'`, ampliar `modality` (`POS_GRADUACAO`, `DOCENTE`) e validar `official_url` e `author_credit` contra `exam_family` na trigger (em vez de `'Inep'` fixo).
- **`exam_occurrence`**: `(id, question_id, exam_source_id, booklet_code, position, option_order, status ['ACTIVE','ANNULLED'])` — permite reuso da mesma questão lógica entre cadernos e anulações rastreáveis sem perder tentativas antigas.
- **`exam_blueprint`**: especificação declarativa por `(exam_family_id, course_slug, modality, year)` com `minutes`, `option_count` (`4` ou `5`), `blocks jsonb` e regra de pontuação, consumida por `EditionExamController` e `EnadeFormatController`.
- **Taxonomia por domínio**: mapear áreas de Computação (e futuros domínios) para os blocos de cada exame (`POSCOMP`: Matemática / Fundamentos / Tecnologia; `ENADE`: Formação Geral / Componente específico) sem duplicar questões nem conceitos.

## Consequências

- **O que não muda:** continua monólito modular (Angular 22 + NestJS + PostgreSQL 17 + Docker Compose), sem microserviços, sem GraphQL, sem IDE remota de código e sem paywall em conteúdo oficial.
- **Passagem entre agentes:** toda entrega de interface ou conteúdo a partir desta ADR deve respeitar o padrão **Caderno Editorial**, qualidade absoluta e revisão de manutenibilidade humana (`CQ-2` / `ENGINEERING-AND-DELIVERY.md` §1.3).
