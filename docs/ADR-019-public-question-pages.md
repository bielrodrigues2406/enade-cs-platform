# ADR 019 — Página pública por questão oficial

Status: **proposta** (03/12/2026, Claude, `SEO-Q1`). Antes de implementar, espera duas coisas:
- as decisões de Gabriel listadas no fim deste documento;
- a pesquisa sobre as regras do Google, feita pelo Gemini ([COLLABORATION §9](COLLABORATION.md#9-pesquisa-externa-com-o-gemini)).

Complementa a [ADR-018](ADR-018-tracks-courses-areas.md), que criou as trilhas e o SEO de servidor delas.

## Contexto

- A [análise de mercado de 03/12](reviews/2026-12-03-gemini-market-analysis.md) aponta a página indexável por questão como o principal motor de aquisição. O motivo: o estudante cola um trecho de questão no buscador e chega à página dela. Isso combina com a direção aberta do ADR-017: questões oficiais sempre gratuitas e sem anúncios.
- **Hoje, só a trilha tem página para buscadores.** O servidor entrega título, descrição, canonical e Open Graph em `/enade/computacao` e `/pnd/computacao`. O `sitemap.xml` lista `/`, `/gabarito-2026` e as trilhas disponíveis (`apps/api/src/seo.ts`).
- **A questão não tem endereço próprio.**
  - A web a abre dentro de `/questoes`, pelo id da versão (`GET /api/questions/:id`). Esse id muda a cada revisão editorial.
  - A rota exige identidade: visitante ou conta.
  - A resposta certa e a explicação só aparecem depois que a pessoa responde (D15).
- **A base para uma URL estável já existe:**
  - a questão oficial tem identidade própria na prova: `editorial_question` com `UNIQUE(official_exam_id, official_question_number)` (migration 035);
  - família e curso da fonte são imutáveis;
  - a questão apresentada como imagem guarda o texto de apoio para busca e leitores de tela (migration 008).
- **O catálogo tem três formatos de edição:**
  - uma prova por ano: ENADE 2005, 2008 e 2011 (caderno comum) e POSCOMP;
  - bacharelado e licenciatura no mesmo ano: ENADE 2014, 2017 e 2021;
  - cadernos em variantes: PND 2025 e 2026 (tipos 1 a 5) e ENADE das Licenciaturas 2024 (Provas 1 a 10 e Ledor).

## Decisão proposta

1. **Três níveis públicos, em árvore sob a trilha.**
   - **Trilha** (já existe): `/enade/computacao`.
   - **Edição**: `/enade/computacao/2021-bacharelado`. Mostra a prova, a modalidade, o link do PDF oficial, a lista numerada das questões publicadas e o acesso à prova completa.
   - **Questão**: `/enade/computacao/2021-bacharelado/q14`.

   O segmento da edição é `{ano}` quando a trilha tem uma prova no ano (`/poscomp/2024/q14`, `/enade/computacao/2008/q12`). Quando há mais de uma modalidade, é `{ano}-{modalidade}`.

   Variantes do mesmo caderno, com as mesmas questões em outra ordem, não ganham páginas repetidas. A questão fica na primeira variante publicada, e as demais apontam canonical para ela. O tratamento será conferido por família na implementação, porque o acervo publicado da PND e das Licenciaturas 2024 precisa ser lido antes.
2. **A URL não depende da versão.** Ela vem da fonte (família, curso, ano e modalidade) e do número oficial da `editorial_question`. Uma nova versão editorial mantém a URL. Nenhuma migration é necessária nesta etapa.
3. **O servidor entrega o conteúdo, e a web abre a mesma questão.**
   - **Cabeçalho entregue pelo servidor:**
     - título, por exemplo "ENADE 2021 · Computação (Bacharelado) · Questão 14";
     - descrição com o início do enunciado;
     - canonical e Open Graph.
   - **Conteúdo em `<article>`:**
     - enunciado em texto e alternativas;
     - crédito da prova, com o link do PDF oficial e a página do caderno;
     - ligações para a edição e para a trilha.
   - **Comportamento da web:** a web abre a mesma questão nesse endereço e troca o conteúdo inicial pela versão interativa. O que o robô renderiza não pode divergir do que o servidor entregou. Por isso, a web não redireciona para `/questoes`.
4. **O que fica público.**
   - **Entra:** questão oficial publicada, de família servida (`EXAM_FAMILIES`) e com fonte verificada.
   - **Fica fora:** questões autorais e geradas por IA, que não são da prova e podem ganhar páginas próprias depois. Também ficam fora versões não publicadas, demonstrações e famílias desligadas.
   - **POSCOMP:** só entra quando a família for ligada. A página dele traz as salvaguardas do ADR-017: crédito à SBC e à Fundatec com link, aviso de projeto independente e canal de retirada.
   - **Discursivas:** ficam para a segunda etapa, porque têm modelo próprio e padrão de resposta do Inep.
5. **Resposta: proposta pendente de decisão.**
   - O gabarito oficial fica na página atrás de "ver resposta", com a fonte do gabarito.
   - A explicação continua aparecendo só depois de responder, como hoje.
   - Isso muda a D15 para a resposta oficial, então depende da decisão (a) abaixo e da pesquisa sobre conteúdo oculto.
6. **Sitemap.** Um índice de sitemaps, com um arquivo por trilha. Cada arquivo lista as edições e as questões, com `lastmod` da última publicação.
7. **Questões de Formação Geral repetidas.** A mesma questão de FG aparece nos cadernos de bacharelado e de licenciatura do mesmo ano. Ela aponta canonical para a primeira modalidade publicada, nesta ordem: caderno comum, bacharelado, licenciatura. A regra pode mudar conforme a pesquisa (item 3 do prompt).
8. **Custo no servidor.** As páginas leem o banco com cache curto, como as trilhas fazem hoje (60 s). O resultado inclui só campos públicos.

## Divisão

- **Claude (API e servidor):**
  - resolver as páginas de edição e de questão em `seo.ts` e `web-shell.ts`;
  - consulta pública de leitura;
  - índice de sitemaps;
  - testes de contrato com PostgreSQL real, incluindo o que nunca pode vazar: versões não publicadas, geradas, famílias desligadas e explicação antes da resposta.
- **Antigravity (web):**
  - rotas da SPA para edição e questão;
  - `parseTrackPath` aceitando os dois níveis novos, sem redirecionar.

  Começa depois das correções do #77 listadas na [revisão de 03/12](reviews/2026-12-03-antigravity-review.md).
- **Dados estruturados (schema.org):** só depois da pesquisa (prompt 2, itens 1 e 2). Se nenhum tipo gerar resultado enriquecido em português, a página continua valendo pelo texto indexável.

## Alternativas consideradas

- **URL plana** (`/questao/enade-computacao-2021-bacharelado-q14`). É mais simples, mas perde a árvore trilha → edição → questão. Essa árvore dá as ligações internas e a página de edição, que responde a buscas como "prova ENADE computação 2021".
- **URL pelo id da versão.** Quebra a cada revisão editorial e perde o histórico de indexação.
- **Página de questão só no cliente.** O robô depende de renderizar JavaScript, e prévias em redes sociais e outros buscadores ficam vazias.

## Pendências para Gabriel

- **(a)** O gabarito oficial fica na página atrás de "ver resposta" (proposta) ou continua só depois de responder?
- **(b)** A explicação assistida por IA também aparece na página pública depois da resposta, ou só no app?
- **(c)** Ordem proposta: ENADE Computação primeiro, que já tem acervo publicado; depois a PND; o POSCOMP quando for ligado.
