# Caderno · Descoberta e volta ao estudo

[Celular · 390 × 844](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/e1d59440cfe15fafbd99db22494ac2843e1ec3a5/docs/reviews/essencial/caderno-390.mp4) · [Computador · 1440 × 900](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/e1d59440cfe15fafbd99db22494ac2843e1ec3a5/docs/reviews/essencial/caderno-1440.mp4) · [Antes e depois](antes-depois.webp) · [17 rotas](rotas.webp) · [Escala do acervo](ESCALA.md)

[Comparativo com o OK Passei](comparativo/README.md) · [Prompt para revisão independente](comparativo/PROMPT-GEMINI.txt) · [37 pranchas](comparativo/telas/README.md) · [Mapa do menu e pendências](comparativo/parecer/Decisoes.md)

Gravações de 15 e 16/12/2026. Angular otimizado, API local e acervo de 589 questões. Mesmo visitante dentro de cada gravação. Em cada vídeo, a seleção do curso, a edição e a questão 34 usam os controles reais. A volta à raiz simula outra visita no mesmo navegador. Depois da retomada, treino, flashcards, conquistas e índice são acessos diretos para comparar telas. A gravação não simula troca de dispositivo.

| Largura | Entrada | Curso | Mapa | Retomada | Treino | Flashcards | Progresso | OAB |
|---|---|---|---|---|---|---|---|---|
| 320 × 568 | [Ver](320-inicio.webp) | [Ver](320-curso.webp) | [Ver](320-edicao.webp) | [Ver](320-retomada.webp) | [Ver](320-treino.webp) | [Ver](320-cartoes.webp) | [Ver](320-progresso.webp) | [Ver](320-oab.webp) |
| 390 × 844 | [Ver](390-inicio.webp) | [Ver](390-curso.webp) | [Ver](390-edicao.webp) | [Ver](390-retomada.webp) | [Ver](390-treino.webp) | [Ver](390-cartoes.webp) | [Ver](390-progresso.webp) | [Ver](390-oab.webp) |
| 768 × 1024 | [Ver](768-inicio.webp) | [Ver](768-curso.webp) | [Ver](768-edicao.webp) | [Ver](768-retomada.webp) | [Ver](768-treino.webp) | [Ver](768-cartoes.webp) | [Ver](768-progresso.webp) | [Ver](768-oab.webp) |
| 844 × 390 | [Ver](844-inicio.webp) | [Ver](844-curso.webp) | [Ver](844-edicao.webp) | [Ver](844-retomada.webp) | [Ver](844-treino.webp) | [Ver](844-cartoes.webp) | [Ver](844-progresso.webp) | [Ver](844-oab.webp) |
| 1440 × 900 | [Ver](1440-inicio.webp) | [Ver](1440-curso.webp) | [Ver](1440-edicao.webp) | [Ver](1440-retomada.webp) | [Ver](1440-treino.webp) | [Ver](1440-cartoes.webp) | [Ver](1440-progresso.webp) | [Ver](1440-oab.webp) |

## Pouso das capas em 16/12

[Antes e depois de escolher uma prova](estante-comparacao.webp) · [320](320-estante.webp) · [390](390-estante.webp) · [768](768-estante.webp) · [844](844-estante.webp) · [1440](1440-estante.webp)

No celular, compare os primeiros cinco segundos com [a gravação anterior](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/b392ed4bbec270fd6a94ae4bb8ed6bed53867561/docs/reviews/essencial/caderno-390.mp4). Uma folha branca projetava sombra antes da chegada da imagem. Agora cada cópia só aparece após decodificação. A capa central tem prioridade e as outras abrem independentemente. A estante continua sendo a navegação real.

“Escolher uma prova” e o leque levam à primeira prateleira e passam o foco ao primeiro link. “Buscar um assunto” leva à pesquisa. Se houver consulta ou filtro ativo, a navegação preserva o contexto de busca. A faixa de posições só aparece nas provas com ocorrências da pesquisa. Testes em [landing.spec.ts](../../../tests/production/landing.spec.ts) seguram as imagens até a verificação do primeiro quadro, exercitam teclado e conferem a sinalização após busca.

Falta verificar o início da carga em aparelho físico com conexão limitada. A tela inicial de preparação ainda aparece na gravação. O gesto de abrir a edição merece um teste de continuidade sem atrasar o mapa. Manter a transição curta na ida e devolver foco e posição na volta.

## O que muda para o aluno

