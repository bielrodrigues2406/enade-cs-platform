# ADR 019 — Página pública por questão oficial

Status: **aceita** (03/12/2026, `SEO-Q1`).
- Proposta do Claude.
- Decisões de Gabriel registradas no fim.
- Regras do Google conferidas na [pesquisa do Gemini](reviews/2026-12-03-gemini-seo-research.md).

Complementa a [ADR-018](ADR-018-tracks-courses-areas.md), que criou as trilhas e o SEO de servidor delas.

## Contexto

- A [análise de mercado de 03/12](reviews/2026-12-03-gemini-market-analysis.md) aponta a página indexável por questão como o principal motor de aquisição. O motivo: o estudante cola um trecho de questão no buscador e chega à página dela. Isso combina com a direção aberta do ADR-017: questões oficiais sempre gratuitas e sem anúncios.
- **Antes desta ADR, só a trilha tinha página para buscadores.** O servidor entregava título, descrição, canonical e Open Graph em `/enade/computacao` e `/pnd/computacao`. O `sitemap.xml` listava `/`, `/gabarito-2026` e as trilhas disponíveis (`apps/api/src/seo.ts`).
- **A questão não tinha endereço próprio.**
  - A web a abria dentro de `/questoes`, pelo id da versão (`GET /api/questions/:id`). Esse id muda a cada revisão editorial.
  - A resposta certa e a explicação só apareciam depois que a pessoa respondia (D15).
- **A base para uma URL estável já existe:**
  - a questão oficial tem identidade própria na prova: `editorial_question` com `UNIQUE(official_exam_id, official_question_number)` (migration 035);
  - família e curso da fonte são imutáveis;
  - a questão apresentada como imagem guarda o texto de apoio para busca e leitores de tela (migration 008).
- **O catálogo tem três formatos de edição:**
  - uma prova por ano: ENADE 2005, 2008 e 2011 (caderno comum) e POSCOMP;
  - bacharelado e licenciatura no mesmo ano: ENADE 2014, 2017 e 2021;
  - cadernos em variantes: PND 2025 e 2026 (tipos 1 a 5) e ENADE das Licenciaturas 2024 (Provas 1 a 10 e Ledor).

## Decisão

1. **Três níveis públicos, em árvore sob a trilha.**
   - **Trilha** (já existia): `/enade/computacao`.
   - **Edição**: `/enade/computacao/2021-bacharelado`. Mostra a prova, a modalidade, os PDFs oficiais da prova e do gabarito e a lista numerada das questões publicadas.
   - **Questão**: `/enade/computacao/2021-bacharelado/q14`.

   O segmento da edição depende da modalidade:
   - Bacharelado e licenciatura dividem anos no ENADE, então levam sufixo: `2021-bacharelado`, `2021-licenciatura`.
   - Caderno comum, pós-graduação, docente e tecnologia têm uma prova por ano na trilha, então ficam só com o ano: `/enade/computacao/2008`, `/poscomp/2024`.

   A regra é fixa por modalidade, e não depende de quais provas estão publicadas. Assim, a URL não muda quando outra edição entra no acervo.

   **Adendo de 21/12/2026 (PUB-CURSOS):** os cadernos das áreas irmãs do curso, como Sistemas de Informação, ADS, Redes, GTI e Engenharia de Computação, levam a área no segmento em vez da modalidade: `/enade/computacao/2021-sistemas-de-informacao` e `/enade/computacao/2023-engenharia-de-computacao`.
   - Sem isso, SI 2021 cairia em `2021-bacharelado`, junto com Ciência da Computação, e os três cursos de tecnologia de 2021 cairiam em `2021`. Pelo item 2, essas edições sairiam do ar, inclusive a de Ciência da Computação.
   - A lista de áreas irmãs e o slug de cada uma ficam fixos em `apps/api/src/exam-courses.ts`. O título da questão também diz a área: "ENADE 2021 · Redes de Computadores · Questão 12".
   - Os endereços já publicados não mudam.
2. **Variantes esperam regra própria.**
   - Variantes são duas ou mais edições com questões publicadas que caem no mesmo segmento da mesma trilha, como os tipos da PND e as Provas das Licenciaturas 2024.
   - Nesse caso, **nenhuma delas ganha página pública** até a etapa da PND definir qual variante é a canônica. A regra é aplicada pelo código e coberta por teste, não por lista manual.
