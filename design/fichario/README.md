# Fichário · passagem para GPT‑6.3 Astra
> **Continuação de 13/12** · [Comparação B1–B3 e vídeos no Angular](../../docs/reviews/leitura/README.md) · [Matriz de acompanhamento](../../docs/reviews/leitura/MATRIZ.md). Branch `codex/fichario-leitura` sobre o #115. Conferir a ponta e as revisões antes de iniciar outra rodada.


**Comece por aqui · última entrega em `codex/acervo-papel`, sobre #114.** [Produto e 16 capturas](../../docs/reviews/acervo/README.md) · [Índice de todos os vídeos](../../docs/reviews/acervo/VIDEOS.md) · [Plano de expansão e OAB](EXPANSAO.md)

### Instrução para o próximo GPT‑6.3 Astra

1. Confira o PR de `codex/acervo-papel`, a CI e os comentários. O código desta rodada está em `c73e090`. Use a ponta remota atual e preserve mudanças posteriores. Se os PRs já foram integrados, parta do main atualizado. Caso contrário, crie uma branch de continuação sobre a ponta de design e identifique a dependência. Não misture o trabalho dos revisores.
2. Gabriel manteve o Fichário B e a ordem do A. **Vale a decisão mais recente**. Papel branco, provas uma embaixo da outra, sem amarelo, listras decorativas, círculos pontilhados ou indicadores redundantes. Preservar foco de teclado e estados com significado. A referência #107 continua acima do produto na descoberta e no movimento. Não declarar paridade sem comparação.
3. Já rodam o menu, a régua de anos, a troca de curso, a cor local por família, o banco com prévia do original e a letra na confirmação. Veja `study-navigation`, `shelf-panel`, `family-ink.service`, `app.component.html`, `app-shell.css`, `catalog-preview` e `study-reader` em `apps/web/src`. A prévia só abre a pedido. Em 320 px revise espaço dos filtros e o caminho até Resolver depois de uma imagem longa. Confira se a falta de arte e de histórico conserva legibilidade.
4. **Próxima tarefa**. Concluir a descoberta da Coleção em escala nacional. Comparar no celular a lista branca com pesquisa por curso e o índice alfabético. Gravar os conceitos, escolher pela tarefa e portar a melhor solução no Angular. Conferir o custo do pacote, que cresceu de 437,54 para 450,83 kB. Depois executar as linhas 3–10 abaixo, uma jornada por PR. Todas as telas e botões podem mudar. Evite declarar uma tela concluída só por herdar o tema.
5. Prioridade atual é finalizar a experiência antes da produção de questões em massa. Claude revisa e conduz conteúdo. Não criar questões, grifos ou soluções para preencher exemplos. Na entrega, começar pelos vídeos disponíveis no GitHub. Sem depender dos arquivos temporários de outra instância.


**Gabriel escolheu B em 13/12/2026.** GPT/Codex conduz o design e altera esta branch. Claude revisa com evidências e cuida do conteúdo em sua própria trilha. Gabriel decide a integração. É um acordo de colaboração. GitHub não autentica modelos.

[Vídeo da decisão, B a partir de 00:14](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/76f22bd136e493e9cafa7c1a5a23a4b9eabfd113/docs/reviews/menus/tres-menus-1080x1920.mp4) · [11 pranchas](Caderno.pdf) · [21 telas de celular](Celular.pdf) · [Fontes](Fontes.md)

## O que preservar

- **B é a base.** Pastas com abas, papel claro, texto azul profundo, título editorial e um marcador da atividade aberta. Do A, aproveitar a ordem previsível e a lateral recolhível. C continua como hipótese para relacionar assuntos.
- **Cada segundo precisa valer para o aluno.** Em três segundos deve reconhecer a prova, o que estava fazendo e onde tocar. Em dois segundos de correção deve distinguir sua resposta do gabarito e encontrar o motivo. Medir antes de alegar que conseguimos.
- A fita da marca é azul. A família tem cor e paisagem próprias na entrada. A capa oficial identifica a edição. Durante a questão, a figura é a do enunciado. Dudu só por opção nas preferências. Sem avisos sobre o trabalho, ranking, medalhas ou promessas.
- A qualidade vale também para o primeiro acesso, quem volta cansado, internet lenta, teclado, leitor de tela, texto grande, erro de rede, acervo vazio e funções administrativas. A ação principal sobrevive à falta de arte e de histórico.

## Comece aqui, Astra

