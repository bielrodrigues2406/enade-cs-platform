# Caderno: identidade e navegação multiexame

Status: direção aprovada por Gabriel em 04/12/2026 (marca **Caderno**, papel editorial claro, bastão de design e `apps/web` com o Claude). Executada em etapas revisáveis (seção 7). Complementa [DESIGN-QUALITY.md](DESIGN-QUALITY.md) e [UX-DESIGN-SPEC.md](UX-DESIGN-SPEC.md); em conflito, este documento vale para marca, navegação e as telas citadas.

## 1. Leitura do problema

A interface nasceu para uma prova (ENADE Computação) e recebeu o POSCOMP por cima. Auditoria em Chromium em 04/12/2026, com ENADE e POSCOMP ligados, em 1440, 768 e 390 px:

| Prioridade | Achado | Onde |
| --- | --- | --- |
| P0 | Página inicial somava as duas provas e chamava POSCOMP 2023–2026 de "ENADE" | `landing` (corrigido no #100) |
| P0 | Questão oficial do POSCOMP rotulada "Oficial · Inep" no banco e no início | `originLabel` sem crédito da família |
| P1 | Marca "Preparação ENADE · Ciência da Computação" ao lado de um seletor "POSCOMP": três nomes para o produto (marca, título da aba "CadernoCC", rodapé) | cabeçalho, rodapé, `index.html` |
| P1 | Seletor de trilha como caixa branca de formulário com barra grossa; vira adesivo sobre a capa azul | `track-selector` |
| P1 | Prova no celular: cerca de 88% da primeira tela antes do enunciado; a folha de respostas e "Revisar e finalizar" sobem para o topo; a mesma origem aparece cinco vezes; o assunto da questão aparece durante a prova (é pista) | `exam`, `question-content` |
| P1 | Início logado no POSCOMP fala de "próximo ENADE", do gabarito ENADE 2026 e da prova de 29/11 com 15 FG + 30 + 1 discursiva | `home` |
| P1 | Menu lateral plano, grupos de um item, "Discursivas" e "Gabarito ENADE 2026" fixos no POSCOMP | `study-navigation` |
| P1 | Recorte da questão ilegível a 390 px (texto do PDF fica com cerca de 6 px) | `question-content` |
| P2 | Banco lista "POSCOMP 2026 · Questão 1, 2, 3…": o título não informa; o assunto fica em letra miúda | `app.component.html` |
| P2 | Seção de edições da página inicial invisível até rolar (`opacity: 0`), deixando papel vazio abaixo da capa | `landing` |
| P2 | Grade de quatro cartões iguais com ícone ("Tudo o que a preparação pede") | `landing` |

Referência de qualidade dentro do próprio produto: `/gabarito-2026` (masthead de fio duplo, título em serifa, metadados em mono, folha com índice lateral). Tudo o que for redesenhado precisa estar no mesmo nível ou acima.

## 2. Leitura de design

Plataforma pública e gratuita de estudo para provas oficiais brasileiras, começando por Computação; público de graduação e pós, sessões longas no celular e no computador. Linguagem de **caderno impresso e jornal**: papel claro, tinta, fios finos, serifa para enunciados, mono para índices e metadados. Movimento contido. A tipografia é a do laboratório de design (`design/lab`, PR #105), com Archivo na interface. Desde 12/12/2026 a paleta é a do estudo azul (PORT-3): mesa clara e fria, tinta naval no texto e uma única cor de ação em cobalto, que substituiu a tinta quase preta e a terracota (valores em DESIGN-QUALITY §5). O produto é o conteúdo: a prova original, a página do PDF e o gabarito da banca.

## 3. Marca

- **Nome:** Caderno. Curto, editorial e independente de prova ou curso. O domínio continua `cadernocc.com.br`; o título da aba e o SEO usam "Caderno" (ADR-019 continua valendo para a estrutura dos títulos).
- **Símbolo:** a capa de um caderno vista de frente, em tinta naval (`--color-cover`), com a fita marcadora em cobalto (`--color-accent-bright`). É o único elemento de marca e aparece no cabeçalho, no favicon, nos ícones do aplicativo e no rodapé. (Até 12/2026 era a página com linha de margem e pautas sobre capa azul.)
- **Assinatura:** "Caderno" em Archivo 760, sem subtítulo fixo. O curso e a prova não fazem parte da marca; eles são o **caderno aberto** (seção 4).
- **Linha de margem:** fio vertical fino na cor de marca-texto atenuada, usado só na folha da questão. É assinatura, não estado.

## 4. Navegação multiexame: a estante

Hoje há três trilhas (ENADE Computação, POSCOMP, PND sem conteúdo). O FRONT-MAP prevê dezenas: 17 áreas do ENADE 2027, outras famílias e cursos. Um dropdown com caixa não escala e não informa. Decisão:

1. **O caderno aberto é o título da sessão.** No cabeçalho, depois do símbolo, a prova aberta aparece como texto: o nome da família em versalete mono com a cor da família, e o curso ao lado ("POSCOMP · Computação"). Sem caixa, sem barra; um chevron discreto e sublinhado no foco/hover. No celular, só o nome da família.
2. **A estante** abre ao tocar no caderno aberto: painel grande no computador (popover ancorado, 720 px) e folha de baixo no celular (diálogo em tela cheia). Lista as famílias como seções; cada trilha é uma linha de índice com nome, crédito da banca (Inep, SBC), contagens reais (questões oficiais, edições, intervalo de anos) e dois destinos explícitos: **Estudar aqui** (troca a trilha) e **Página da prova** (página pública do curso). Trilhas sem conteúdo aparecem como "em preparação", sem link. Com mais de oito trilhas, aparece um campo de busca que filtra por família, curso e banca.
3. **O menu lateral mostra o contexto.** No topo do menu, a ficha do caderno aberto (família, curso, banca, "Trocar") repete o contexto onde o estudante decide para onde ir; no celular é a primeira coisa do menu.
4. **Itens por capacidade, não por lista fixa.** Discursivas só aparecem em trilha com discursivas; o gabarito ENADE 2026 só na trilha ENADE Computação; Biblioteca e Flashcards nas trilhas do curso de Computação (o núcleo é de Computação). Grupos: Estudar (Biblioteca, Flashcards), Praticar (banco, treino, provas completas, discursivas, gabarito) e Revisar (caderno de erros, conquistas); Conquistas fica no menu porque o visitante sem conta também a usa. Nenhum grupo fica com um item só. Ao trocar para uma prova que não tem a tela aberta, o app volta ao banco de questões.
5. **A página inicial deslogada é a própria estante** (seção 5.1).

## 5. Telas

### 5.1 Página inicial deslogada (`/`)

- **Masthead** no papel claro, fio duplo como `/gabarito-2026`: à esquerda "Caderno" e a data por extenso em mono; à direita "Gratuito · sem anúncios · fonte oficial em cada questão".
- **Título editorial** em serifa grande, sobre o que o produto é, não sobre uma prova: provas oficiais, questão por questão. Linha de margem à esquerda do bloco.
- **Estante viva** logo abaixo do título, no lugar das folhas tortas: índice com pontilhado ligando o nome de cada prova à contagem real (como sumário de caderno), anos cobertos e destino. É a primeira escolha da página.
- **Questão do dia:** uma única folha real e legível (recorte oficial com crédito e página do PDF), escolhida de forma determinística pela data entre as trilhas disponíveis, com "Resolver esta questão" para a página pública dela.
- **Como funciona:** a demonstração animada atual, reduzida a uma coluna com três frases.
- **Princípios** em três colunas separadas por fio (não cartões): fonte primeiro, sem pista antes de responder, aberto e com retirada a pedido (`direitos@`).
- Nenhum conteúdo acima da dobra começa invisível; revelação ao rolar só com deslocamento curto e opacidade a partir de 0,6 quando o movimento é permitido.

### 5.2 Início logado

Mesma composição atual (capa, para você estudar, lateral), mas **toda frase e todo painel vêm da trilha aberta**: saudação sem nome de prova, gabarito ENADE 2026 só no ENADE Computação, painel "Formato da prova" a partir do formato oficial da trilha (blocos, tempo, alternativas) em vez da prova de 29/11 fixa, recomendação da Biblioteca só onde há núcleo.

### 5.3 Questão e prova

- **Durante a prova:** uma barra fixa (sair, "POSCOMP 2024 · Pós-graduação" sobre "Questão 12 de 70", tempo, pausar, folha). A folha de respostas é coluna lateral acima de 1000 px e folha de baixo abaixo disso, aberta pelo botão "Folha"; nunca vem antes da questão. A questão mostra só o recorte e uma linha de fonte ("POSCOMP 2024 · questão 12 · página 4 da prova oficial"); área, assunto e versão ficam para o resultado.
- **Modo foco:** enquanto o relógio corre, o menu lateral recolhe no botão "Menu" do cabeçalho, também no computador; ao pausar ou sair, ele volta.
- **Fora da prova (banco, página pública):** título, uma linha de assunto, uma linha de fonte com o PDF; versão vai para "Sobre esta questão".
- **Ler em texto:** o recorte ganha "Ler em texto" ao lado de "Ampliar" em qualquer largura (na etapa B, o botão deixou de ser só do celular, porque quem usa leitor de tela ou amplia a fonte também precisa dele). A transcrição continua identificada como automática e conferida por agentes, sem revisão humana, e a imagem continua valendo em caso de diferença.
- **Banco:** na questão oficial com assunto, o assunto vira o título da linha e "POSCOMP 2026 · Questão 1" vira metadado; o ano só aparece no metadado quando o título e a referência ainda não o mostram.

### 5.4 Resolução e correção (PORT-3, 12/2026)

Decidido sobre a Q34 da ENADE 2021 Bacharelado (Dijkstra) a 390 × 844, comparando o produto, o laboratório #107 e dois estudos com o mesmo conteúdo real:

- **Coluna contínua, não questão em foco.** O estudo A (enunciado, alternativas e correção na mesma coluna) deu 709 px de leitura na primeira dobra e as cinco alternativas em texto numa rolagem. O estudo B (barra fixa com letras e confirmar ao alcance do polegar) reservou 233 px para a barra e mostrou só letras. A barra fixa continua sendo a da prova (§5.3), onde a navegação pesa mais que a leitura.
- **Original primeiro na questão em imagem; alternativas em texto quando existem.** Em 520 das 683 questões publicadas o recorte é a questão (ADR-010). A transcrição do enunciado é ruim justamente onde há figura ou código: rótulos do grafo soltos na Q34, código em uma linha só e "funcaol" na Q20. Por isso o recorte continua sendo o enunciado, com "Ampliar" e "Ler em texto". Já as alternativas, conferidas por dois agentes, saem limpas e passam a aparecer em texto ao lado da letra, com a ressalva "em caso de diferença, vale o recorte original". Se alguma alternativa não tem texto (é figura), a folha volta a ser só de letras (`question-options.ts`, a mesma regra no banco e na prova).
- **Correção em camadas** (`answer-feedback.component`): primeiro o veredito com símbolo ("Você errou"/"Você acertou") e "Resposta salva no seu histórico."; depois a fileira de letras A–E com "Sua escolha" e "Gabarito" marcados, e as duas alternativas em texto, uma ao lado da outra. Tocar outra letra põe aquela alternativa ao lado do gabarito. Em seguida vêm a resolução em parágrafos na coluna de leitura, a fonte do gabarito, os conceitos e, no fim, a reflexão do Dudu. Se as alternativas são figuras, a fileira vira uma frase ("Você marcou B. Gabarito: C.") que manda comparar no recorte. Trocar a resposta nunca apaga a primeira tentativa: cada confirmação entra em `answer_event`.
- **Uma ação, sempre no mesmo lugar** (`answer-dock.component`). O botão fica fixo no pé da coluna, com esmaecimento acima e a margem segura do aparelho: "Confirmar resposta" (apagado até a escolha), "Confirmando…", e depois "Próxima questão". Na última questão ele diz para onde vai ("Voltar à seleção", "Ir para o caderno de erros", "Todas as questões da prova"). "Refazer" fica ao lado e devolve as alternativas com a escolha anterior marcada. A última alternativa nunca fica atrás do botão. O botão usa `aria-disabled`, nunca `disabled`, para não perder o foco nem o Enter dado logo após a escolha.
- **Modo questão no celular.** Até 700 px, com a questão aberta no banco ou na revisão, o cabeçalho e o rodapé do site saem e a barra da questão ocupa o topo, fixa: voltar, de onde é a questão ("ENADE 2021 · Ciência da Computação"), a posição ("1 de 2", lida como "1 de 2 nesta seleção") e o progresso em segmentos, até 12; acima disso, uma faixa contínua. O título vira "Questão 34", o número da prova. A página pública da questão mantém o cabeçalho público e o paginador próprio.
- **Número não é posição.** "Questão 34" é o número da prova; a posição na lista ("32 de 33 · todas as questões" na página pública, "1 de 20 nesta seleção" no banco) fica no paginador ou na barra, longe do título.
- **Nada sobre a leitura.** O aviso de conquista não aparece com a questão aberta, na prova nem nas telas de equipe; ele espera a pessoa sair (ADR-015).
- **Movimento.** A referência mínima são os vídeos do #107, medidos quadro a quadro (confirmar → correção em cerca de 600 ms; detalhes em `docs/reviews/2026-12-12-port3-questao-no-celular.md`). Seleção em 150 ms. Na correção, o veredito entra em 180 ms; as letras entram em mola, uma a cada 35 ms a partir de 60 ms; a comparação sobe aos 200 ms e a resolução aos 280 ms; a última letra assenta perto de 590 ms. O rótulo do botão troca em 180 ms. Com movimento reduzido, tudo vira só opacidade. Nada desloca o enunciado.

## 6. Regras de implementação

- Componentes novos com `templateUrl`/`styleUrl`; nada de HTML ou CSS em string TypeScript.
- CSS específico de uma tela sai de `styles.css` para o componente (o pacote inicial está a 4 kB do aviso de 500 kB).
- Só dados reais: contagens de `/api/tracks` e do catálogo; formato de prova do dossiê. Nada de data de prova inventada.
- Acessibilidade: estante com `popover`/`dialog` nativos, foco no título ao abrir, Esc fecha e devolve o foco; alvos de 44 px; contraste conferido para a cor de cada família sobre o papel.
- Validação de cada etapa: E2E existentes, Chromium em 1440/768/390 px com ENADE e POSCOMP ligados, teclado e movimento reduzido.

## 7. Etapas

| Etapa | Entrega | Estado |
| --- | --- | --- |
| A | Marca Caderno, estante, cabeçalho, menu lateral por capacidade, rodapé e crédito por família; `@defer` no início para o pacote inicial voltar a ~470 kB | entregue em `claude/design-caderno` |
| B | Questão e prova limpas (barra única, folha de baixo, linha de fonte, leitura em texto) e banco com assunto no título | entregue em `claude/design-caderno` |
| C | Página inicial deslogada (masthead, estante viva, questão do dia, princípios) com CSS próprio | substituída pela PORT-1d (apresentação do laboratório) |
| D | Início logado por trilha (saudação, gabarito, formato da prova e Biblioteca vindos da trilha aberta) | entregue em `claude/design-caderno` |

### Porte do laboratório (12/2026)

O laboratório de design (`design/lab`, PR #105) virou a referência das telas. O porte para o Angular vai por etapas revisáveis, cada uma com a API e os testes de que precisa:

| Etapa | Entrega | Estado |
| --- | --- | --- |
| PORT-1a | Busca pública `GET /api/search` ("Isso já caiu?"), com as regras de palavra do laboratório | entregue em `claude/design-caderno` |
| PORT-1b | Capas oficiais (página 1 do PDF) versionadas em `data/exam-covers` e servidas por edição pública | entregue em `claude/design-caderno` |
| PORT-1c | Base visual: tokens do laboratório, Archivo, botões em pílula de tinta, seleção em tinta, símbolo e ícones novos | entregue em `claude/design-caderno` |
| PORT-1d | Página inicial deslogada (apresentação com o leque de capas, "Isso já caiu?", estantes por trilha, todas as provas) com cabeçalho e rodapé públicos do laboratório; substitui a antiga "Preparação ENADE" | entregue em `claude/design-caderno` |
| PORT-2 | Página por curso (`/enade/computacao`, `/poscomp`, `/pnd/computacao`) no lugar do dossiê da trilha: a apresentação da página inicial só com o acervo do curso, "Como é a prova." (formato e áreas) e a prova completa pela página da edição | entregue em `claude/design-caderno` |
| PORT-2b | Página do ENEM, só com dados reais (ou fixture rotulada) | a fazer |
| PORT-3 | Prova e questão. Primeira entrega (12/12): paleta azul, alternativas transcritas na questão em imagem, correção em camadas, posição separada do número e aviso de conquista fora da questão. Segunda rodada, no patamar dos vídeos do #107: modo questão no celular, botão fixo de confirmar e avançar, fileira de letras com comparação e "Refazer" (§5.4) | referência em `claude/elegant-einstein-u5hxy5`, sem PR; o design passou ao Codex em 12/12 |
| PORT-4 | Início logado, shell, seletor de prova e paleta de comandos | a fazer |

### Onde está a página inicial (PORT-1d)

| Peça | Arquivos |
| --- | --- |
| Página | `landing.component.{ts,html,css}`: dobra (título, ações, leque e fatos do acervo), "Isso já caiu?" (busca, escopo, linha de contagem, assuntos para testar), estantes, todas as provas e fechamento com o Dudu |
| Regras puras | `landing-collection.ts`: estantes por trilha (`buildShelves`), leque (`fanPaths`), fatos (`collectionFacts`), linha de contagem (`countLine`), acertos por edição (`hitsByEdition`), textos com artigo (`leadText`, `shelfNote`, `splitText`) |
| Voo das capas | `cover-flight.ts`: cópias `.in-card` criadas fora do modelo (por isso estilizadas em `styles.css`), presas à rolagem até pousar na estante; com movimento reduzido nada voa |
| Estante e índice | `cover-shelf.component.*` (capas reais de `/api/exam-covers`, acesas ou apagadas pela busca) e `exam-index.component.*` (todas as provas por trilha, alvo de "Provas" no cabeçalho) |
| Cabeçalho e rodapé públicos | `.landing-mode` em `styles.css` e `app-shell.css`; navegação "Principal" em `app.component.html`, com `scrollToSection` e `followSection` em `main.ts` |

Armadilha: a regra global `header { … }` de `styles.css` (fixa, com desfoque) pega qualquer `<header>`; dentro de componentes use `div`. Testes: `tests/landing-collection.test.ts` (unitário), `tests/browser/landing.spec.ts` (vale com o acervo vazio do CI) e `tests/production/landing.spec.ts` (leque, busca, teclado, movimento reduzido e falha de carga sobre o build otimizado e a CSP real, com três provas de teste e capas do manifesto).

### Onde está a página de curso (PORT-2)

A página de curso é a própria página inicial com a entrada `course` (id da trilha): o mesmo leque, a mesma busca e a mesma estante, restritos ao curso. Não há componente de página separado para não duplicar a busca e o voo das capas.

| Peça | Arquivos |
| --- | --- |
| Página | `landing.component.{ts,html,css}` com `course` e `signedIn`: linha acima do título (`.in-kicker`), texto da dobra e da busca do curso, estante só do curso (o nome da prateleira não vira link), "Como é a prova." no lugar de "Todas as provas" e, com conta, sem o convite do fechamento. Trocar o escopo da busca leva à página do outro curso com `?q=`; o endereço com `?q=` chega na busca já feita e com foco |
| Regras puras | `course-page.ts`: linha acima do título (`courseKicker`), textos (`courseLead`, `courseAskLead`, com "A prova oficial" no singular e o aviso de provas em preparação), leque do curso (`courseFan`), endereço de outro escopo (`scopePath`), formato vigente e por período (`currentFormat`, `formatPeriods`) e áreas com a base da família primeiro (`areaRows`) |
| Como é a prova | `course-exam.component.{ts,html,css}`: lê `GET /api/tracks/:id` e avisa `settled` com o `pageTitle`; blocos do formato como barra proporcional, períodos e áreas que abrem o banco filtrado |
| Curso sem provas | PND enquanto `available` é falso: título "As provas estão a caminho.", sem busca nem ações; o formato aparece, as áreas não |
| Prévia → aplicação | a página de curso só sai da prévia do servidor com o acervo e o título; o assunto ou a âncora do endereço são mostrados depois disso (`revealWhenShown`), porque antes a busca está escondida |
| Prova completa | "Fazer a prova completa" na página da edição (`public-edition.component.*`); o dossiê com a lista de edições saiu. O CSS do cabeçalho da edição que vinha do dossiê está em `public-edition-masthead.css` até o PORT-3 |

Testes: `tests/course-page.test.ts` (unitário), `tests/browser/tracks-ui.spec.ts` e `tracks-real.spec.ts` (página de curso simulada e com a API real), `tests/production/course-page.spec.ts` (estante do curso, áreas → banco, busca com `?q=` e troca de escopo, teclado, "Provas" do topo, PND em preparação, reflow de 320 a 1440 px com movimento reduzido) e `tests/production/tracks-ssr.spec.ts` (HTML do servidor, CSP, CLS e a prova completa pela página da edição).

## 8. Onde está no código (etapas A, B e D)

| Peça | Arquivos |
| --- | --- |
| Símbolo e assinatura | `#brandMark` em `app.component.html`; `.brand-*` em `styles.css`; `SITE_NAME` em `apps/api/src/page-head.ts`; título em `index.html` e `public-pages.ts` |
| Estante | `exam-shelf.component.{ts,html,css}`; agrupamento, busca e contagens puras em `exam-tracks.ts` (`shelfFamilies`, `matchesShelfQuery`, `officialCountLabel`, `editionsCountLabel`) |
| Cor da família | `[data-exam]` → `--color-family` em `styles.css` (estante, menu, página do curso e páginas públicas) |
| Menu por capacidade | `trackCapabilities` em `exam-tracks.ts`; `studyGroups` e `destinationAvailable` em `study-navigation.ts`; ficha da prova aberta em `study-navigation.component.html` |
| Crédito da banca | `authorCredit` no catálogo e no caderno de erros (API); `originLabel` em `origin-label.ts` |
| Pacote inicial | início com `@defer (on immediate)`; cache do painel em `home-snapshot.ts` |
| Início por trilha | `home.component.*` recebe a trilha aberta; formato vigente, fatos e mapa em `exam-tracks.ts` (`latestFormat`, `formatFactsLabel`, `formatMapLabel`) |
| Questão | `question-content.component.{ts,html,css}` com `variant`: `page` (assunto, título e linha de fonte), `exam` (só recorte e fonte curta) e `review` (assunto e fonte curta); linhas de fonte em `creditLine`, `editionLine` e `examSourceLine`; "Ler em texto" no mesmo componente |
| Prova | `exam.component.{ts,html,css}`: barra (`barKicker`, `positionLabel`, `exitLabel`), folha de respostas num único `ng-template` usado na coluna lateral ou no `<dialog class="sheet-drawer">` (`SIDE_SHEET_MIN_WIDTH`), rótulos das células em `sheetCellLabel` |
| Modo foco | classe `exam-focus` do shell em `main.ts` e `app-shell.css`; `compact` em `study-navigation.component.ts` |
| Banco | título e metadado da linha em `catalog-row.ts` (`catalogRowLabel`, `catalogRowMeta`) |

Testes: `tests/exam-shelf.test.ts`, `tests/exam-tracks-routing.test.ts` e `tests/catalog-row.test.ts` (unitários); no navegador, `tests/browser/tracks-ui.spec.ts` (estante, troca de prova e menu), `tests/browser/home-tracks.spec.ts` (início por trilha), `tests/browser/exam.spec.ts` (folha de baixo pelo teclado), `tests/browser/edition-exam.spec.ts` (barra, modo foco e pausa) e `tests/browser/image-question.spec.ts` (Ler em texto).
