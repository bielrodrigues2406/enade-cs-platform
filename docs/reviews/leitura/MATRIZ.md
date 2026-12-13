# Inventário da interface · 13/12/2026

[17 visitas em 390 × 844](rotas.webp) em ordem de leitura, na base local com o menu simplificado. Os números abaixo correspondem aos quadros. Sessão de visitante, sem credenciais. Uma visita confirma a primeira dobra, não a conclusão da jornada. P0 bloqueia estudo ou confiança, P1 atrapalha tarefas frequentes, P2 precisa de investigação. Componentes em `apps/web/src`, sem o sufixo `.component`. Contratos em `study-navigation.ts`, `public-pages.ts` e `main.ts`. Cada estado sem quadro é uma pendência de inspeção.

| Endereço ou estado | Evidência e componentes | Prioridade e decisão |
|---|---|---|
| / visitante | 01 landing, cover-shelf | P1. As capas identificam a origem. O título ocupa duas linhas antes de o aluno encontrar a família. Comparar busca direta e lista por curso. |
| / com histórico e conta | home, goal-ring | P0. Validar se Continuar alcança o ID da versão certa depois de fechar o navegador e alternar trilha. Separar visitante de conta. |
| /#todas-as-provas | landing | P1. Comparar pesquisa e índice alfabético com cursos homônimos. Busca global de todas as questões não demonstrada. |
| /:família/:curso | 02 course-exam, public-trail | P1. Repete o título da inicial. Dar prioridade ao nome do curso, anos e modalidades sem perder SSR. |
| /:família/:curso/:edição | 03 public-edition, exam-index, edition-recap | P0. Quase todos os números têm o mesmo azul intenso. Testar vazios, anuladas e já respondidas sem depender de cor. |
| …/:edição/qN | 04 public-question, study-reader | P0. Q34 é a 32ª disponível de 33 nesta base. Diferenciar número impresso de posição e não preencher lacunas. |
| Endereço público inválido | 05 public-missing | P1. Há saída para a trilha. Uma rota geral desconhecida pode voltar ao banco, conferir separadamente. |
| Cabeçalho, rodapé e menu | [390](390menu.webp), [1440](1440menu.webp), app, study-navigation | P1. Sem numeração ornamental. Ícones no modo recolhido ainda dependem de reconhecimento. Verificar descoberta por toque. |
| Troca de prova | [estante](390provas.webp), exam-shelf, shelf-panel, family-landscape | P1. Cor local compete com seleção. Testar sua mudança para Preferências. |
| Troca de ano e mapa | edition-browser, exam-index | P1. Conferir régua a 320 × 568, versão sem capa e mudança de modalidade. |
| /questoes e paginação | 17 app, [busca](320banco.webp) | P0. Filtros progressivos implementados. Ainda falta testar demanda por resolução, erro e inéditas antes de alterar o contrato. |
| Prévia e salvas | [prévia](1440previa.webp), catalog-preview, saved-list | P1. A ação permanece próxima. Conferir o retorno após consultar uma figura longa e a distinção entre salvar questão e salvar resposta. |
| Objetiva, seleção e ampliação | [Q34](390questao.webp), question-content, study-reader | P0. Preservar a imagem, página e transcrição assistida. Repetir com código, fórmula, pinça física, Esc e última alternativa. |
| Correção, comentários e reflexão | [Q17 e nova tentativa](../correcao/README.md) · [Q34](390correcao.webp) | P0. Q17 com atalho e resultado único. Ausência de comentário em teste sintético. Verificar compreensão e leitura assistida em dispositivo. Reflexão e conceitos permanecem pendentes. |
| Próxima, refazer e encerrar | study-result, study-reader | P0. Testar resposta vazia ao refazer, falha de rede ou troca de página. [Volta](390volta.webp) retorna ao botão do item. |
| /biblioteca | 06 library, core-map | P1. Capas de caderno e contagens disputam espaço com os assuntos. Testar entrada pelo conceito errado. |
| /biblioteca/:área e /:lição sob a área | core-area, core-lesson, lessons, class-dashboard | P1. Confirmar leitura longa, exercícios e distinção entre percurso privado e turma. |
| /biblioteca/fichas/:ficha | library | P1. Validar acesso direto e volta à área com texto grande. |
| /flashcards | 07 flashcards | P1. Estado sem vencidas ainda mostra muitos números. Destacar a primeira ficha disponível. |
| /caderno | 08 review | P1. Vazio com saída única útil. Comparar primeira e última tentativa só com eventos disponíveis da mesma versão. |
| /conquistas | 09 progress, badge | P1. Meta, sequência e mascote precedem o aprendizado. Priorizar conceitos recuperados com evidência e data. |
| /provas | 10 exam | P1. Manter as capas oficiais. Conferir aviso de lacunas antes de começar a prova. |
| /treino | 11 exam | P1. Três fontes, área e quantidade antes do início. Simplificar por último formato usado, preservando separação de origem. |
| ?attempt=…&item=… nas duas seções | exam | P0. Separar testes de cronômetro, pausa, folha, revisão final, envio duplicado, resultado e gabarito. |
| /discursivas | 12 discursive | P0. Lista repete ano. Conferir rascunho, saída acidental e consulta ao padrão após envio. |
| /gabarito-2026 | 13 answer-key-2026, answer-key-notebook, answer-key-promo, answer-key-sheet | P0. Manter caráter extraoficial explícito. Verificar a troca de caderno sem perder respostas. |
| Detalhes do gabarito | answer-key-blocks, answer-key-card, answer-key-discursive, answer-key-inline, answer-key-peek, answer-key-question, answer-key-table | P0. Auditar ressalvas, tabelas e leitura por teclado por tipo de item. |
| Login e cadastro | 14 account, password-meter | P1. Entrar sem conta está no fim. Recuperação de senha não encontrada nos dois modos de AccountMode. |
| /perfil | 14 profile | P1. Visitante vê login. Falta sessão autenticada para avaliar preferências, senha e Dudu. |
| Novidades e ajuda | news-dialog | P2. Verificar se a novidade pode esperar. Não há rota de ajuda em SECTION_PATHS. |
| Espera, erro e manutenção | app, service-notice, mascot, dudu-figure | P0. Repetir offline durante resposta e durante consulta. Não oferecer reenvio cego. |
| Confirmações e avisos | choice-dialog, achievement-toast | P0. Aviso agora em fluxo após o conteúdo. Confirmar foco no cancelamento de uma saída com rascunho. |
| /administracao | 15 admin, activity | P1. Login para visitante. Auditar papéis e ações destrutivas com perfil autorizado local. |
| /curadoria | 16 curation, sources | P0. Login para visitante. Revisar fonte, licença e diferença entre rascunho e publicado. |
| Importação e conferência | exam-import, question-imports | P0. Conferir originais lado a lado, divergências e recusas. Nenhum conteúdo alterado. |

## Critério da próxima rodada

Gravar a mesma tarefa com um item sem tabela e um item sem explicação. Medir tempo entre confirmação e identificação de alternativa marcada, gabarito e primeiro argumento, com usuários. A velocidade da gravação não mede compreensão. Em seguida testar reabertura no dia seguinte, caderno de erros e troca entre duas trilhas. Reservar uma revisão por jornada.