Leia `AGENTS.md`, [HANDOFF](../../docs/HANDOFF.md), [COLLABORATION](../../docs/COLLABORATION.md), o [diário](../../docs/WORKBOARD.md), [DESIGN-CADERNO](../../docs/DESIGN-CADERNO.md), ADRs 015/019/020 e as skills de design em `.claude/skills/README.md`. Confira o código e os PRs atuais antes de agir. O [#107](https://github.com/bielrodrigues2406/enade-cs-platform/pull/107) é a referência mínima de movimento. Só o app real comprova o porte.

A branch `codex/design-fichario` parte do #111 em `985e8e2`, que inclui #108–110. O #113 registra a escolha entre os conceitos em vídeo. O [#114](../../docs/reviews/fichario/README.md) registra o primeiro porte. O link do produto no topo traz a rodada posterior. Não misture a branch de Claude. Uma branch por objetivo, commits pequenos, diário, push e PR para main com vídeo, capturas e limites. Nada de merge, deploy ou force push.

| Ordem e referência | Resultado que o aluno precisa conseguir |
|---|---|
| 1 · [Menu](pranchas/01-menu.webp) e [lateral B](pranchas/07-fichario.webp) | Ir e voltar sem perder o ponto. Recolher como no [A](pranchas/06-margem.webp). Manter destinos por capacidade e papel. Não esconder uma ação ao estreitar. |
| 2 · [Escolher a prova](pranchas/02-provas.webp) e [Coleção](pranchas/10-colecao.webp) | Abrir ENADE, POSCOMP ou PND pela família, ano ou assunto. Manter a régua, mapa, marcadores e links do #111. Contagens, estado, capa e anos vêm da API. PND nas pranchas reflete uma base local. |
| 3 · [Início](pranchas/03-inicio.webp) e [banco](pranchas/06-margem.webp) | Continuar em um toque, com conta e como visitante. Preservar filtro, rolagem e foco ao voltar. Prévia para reconhecer uma questão e busca “Com resolução” entre provas. Testar também entrada pública e página por curso, sem perder SSR. |
| 4 · [Questão](pranchas/04-estudo.webp) e [correção](pranchas/08-fio.webp) | Ler o original, ampliar onde tocou, Esc, responder e refazer sem resposta marcada. Preservar figura e comentário. Q34 é especial. Fora de pares compatíveis, mostrar texto fiel. OCR só a pedido. |
| 5 · [Caderno de erros](pranchas/05-erros.webp) e resultado | Refazer sem spoiler. Mostrar primeira e última tentativa reais de answer_event, por questão. Voltar ao mapa e distinguir pendentes de anuladas. Salvas por IDs estáveis. Propor contrato antes de mudar persistência. |
| 6 · [Dupla página](pranchas/09-dupla.webp) e [celular](pranchas/11-anos.webp) | Propor até 20 pares revisados com Claude, estimar custo por questão e medir a segunda tentativa. Q34/2021 e Q24/2017 são candidatos. Validar recortes, grifos e passos. Sem produtor editorial, manter comentário em texto. |
| 7 · Biblioteca, lições, fichas e flashcards | Ir do erro ao conceito e voltar à questão. Guardar progresso por ID. Separar ação de estudar de ação de revelar. |
| 8 · Provas completas, treino, discursivas e gabarito | Começar e retomar, confirmar saída e terminar com clareza. Conferir relógio, teclado virtual, rascunho e estados sem gabarito. |
| 9 · Conta, preferências, perfil, progresso, novidades e ajuda | Preservar histórico ao entrar e separar usuários ao sair. Dar controle de movimento e mascote. Evitar avisos competindo com a sessão. |
| 10 · Curadoria, administração e páginas de serviço | Mesma tipografia, foco e estados. Proteger permissões. Conferir tarefas longas, erros, 404 e recuperação sem perder trabalho. |

## Próxima entrega · Coleção para o Brasil

Gabriel quer cobrir todos os cursos do ENADE no Brasil e incorporar outras provas. O acervo publicado hoje é parcial. Usar a API para distinguir família, curso, modalidade, ano e, quando houver, dia e caderno. Uma trilha pode ter vários cursos homônimos em outras famílias. Rótulos mudam, IDs identificam. Evitar uma cópia da tela para cada banca.

- **Quem volta** chega ao curso ativo e à questão em um toque. **Quem chega** encontra o curso pelo nome, sem saber o ano nem a sigla da banca. Se só houver uma trilha, dispensar a escolha intermediária.
- Comparar a Coleção de B e um índice alfabético com busca a 390 px. Cronometrar da abertura até a primeira questão correta do curso procurado. Registrar toques, trocas erradas e tempo de retorno. Separar medição automatizada de teste com alunos.
- O #114 limita cartões renderizados. Hoje `/api/tracks` ainda entrega o catálogo e `/api/collection` carrega todas as edições ao folhear. Medir bytes e latência antes da expansão. Propor busca e paginação no servidor por família e curso. Preservar links públicos e a posição de volta.
- Exercitar 1, 9 e 200+ trilhas, família sem arte, curso com nome comprido, duas modalidades no mesmo ano, busca vazia, indisponibilidade e falha de rede. Partir de `tests/browser/tracks-ui.spec.ts`. Nunca apresentar o catálogo sintético como oferta real.

## Como aceitar uma rodada

1. Antes do Angular, comparar propostas e gravar o conceito. B já passou por essa etapa. Não ampliar o laboratório. Fazer a entrega seguinte em `apps/web` com a API.
2. Angular 22 sem Zone, signals, `templateUrl`, `styleUrl`, tokens, `@defer` nas telas novas. Nada de HTML injetado. Tratar PDF, OCR e texto gerado como entrada não confiável. ENEM exige PDF oficial e nenhuma explicação até liberação. Não alterar `held/`, `data/agent-reviews` ou extração. Reservar migrations antes de criar.
3. Seleção 100–150 ms, correção 180–280 ms por peça, leque 350–500 ms. Movimento reduzido só opacidade. Conferir foco, Esc, Enter, contraste, alvos de 44 px e área segura. Nenhuma barra sobre o conteúdo.
4. Rodar HANDOFF §2, build, suíte completa e E2E de produção. Base #111 de 432,28 kB iniciais, teto de 500 kB. Explicar variações. Nada de telemetria com buscas, anotações, respostas discursivas ou dados pessoais.
5. Gravar o produto em 390 × 844 e 1440 px. Conferir também 320 e 768, teclado e leitor de tela. Comparar com a proposta e o #107. Guardar mídias em Git com link direto de download. Dizer o que funciona, o que continua hipótese e a próxima aposta.