3. **A URL não depende da versão.**
   - Ela vem da fonte (família, curso, ano e modalidade) e do número oficial da `editorial_question`.
   - Uma nova versão editorial mantém a URL.
   - Nenhuma migration foi necessária.
4. **O servidor entrega a página, e a web abre a mesma página.**
   - **Cabeçalho:**
     - título, por exemplo "ENADE Computação 2021 · Bacharelado · Questão 14";
     - descrição com o início do enunciado;
     - canonical, Open Graph e `BreadcrumbList`.
   - **Prévia no corpo** (`<div id="page-preview">`):
     - a trilha de navegação;
     - o enunciado em texto;
     - o recorte em `<img>` com `width`, `height` e `alt`, quando a questão é imagem;
     - as alternativas;
     - a banca, o link do PDF da prova e a página em uma linha. A ressalva acompanha a transcrição, dentro de “Ler em texto” quando há imagem;
     - os links para a questão anterior, a próxima e a edição;
     - o aviso de projeto independente e o canal de retirada.

     A página da trilha também ganha prévia: a descrição e a lista das edições com página pública.
   - **Transição para a web:** o `app-root` chega com `hidden`.
     - A web carrega por trás e só troca a prévia pela versão interativa quando a página equivalente já desenhou o conteúdo, num único passo, sem tela de carregamento no meio (ver [Web](#web)).
     - Sem JavaScript, ou se a web falhar, a prévia continua legível.
   - **O que não pode acontecer:**
     - o HTML não varia por user-agent (não é renderização dinâmica);
     - a web não troca o canonical;
     - a web não redireciona o endereço para `/questoes`.
   - **Endereço que não existe:** qualquer endereço abaixo de uma trilha disponível que não é página recebe **404** com `noindex` e sem prévia, como `/enade/computacao/2099` ou `/enade/computacao/2021-bacharelado/q99`. A web não tem outras rotas sob a trilha, então esses endereços seriam "soft 404". Endereços de família desligada continuam com o `index.html` padrão.
5. **O que fica público.**
   - **Entra:** questão oficial publicada (versão atual), de família servida (`EXAM_FAMILIES`), com fonte verificada e de uma trilha disponível. Ou seja, a mesma seleção do treino (`eligible`), restrita à origem oficial.
   - **Fica fora:**
     - questões autorais e geradas por IA, que não são da prova;
     - versões não publicadas e demonstrações;
     - famílias desligadas;
     - discursivas, que têm modelo próprio e padrão de resposta do Inep e ficam para a segunda etapa.
   - **POSCOMP:** só entra quando a família for ligada. A página dele traz as salvaguardas do ADR-017: crédito à SBC e à Fundatec com link, aviso de projeto independente e canal de retirada.
   - **Imagens:** o recorte da versão atual de uma questão oficial publicada em imagem, de família servida, passa a ser servido sem sessão, com cache público curto (1 dia), para que uma retirada chegue aos caches em um dia. O `robots.txt` libera `/api/question-images/`. As demais imagens continuam exigindo sessão.
6. **Gabarito depois da confirmação** (Gabriel, 21/12/2026, substitui a decisão a).
   - O HTML público e a API individual da questão omitem a resposta certa e o link do gabarito. A mesma regra vale para a próxima questão antecipada.
   - Marcar uma alternativa ainda permite mudar de ideia. Só a correção de uma tentativa confirmada mostra a letra, a fonte e a página do gabarito.
   - Para consultar sem responder, use a edição da prova. A folha de conferência e o gabarito anual continuam separados do estudo.
7. **Explicação: decisão (b), que Gabriel deixou ao Claude.**
   - A explicação assistida por IA aparece **só depois de responder**, na versão interativa da mesma página, como no banco.
   - Ela **não entra no HTML do servidor** nem no `<details>`. Três motivos:
     - mantém a prática de responder antes de ver o comentário (D15);
     - deixa indexável só o que é oficial e verificável;
     - evita que comentários de IA em escala virem o conteúdo indexado. As políticas do Google sobre conteúdo em escala e sobre IA pedem revisão humana antes de publicar.
   - Se as explicações ganharem revisão humana registrada, a decisão pode ser revista.
8. **Questões repetidas: canonical por conteúdo.**
   - A mesma questão de Formação Geral aparece no bacharelado e na licenciatura do mesmo ano. Quando enunciado e alternativas normalizados são iguais, na mesma família e no mesmo ano, as cópias apontam o canonical para a primeira.
   - A ordem é: trilha, depois modalidade (comum, bacharelado, licenciatura, tecnologia, pós-graduação, docente) e, por fim, número.
   - As cópias continuam existindo, porque fazem parte da navegação da edição, mas não entram no sitemap.
   - Um enunciado com menos de 40 caracteres não é comparado, como um recorte sem transcrição.
9. **Sitemap.**
   - `/sitemap.xml` passa a ser um índice com:
     - `/sitemaps/paginas.xml`, com as páginas fixas e as trilhas;
     - um arquivo por trilha com páginas públicas (`/sitemaps/enade-computacao.xml`).
   - O arquivo da trilha lista as edições e as questões canônicas. Cada questão leva `lastmod` da publicação da versão atual e os recortes na extensão de imagens.
   - Não há `priority` nem `changefreq`.
10. **Custo no servidor.**
    - O catálogo público (edições, números, canonicais) é lido do banco com cache de 60 s, como as trilhas.
    - Cada página de questão lê só a sua versão.
    - Um erro do banco não fica em cache.

## Dados estruturados

Só `BreadcrumbList`, igual à trilha de navegação visível. A pesquisa de 03/12 mostrou que não há tipo de rich result aplicável à questão de prova:
- `FAQPage` foi encerrado em 07/05/2026;
- Practice problems saiu, segundo fonte secundária;
- `QAPage` exige respostas de usuários;
- Education Q&A exige cartões didáticos.

O valor da página vem do texto indexável.

## API

- `GET /api/tracks/:trackId/editions/:segment` devolve a edição com a lista de questões.
- `GET /api/tracks/:trackId/editions/:segment/questions/:number` devolve a questão pública:
  - enunciado, alternativas e recortes;
  - fonte e página da prova, sem gabarito;
  - número, anterior, próxima e canonical.

São públicas como `GET /api/tracks`: não exigem sessão e não trazem a explicação. O contrato está em [API.md](API.md).

## Web

Código em `apps/web/src/public-pages.ts` (contrato e leitura do endereço), `page-preview.ts` (troca da prévia), `public-edition`, `public-question`, `public-missing` e `public-trail` (componentes) e `page-preview.css` (estilo da prévia, global).

- **Endereço:** `parsePublicAddress` aplica as mesmas regras do servidor: segmento `AAAA` ou `AAAA-modalidade`, questão `q1` a `q999`, sem zero à esquerda. O resto abaixo de uma trilha disponível é a página não encontrada, também na web.
- **Troca da prévia:** a prévia sai quando a página equivalente desenhou o conteúdo.
  - A página da trilha e a página de edição avisam depois de receber os dados (`settled`). Desde o PORT-2 (12/2026), a página da trilha é a página de curso do laboratório, que espera o acervo e o dossiê (`GET /api/tracks/:id`).
  - A moldura da questão e a página não encontrada são pedaços carregados sob demanda e avisam no primeiro desenho (`shown`). Assim, os dados chegarem antes do pedaço não troca a prévia por "Carregando…".
  - Erro de sessão ou de rede não troca: a prévia e o título do servidor ficam. É também o que vê um robô sem sessão.
  - Se o foco estava na prévia, ele passa ao conteúdo da aplicação.
- **Título:** depois do boot, a web aplica o `pageTitle` da API, o mesmo do servidor. Enquanto a página carrega, fica o título anterior; a página não encontrada usa "Página não encontrada · Caderno"; as outras telas, o título do `index.html`.
- **Navegação:** os links das páginas públicas (caminho, lista da edição, paginação, "Próxima questão") mudam o endereço sem recarregar; Ctrl, Cmd, Shift e o botão do meio abrem outra aba, como o navegador faria. O voltar do navegador refaz a página do endereço.
- **Página de questão:** é a resolução do banco (mesmo `ng-template`), dentro de uma moldura com o caminho, a posição na prova e a paginação da edição. A questão vem da sessão (`GET /api/questions/:versionId`), para guardar a resposta como no banco; o endereço não muda.
- **Rótulo do gabarito:** "Gabarito publicado" para `ONLY_PUBLISHED`, com o aviso de que é o único publicado, e "Gabarito definitivo" nos demais casos. A regra é a mesma na edição, no banco e na prova e não nomeia a instituição, para valer no POSCOMP.
- **Caminho visível:** começa em "Início", como na aplicação. O `BreadcrumbList` leva o nome do site.
- **Aviso de novidades:** não abre sozinho nas páginas de edição e de questão. Quem chega da busca está lendo a prova.
- **Orçamento do pacote inicial:** a moldura da questão e a página não encontrada ficam fora do pacote inicial (`@defer`), que segue abaixo de 500 kB.

## Divisão

Gabriel liberou a implementação completa em 03/12.
- **Servidor, API, sitemap e testes:** Claude.
- **Páginas de edição e de questão na web:** Claude. A página de questão reaproveita a resolução do banco: resposta, correção, explicação, conceitos e reflexão. A lista de edições do dossiê liga cada edição à sua página ("Ver as questões").
- **Correções do #77 sobre esta base:** Antigravity (#80). O "Fazer prova" de cada edição abre a prova daquela edição; a página de edição usa o mesmo caminho em "Fazer a prova completa".

## Consequências

- O HTML de prévia tem estilos próprios e globais (`page-preview.css`), porque é pintado antes do Angular. Mudanças visuais na página de questão precisam manter a prévia coerente com a web.
- A página de edição só mostra "Fazer a prova completa" quando a prova completa da edição está disponível (`fullExam`), e o botão abre a prova daquela edição em `/provas`.
- **Robôs não criam sessão.** O `robots.txt` bloqueia `/api/` (exceto os recortes), então o robô que executa JavaScript não abre sessão nem lê a API pública: a web dele não termina de carregar, o `app-root` segue oculto e o que se indexa é a prévia. O HTML do servidor é a única fonte do conteúdo indexado.
- **Páginas sem prévia ficam expostas a esse bloqueio.** `/` e `/gabarito-2026` dependem da sessão para mostrar conteúdo. Para um robô, a web delas termina no erro de sessão. A correção é dar prévia de servidor a essas páginas também; fica como tarefa própria, fora desta ADR.

## Alternativas consideradas

- **URL plana** (`/questao/enade-computacao-2021-bacharelado-q14`). É mais simples, mas perde a árvore trilha → edição → questão. Essa árvore dá as ligações internas e a página de edição, que responde a buscas como "prova ENADE computação 2021".
- **URL pelo id da versão.** Quebra a cada revisão editorial e perde o histórico de indexação.
- **Página de questão só no cliente.** O robô depende de renderizar JavaScript, e prévias em redes sociais e outros buscadores ficam vazias.
- **Angular SSR com hidratação.** É a recomendação geral da pesquisa e continua possível no futuro. Hoje pede três coisas:
  - componentes seguros para o servidor (vários leem `window` e `localStorage` ao iniciar);
  - um processo de renderização ao lado da API;
  - a reorganização das telas do `App` (revisão do #77, achado 6).

  A prévia gerada pela API entrega o mesmo conteúdo indexável sem esse custo.
- **Gabarito carregado só no clique.** O Googlebot não clica, então o gabarito não seria indexado. Também arriscaria divergência entre o que o robô e a pessoa veem.

## Decisões de Gabriel (03/12/2026)

- **(a)** A consulta antecipada do [#90](https://github.com/bielrodrigues2406/enade-cs-platform/pull/90) foi substituída em 21/12/2026 pelo item 6.
- **(b)** Explicação na página pública: **"oq achar melhor"**. O Claude escolheu a explicação só depois de responder, fora do HTML do servidor (item 7).
- **(c)** Ordem: ENADE Computação primeiro, depois a PND, e o POSCOMP quando for ligado: **aprovado**. A PND entra quando a regra de variantes do item 2 estiver definida.
