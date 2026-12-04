# ADR 017 — Arquitetura multiexame, desacoplamento de turmas e direção "Caderno Editorial"

Status: aprovada por Gabriel em 02/12/2026 (sessão `/grill-me`, decisões D20–D24); responde ao parecer técnico `PAN-CORE1`. O desacoplamento de UI (`CLEAN-IFSP`) entrou no PR #74. A migration `035` entrou no PR 2a (Claude), com os ajustes da revisão crítica; rotas, seletor e SEO ficam no PR 2b (Antigravity).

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

## Contrato da Migration `035` (PR 2a, implementado)

Ajustado por Gabriel em 02/12/2026 depois da revisão crítica. O contrato completo, com a tabela de formatos, está em [API.md](API.md#famílias-de-provas-e-formato-da-edição-migration-035-adr-017).

- **`exam_family`**: `id` (`ENADE`, `PND`, `POSCOMP`), `slug`, `name`, `full_name`, `author_credit`, `official_url_prefixes text[]`. **Sem `accent_token`:** a cor da família fica no CSS, por `data-exam`. A API espelha as linhas em `apps/api/src/exam-families.ts`, conferidas por teste.
- **`source_document`**: `exam_family_id` (padrão `ENADE`) e `course_slug` (padrão `computacao`), ambos imutáveis em `protect_source_document()`. URL validada pelo prefixo da família em gatilho; modalidades `POS_GRADUACAO` e `DOCENTE`; ano mínimo 2002. Fontes com URL `download.inep.gov.br/pnd/` passam para `PND`.
- **Proveniência**: `validate_official_provenance()` exige o crédito da família (não mais `'Inep'` fixo) e prova e gabarito da mesma família e curso.
- **`exam_blueprint` + `exam_blueprint_block`**: tabelas tipadas em vez de `blocks jsonb`, com faixas de anos sem sobreposição e blocos em ordem. Consumidas pela prova completa (`edition-exam.ts`: tempo e teto de questões), pelo resultado (`byBlueprintBlock`) e pelo publicador assistido (quantidade de alternativas). O simulado autoral de 2026 (`enade-format.ts`) continua com regras próprias e passa a filtrar `exam_family_id='ENADE'`.
- **Teto de 200 questões** em `practice_attempt_kind_shape` (EDITION) e `practice_item_position_check`; o POSCOMP tem 70.
- **Regra de harness** no publicador assistido para conferências a partir de 03/12/2026: o conferente roda em harness diferente do extrator e do explicador.

**Adiado para a Fase 2:**
- **`exam_occurrence`** (mesma questão em cadernos permutados, com ordem de alternativas e anulação por aplicação). O POSCOMP tem caderno único, e o ENADE 2026 continua como gabarito extraoficial fora do banco.
- **Taxonomia por domínio**: as 18 áreas continuam em `question-areas.ts`. Os blocos do formato são definidos pelo número da questão, não pela área.

## Uso das provas do POSCOMP (decisão de Gabriel, 02/12/2026)

**Decisão.** Não enviar agora pedido formal de autorização à SBC. Publicar o acervo do POSCOMP no padrão comunitário de boa-fé, com as salvaguardas abaixo. A decisão substitui a condição anterior, combinada só na conversa e nunca documentada, de publicar recortes do POSCOMP apenas depois de confirmação da SBC.

**Fundamentos.** As referências abaixo chegaram por Gabriel, com resumo feito por outra IA (Gemini). O nível de conferência de cada uma está indicado.
- **Decisão judicial:** TJSP, Apelação Cível nº 1112376-68.2021.8.26.0100, 3ª Câmara de Direito Privado, relator Carlos Alberto de Salles, julgada por maioria. Duas associações privadas que elaboram exames de certificação processaram um curso preparatório que reaproveitava suas questões. A Câmara negou a proteção ao conjunto como base de dados (art. 7º, XIII, da Lei 9.610/1998) e às questões isoladas (art. 7º, §3º, e art. 8º, I, da mesma lei; art. 10.2 do TRIPS). Há análise do Instituto Dannemann Siemsen de 22/04/2024. *Conferência:* número, câmara, relator e resultado confirmados em notícia secundária (sedep.com.br/?p=146506); o inteiro teor não foi lido.
- **Editais do POSCOMP `001/2023`, `001/2024`, `001/2025` e `001/2026` e capas dos cadernos (`2022–2026`) — conferidos nos PDFs em 03/12/2026 (Antigravity; relatório em [conferência de editais e capas](reviews/2026-12-03-poscomp-editais-e-capas-conferencia.md)):**
  - **PDFs oficiais lidos integralmente em `www.sbc.org.br` (`HTTP 200`):**
    - `001/2023` (`25 pp`, `677.815 B`, `SHA-256: f7d9c9b7d71aab24dcb0e16010210c8b3eb02453fbe3a3f12a52091b10b032b2`): [`edital_POSCOMP2023.pdf`](https://www.sbc.org.br/wp-content/uploads/2024/07/edital_POSCOMP2023.pdf)
    - `001/2024` (`19 pp`, `614.443 B`, `SHA-256: bd29cfc66a4c8ade135e0d806fc44ab042692418ec759e65e3b079ecb6ee25e2`): [`905-Edital-de-Abertura-POSCOMP-Vers-o-Final-1.pdf`](https://www.sbc.org.br/wp-content/uploads/2024/07/905-Edital-de-Abertura-POSCOMP-Vers-o-Final-1.pdf)
    - `001/2025` (`21 pp`, `539.833 B`, `SHA-256: 9896f4df3fa26cc722d9d0d4e4ffd9d2cd01aa72ac15f17b2d72da4960663e8e`): [`972-Edital-de-Abertura-POSCOMP-2025.pdf`](https://www.sbc.org.br/wp-content/uploads/2025/05/972-Edital-de-Abertura-POSCOMP-2025.pdf)
    - `001/2026` (`21 pp`, `593.708 B`, `SHA-256: e87b127e40a1f4fe780d65bec991b9fc6541687d2838165a6183136d5826e60f`): [`edital_abertura_POSCOMP_2026.pdf`](https://www.sbc.org.br/wp-content/uploads/2026/04/edital_abertura_POSCOMP_2026.pdf)
  - **O que os PDFs confirmam e corrigem:** nenhum dos quatro editais contém cláusula de direito autoral, copyright, propriedade intelectual, licença ou proibição de reprodução das provas/questões. O preâmbulo qualifica a SBC como *"Instituição de Direito Privado"* (`CNPJ nº 29.532.264/0001-78`). Os itens `1.1.1` (supervisão/coordenação da SBC) e `1.1.2` (inscrição, elaboração, distribuição e correção pela FUNDATEC) constam nos quatro editais, assim como o item `8.4` (que integra ao edital as disposições contidas nas capas dos cadernos de provas). **Correção ao resumo anterior:** a palavra *"reprodução"* **não existe** nos editais `001/2023` e `001/2024`; aparece apenas em `001/2025` e `001/2026`, exclusivamente no **item `8.8.1`** (enumeração de operações de tratamento de dados pessoais sob a Lei nº 13.709/2018 — LGPD).
  - **Capas dos cadernos (`2022–2026`):** as capas reais de **`2022`** (`e445ac0b…`, p. 1), **`2023`** (`f276fae4…`, p. 1), **`2024`** (`d0f8a4b2…`, p. 1) e **`2025`** (`82da1e56…`, p. 1) foram lidas integralmente e trazem **somente instruções operacionais de aplicação**, sem cláusula autoral ou vedação de reprodução. **Pendência pontual em `2026`:** a cópia catalogada no espelho (`poscomp-2026-exam.pdf`, `2ad9659e…`, 20 pp) **não contém folha de capa** — inicia diretamente na p. 1 em `MATEMÁTICA / QUESTÃO 01` e termina na p. 20 em `QUESTÃO 70` (e o portal da Fundatec bloqueia automação com HTTP `202`). Enquanto a SBC não publicar o PDF oficial de `2026` com capa (ou a capa de `2026` não for conferida), apenas `2022–2025` têm capa integralmente verificada.
- **Prática da comunidade:** SimulaPOSCOMP, publicado em anais da SBC/CBIE; repositórios `OpenDevUFCG/poscomp` e `amimaro/Provas-POSCOMP`.

**O que essa base não garante:**
- **Inep e SBC são casos diferentes.** O ENADE é aplicado por autarquia federal, e há argumento para tratar a prova como ato oficial, não protegido pelo art. 8º, IV, da Lei 9.610/1998. A SBC é associação civil privada, e a Fundatec, que elabora as questões, pode ter direitos por contrato, então esse argumento não vale para o POSCOMP. O caso do TJSP é o apoio mais próximo, porque os autores também eram associações privadas. Mesmo assim, foi uma decisão por maioria, de tribunal estadual, sobre um caso concreto: não vincula outros juízes e pode ser revista. A citação para estudo do art. 46, III, cobre trechos "na medida justificada", não o caderno completo.
- **Silêncio do edital não é licença.** A falta de proibição não autoriza a reprodução; só remove um argumento contrário.
- **Prática da comunidade e gratuidade não equivalem a licença.** A lei não isenta o uso sem fins lucrativos. Um acórdão estadual orienta, mas não vincula outros casos.
- **O risco foi aceito conscientemente, não eliminado.** O cenário realista é um pedido de retirada da SBC ou da Fundatec, e as salvaguardas existem para atendê-lo de imediato.

**Salvaguardas obrigatórias.** Nenhuma questão do POSCOMP fica pública antes de todas existirem:
1. **Acesso livre:** acervo oficial do POSCOMP gratuito, sem paywall, sem login obrigatório para ler e sem patrocínio, anúncio ou oferta paga nas páginas das questões e provas oficiais. Patrocínio editorial (D24) fica fora dessas páginas.
2. **Crédito:** "SBC" em toda questão (`author_credit` da família) e link para a página oficial do POSCOMP e para o PDF de origem.
3. **Aviso de independência:** projeto independente, sem vínculo com SBC, Fundatec ou Inep, visível nas páginas do POSCOMP. Explicações e comentários são nossos e identificados como tal.
4. **Canal público de retirada:** e-mail ou formulário divulgado nas páginas do POSCOMP, com compromisso de retirar o conteúdo apontado ao receber o pedido e registro do pedido no diário. Endereço proposto: `direitos@cadernocc.com.br`, encaminhado à caixa de Gabriel. Só conta como pronto depois que Gabriel criar o encaminhamento e um e-mail de teste chegar.
5. **Família desligável por configuração (implementada no PR 2a):** a variável `EXAM_FAMILIES` lista as famílias servidas, e os compose de produção usam `ENADE,PND` como padrão. Ligar o POSCOMP é um ato deliberado, depois das outras salvaguardas. Desligar uma família tira as questões dela das rotas públicas sem migration e sem apagar dados; provas já iniciadas continuam, com o conteúdo substituído por aviso de retirada (contrato em `docs/API.md`). A retirada de uma questão isolada continua sendo despublicação pela curadoria.
6. **Fidelidade:** recorte e transcrição sem alteração do enunciado e gabarito definitivo da banca. A plataforma não apresenta o material como edição oficial.

**Documento que a SBC não publicou (migration `038`, POS-IMP1).** O gabarito de 2023 e a prova e o gabarito de 2025 e 2026 existem só na cópia catalogada (espelho fixado no commit, SHA-256 conferido). Para eles, a URL oficial da fonte é a página do exame (`exam_family.official_page_url`, `https://www.sbc.org.br/poscomp/`), e o banco aceita essa página apenas com `acquisition_method = 'MIRROR'`; qualquer outra fonte continua exigindo PDF no domínio da organizadora. O catálogo `data/poscomp-sources.json` continua registrando `officialUrl: null`; o leitor de catálogo da API (`sourceCatalog`) e o `bootstrap:content` derivam a página da família. Quando a SBC publicar o PDF, o catálogo ganha a URL e a nova importação segue o caminho direto. A salvaguarda 2 passa a apontar a página oficial e a cópia de origem nesses casos.

**Estado em 04/12/2026 (`POS-PUB1`).** Salvaguarda 4 cumprida: o encaminhamento de `direitos@cadernocc.com.br` foi criado por Gabriel, e um e-mail enviado de outra conta passou pelo MX do domínio e chegou à caixa de destino (log do encaminhador com entrega aceita pelo Gmail, mensagens recebidas às 13:05, 13:09, 13:20 e 13:22). As conferências do POSCOMP 2022–2026 saíram de `data/agent-reviews/held/` e entram no banco na próxima carga de conteúdo, mas continuam fora do ar até `EXAM_FAMILIES` incluir `POSCOMP` (salvaguarda 5). Ligar a variável no servidor é o último passo, feito por Gabriel.

**Revisão da decisão.** Qualquer pedido da SBC ou da Fundatec leva à retirada imediata do conteúdo apontado e reabre esta decisão. O mesmo vale para mudança nas cláusulas do edital ou parceria institucional que exija servir só o Inep. Também vale se algum recurso pago passar a depender do acervo do POSCOMP.

## Consequências

- **O que não muda:** continua monólito modular (Angular 22 + NestJS + PostgreSQL 17 + Docker Compose), sem microserviços, sem GraphQL, sem IDE remota de código e sem paywall em conteúdo oficial.
- **Passagem entre agentes:** toda entrega de interface ou conteúdo a partir desta ADR deve respeitar o padrão **Caderno Editorial**, qualidade absoluta e revisão de manutenibilidade humana (`CQ-2` / `ENGINEERING-AND-DELIVERY.md` §1.3).
