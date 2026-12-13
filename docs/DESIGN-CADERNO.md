# Caderno: identidade e navegação multiexame

Status: direção aprovada por Gabriel em 04/12/2026 (marca **Caderno**, papel editorial claro, bastão de design e `apps/web` com o Claude). Executada em etapas revisáveis (seção 7). Complementa [DESIGN-QUALITY.md](DESIGN-QUALITY.md) e [UX-DESIGN-SPEC.md](UX-DESIGN-SPEC.md); em conflito, este documento vale para marca, navegação e as telas citadas.

## Critério de revisão para cada tela · 13/12/2026

Antes de aprovar uma tela, leia os títulos, as ações e os rótulos em conjunto. Apague cada frase que apenas narra o que a pessoa já vê. Teste de novo sem cor, com teclado e com leitor de tela. Preserve a informação que ajuda a decidir, evita uma perda ou explica algo que a interface sozinha não comunica.

Na [correção](reviews/correcao/README.md), “Marquei” e “Gabarito” junto às letras já identificam as respostas. A frase completa continua acessível pelo título. Quando a questão só tem imagem e não oferece esses controles, a frase assume a função dos rótulos.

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

Plataforma pública e gratuita de estudo para provas oficiais brasileiras, começando por Computação; público de graduação e pós, sessões longas no celular e no computador. Linguagem de **caderno impresso e jornal**: papel claro, tinta, fios finos, serifa para enunciados, mono para índices e metadados. Movimento contido. Desde 12/2026 a paleta e a tipografia são as do laboratório de design (`design/lab`, PR #105): mesa de alabastro, ação e seleção em tinta escura (botões em pílula), terracota como único acento e Archivo na interface (valores em DESIGN-QUALITY §4). O produto é o conteúdo: a prova original, a página do PDF e o gabarito da banca.

## 3. Marca

- **Nome:** Caderno. Curto, editorial e independente de prova ou curso. O domínio continua `cadernocc.com.br`; o título da aba e o SEO usam "Caderno" (ADR-019 continua valendo para a estrutura dos títulos).
- Livro aberto com fita azul no cabeçalho e no favicon. Archivo para ações, Source Serif 4 para títulos de capítulos e JetBrains Mono para referências curtas como anos, siglas e números de questão.
- **Assinatura:** "Caderno" em Archivo 760, sem subtítulo fixo. O curso e a prova não fazem parte da marca; eles são o **caderno aberto** (seção 4).
- **Linha de margem:** fio vertical fino na cor de marca-texto atenuada, usado só na folha da questão. É assinatura, não estado.

## 4. Navegação multiexame: a estante

A API define as provas disponíveis. [Vídeos e comparação com a rodada anterior](reviews/capas/README.md).

1. **O caderno aberto é o título da sessão.** No cabeçalho, depois do símbolo, a prova aberta aparece como texto: o nome da família em versalete mono com a cor da família, e o curso ao lado ("POSCOMP · Computação"). Sem caixa, sem barra; um chevron discreto e sublinhado no foco/hover. No celular, só o nome da família.
2. A estante agrupa cursos por família. A capa troca de trilha, “Ver prova” abre a página do curso e “Continuar” retoma a última questão aberta pela edição. Com nove trilhas no catálogo, a busca aceita família, curso e banca. Cada família começa pelo curso ativo se ele corresponder à busca e revela seis cursos por vez.
3. O [Fichário](reviews/fichario/README.md) abre pela base no celular. No computador, a lateral pode ser recolhida sem perder os destinos. A leitura recolhe a coluna. As paisagens ficam na navegação e as provas mantêm as folhas de rosto oficiais.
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

### 5.4 Estudo individual · PORT-3

A [gravação e as medições](reviews/port3/README.md) usam a prova de 2021. O original abre a questão. As alternativas ficam em texto quando todas têm transcrição. A ação ocupa uma linha própria, fora da rolagem. A transcrição do enunciado só abre a pedido. Tocar o original amplia a região escolhida.
Ao confirmar, a escolha permanece marcada. Tocar outra letra muda só a comparação. Pares numéricos impressos com as mesmas chaves podem ser alinhados. O restante usa texto ou figura. Grifo, passos, região e comentários por alternativa dependem de revisão por versão.
A sessão compara a primeira e a última resposta confirmada. O marcador por trilha guarda no navegador o endereço, a versão e os IDs de eventos por visitante ou conta. A API valida o acesso aos eventos. Dudu continua opcional e fica fora da leitura.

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
| PORT-3 | Prova e questão | a fazer |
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