- A capa continua se movendo até a estante. O título identifica a prova quando o aluno abre o curso. A descrição geral deixa de enumerar o catálogo quando há mais de duas trilhas disponíveis. O índice abre a busca a partir de nove trilhas. A OAB aparece como nota editorial até a chegada da família. Não há rota fictícia, inclusão nos totais ou promessa de data.
- O mapa reserva o preenchimento escuro para interação. As lacunas mantêm contorno tracejado. Ao voltar à página inicial, o título da última questão e o botão Continuar bastam.
- Buscar executa a consulta. Filtros abre opções. Treino parcial aceita três itens com ou sem área. A escolha anterior de vinte continua sendo a inicial e o aviso de IA permanece quando pertinente.
- A meta aparece uma vez. Sem estudo recente, não há calendário vazio. O placar público e as duas rotas que o alimentavam foram removidos. As colunas antigas continuam intactas. As respostas e medalhas continuam pessoais. Flashcards omite zeros e evita a entrada em cascata. Biblioteca abre material disponível.
- O gabarito aceita quebra de texto nos controles. A folha empilha as colunas quando o texto ampliado ocupa quase toda a largura. Nenhuma letra ou explicação foi alterada.

## Revisão por tela

Complemento à [matriz de rotas e componentes](../leitura/MATRIZ.md). Os números seguem a [prancha](rotas.webp). Visitas diretas em sessão de visitante. Os estados condicionados a credenciais exigem uma revisão visual própria. P0 bloqueia a jornada ou a publicação. P1 indica a próxima decisão de produto.

| Quadro | Avaliação e próximo teste |
|---|---|
| 01 · Início | Alterado. Comparar o tempo até a primeira questão com busca de prova acima da dobra. Preservar as capas na primeira visita. |
| 02 · Curso | Alterado. Nome em primeiro plano. Testar nomes de cursos longos e diferentes habilitações. |
| 03 · Edição | Alterado. Verificar com estudantes se distinguem só gabarito de resolução sem consultar a legenda. |
| 04 · Q34 | Retorno à URL exata verificado nas cinco dimensões. P0 para zoom por pinça em celular físico e volta à posição exata do texto. |
| 05 · Endereço inválido | Visitado. Diferenciar indisponibilidade editorial de erro de rede. |
| 06 · Biblioteca | Alterada. Verificar salto das fichas para o conceito em que o aluno errou. Lição, área e impressão seguem pendentes de revisão individual. |
| 07 · Flashcards | Alterado. Conferir com baralhos sem cartões novos, vencidos e em dia. A indicação de autoria por IA segue visível. |
| 08 · Erros | Visitado. Oferecer acesso direto às questões ainda erradas com a trilha preservada. Dudu deve respeitar a preferência. |
| 09 · Conquistas | Alterada. O último erro corrigido pode ser mais informativo que medalhas bloqueadas. Comparar com histórico de tentativas. |
| 10 · Provas completas | Visitada. Simplificar a combinação entre modalidade, preparação e lacunas. P0 para a folha, cronômetro e revisão antes de entregar. |
| 11 · Treino | Alterado. A opção curta passa pela mesma API. Testar se faz sentido lembrar o tamanho por trilha. |
| 12 · Discursivas | Visitada. Repetição de ano e estado em cada linha. Agrupar por edição e revisar a experiência com teclado virtual. |
| 13 · Gabarito | Quebra corrigida a 200%. O conteúdo aqui é o da base. Retestar junto da atualização editorial do PR 119. |
| 14 · Perfil | Visitada a entrada. Rever o perfil autenticado, recuperação, preferências e saída. |
| 15 · Administração | A visita sem sessão leva ao login. Revisão de permissões, conta, cadastro de prova e importação continua aberta. |
| 16 · Curadoria | Mesma barreira de acesso. P0 para leitura lado a lado de original, item e proveniência antes de escalar. |
| 17 · Banco | Ação renomeada. P1 para consulta de inéditas, erros e salvas com contagem por trilha. Validar histórico do navegador após filtro, prévia e resolução. |
| Menu, cabeçalho, rodapé | 100 aberturas e fechamentos móveis devolveram o foco ao acionador. Conferir dispositivo físico e leitor de tela. |
| Início com conta e evolução | P0 para retomada após logout, troca de objetivo e aparelho. Separar o marcador do navegador da resposta armazenada na conta. |
| Correção e resultado | A proposta para reduzir duplicação e comparar tentativas está no [PR 118](https://github.com/bielrodrigues2406/enade-cs-platform/pull/118). Revisar após integração, sem misturar os diffs. |

## Como conferir

1. Seguir [HANDOFF](../../HANDOFF.md) com bancos separados para teste e demonstração. Executar migrações, testes, build, Playwright de desenvolvimento e produção. As gravações atuais usam c1a534b. O pacote inicial passou de 447,74 para 447,60 kB.
2. Conferir as rotas da prancha nas larguras da tabela. Em 390, repetir a 200% de texto e checar a largura do documento. Em 844, conferir a orientação horizontal. Em 390 × 844 com movimento reduzido, o axe não encontrou violações nas regras automáticas wcag2a, wcag2aa, wcag21aa e wcag22aa nas 17 visitas. O teste de largura não detectou transbordamento do documento. Isso não comprova conformidade AA completa, ordem de leitura nem ausência de sobreposição interna.
3. Conferir o caminho ENADE Computação → 2021 Bacharelado → 34 → reabrir / → Continuar. Esperar /enade/computacao/2021-bacharelado/q34. Verificar também com outra conta e com POSCOMP antes de afirmar continuidade entre aparelhos.
4. Para comparação com o laboratório, usar [o índice dos vídeos](../acervo/VIDEOS.md) e as [três hipóteses anteriores](../leitura/README.md). Esta entrega conserva o Fichário contextual e compara o produto com a base 7aa013c. A versão em produção pode diferir.

## Decisão de movimento em aberto

[Comparação em 390 × 844 de cada lado](pausa.mp4). Aos 7 s, observar o que acontece se o aluno parar de rolar a 240 px da origem. À esquerda, o código do PR 120 em c1a534b. A capa se sobrepõe ao título e aos controles. O ponteiro atravessa a camada, mas o texto fica encoberto enquanto a posição se mantém. À direita, uma folha de estilo temporária no navegador local coloca contagens, cabeçalho de busca e cabeçalhos das estantes acima das cópias. Isso protege a leitura, mas esconde parte da trajetória. A versão B ainda não foi incorporada à aplicação.

O clipe é uma sequência comparativa de capturas do Angular com as mesmas posições de rolagem, reproduzida a 30 quadros por segundo e com uma pausa deliberada. Usar os vídeos do início deste documento para o ritmo do produto. A seguir, encurtar a passagem atrás do campo e validar a pausa nos dois sentidos. Preservar a associação de cada capa com a posição de destino, os filtros e a preferência de movimento reduzido.

## Rodapé e origem de cada questão

[Vídeo no celular](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/codex/estudo-essencial/docs/reviews/essencial/rodape/rodape-390.mp4) · [Vídeo no computador](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/codex/estudo-essencial/docs/reviews/essencial/rodape/rodape-1440.mp4) · [Antes e depois a 390 px](rodape/antes-depois.png)

A marca apresenta a proposta uma vez. O local para conferir o original é a própria questão. A indicação da página e o link do Inep continuam ao lado do enunciado. A referência à OAB pertence ao índice e continua sem destino até existir uma prova disponível. O aviso de IA, a independência institucional e o canal de retirada permanecem à vista.

Na entrada pública com ENADE e POSCOMP, o rodapé passou de 765 para 614 px de altura em 390 × 844. A grade de links volta a uma coluna quando o texto precisa de mais espaço. Com fonte a 200%, as larguras mínimas anteriores faziam o rodapé exceder a área disponível em 216 px no desktop.

[320](rodape/320.webp) · [390](rodape/390.webp) · [768](rodape/768.webp) · [844 na horizontal](rodape/844.webp) · [1440](rodape/1440.webp)

Verificação em Chromium no build local de 79fc5b6. Nas cinco larguras, sem excesso horizontal a 100% e 200%, nem violações detectadas pelo axe no rodapé a 100%. Pelo teclado, “Todas as questões” abre o banco. Após abrir a primeira questão, o foco alcança o link da prova. O teste de produção cobre a navegação pelo contato com texto a 200%. Verificação em leitor de tela físico ainda pendente.

## Conta e histórico

[Vídeo no celular](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/codex/estudo-essencial/docs/reviews/essencial/conta/conta-390.mp4) · [Vídeo no computador](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/codex/estudo-essencial/docs/reviews/essencial/conta/conta-1440.mp4) · [320](conta/320.webp) · [390](conta/390.webp) · [768](conta/768.webp) · [844 na horizontal](conta/844.webp) · [1440](conta/1440.webp)

Na página pública, o benefício da conta é rever as respostas em outro aparelho. O cadastro preserva as respostas confirmadas do visitante. Entrar em uma conta existente mantém os históricos separados. A página de acesso também deixa de prometer uma explicação para toda alternativa. Os vídeos percorrem os formulários sem preenchê-los.

O marcador da última questão avulsa ou lição segue neste navegador. Treinos em curso têm persistência própria no servidor. Antes de prometer retomada universal, validar a mesma ocorrência, versão e posição em um segundo navegador. Cobrir logout, troca de trilha e questões retiradas. Nenhuma mudança de persistência nesta revisão.
