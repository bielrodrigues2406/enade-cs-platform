# O que o aluno perde se isto sair?

17 de dezembro de 2026 · Revisão do #127 a pedido de Gabriel. A orientação mais recente substitui a frase de troca de R2. RED-1 continua separado de MOV-1.

O problema mais caro é sugerir uma ação só porque o sistema consegue executá-la. Uma repetição logo após ler a resposta pode registrar como progresso a lembrança de uma letra. Uma pessoa pode querer conferir a resolução de novo. Isso não exige outra tentativa.

## O que mudou no estudo livre

| Momento | Decisão | Como tentar quebrá-la |
| --- | --- | --- |
| Confirmação | Uma única ação fixa. A letra selecionada na confirmação evita enviar outra opção quando a seleção saiu da vista. | Tocar numa letra, rolar, confirmar por teclado. Falha de rede deve preservar a escolha. |
| Correção | Letras identificam “Marquei” e “Gabarito”. No acerto só o gabarito recebe rótulo. Sai a frase de resultado visual, o carimbo de salvamento e o histórico de troca. Resultado no nome acessível do grupo focado. | Trocar A por C numa revisão posterior. Não exibir “Antes”, “Agora” nem duas fileiras. Sem chave, mostrar a impossibilidade de conferir. |
| Explicação | Original preservado. Atalhos quando o documento separa resposta e explicação. Na dupla página sem comparação eles somem. A letra no título da explicação orienta quem saltou o original. | Comparar 390 e 1440 px, abrir a ampliação e voltar. Sem comentário, não oferecer um salto vazio. |
| Após erro | “Minha reflexão” abre o campo a pedido. Manter privacidade, rascunho e proteção ao sair. O botão principal avança, encerra ou volta ao contexto. | Abrir por teclado, digitar e voltar. Cancelar a saída deve recuperar o rascunho. |
| Resultado | Um total de acertos e linhas que abrem a correção. Não há dois placares para uma tentativa. A retomada só mostra mudança de letra se houve mudança. | Rever uma linha, voltar ao resultado, conferir que o placar permaneceu idêntico. |
| Volta | Removida a lista do Início que convidava a repetir até erros recém-cometidos. O Caderno de erros abre a correção durante a espera. O campo `ready` da API libera a revisão em branco depois do intervalo existente de um dia. | Conferir o mesmo item recente e depois de 25 horas. Não confundir com o treino de prova, que tem regras próprias. |
| Caderno de erros | A data fica no item. Sai a barra que repetia as quantidades. O filtro aparece para vários assuntos e aplica a seleção diretamente. Desempenho por assunto abre a pedido. | Conferir um único assunto, uma lista de duas questões em espera e a redução de 21 para 20 itens após uma revisão. |

A captura de ENADE Computação 2011 Q10 a 390 × 844 com A marcada mostra o ganho. A fração E, antes fora da área de leitura inicial, aparece inteira. Isso depende da altura e do conteúdo. Não é uma garantia para qualquer prova.

## Próximas decisões

A coluna de decisão abaixo é uma recomendação. Não significa que a tela já mudou. P1 afeta a tarefa ou a confiança. P2 reduz atrito. Os nomes apontam para `apps/web/src/<nome>.component.html` e respectivos módulos. A navegação está em `study-navigation.ts` e `public-pages.ts`.

### P1 · Onde o produto contradiz a intenção

| Superfície | Diagnóstico | Corte e critério de aceite |
| --- | --- | --- |
| Entrada · landing, exam-index, cover-shelf | “Qual prova você vai fazer?” é clara. O maior botão de conta sugere cadastro obrigatório. O atalho para buscar e o filtro do índice disputam com “Isso já caiu?”. | RED-1. Manter o leque, um acesso por família disponível e uma busca de fato. “Entrar” dá acesso ao cadastro. Não oferecer OAB como destino de estudo vazio. Testar pesquisa por ano, curso e assunto sem conta. |
| Curso · course-exam, edition-browser, public-trail | A escolha de edição custa outra apresentação do produto. O HTML inicial e a tela Angular podem pôr os mesmos anos em lugares distintos. | Mostrar a edição mais recente disponível por modalidade primeiro. Verificar com JavaScript lento que um toque em 2021 continua em 2021. |
| Edição · public-edition, paper-sheet | Mapa e lista enumeram os mesmos números. Cinco caminhos antes do mapa em 2011. “Fazer a prova completa” pode prometer conteúdo ausente. | RED-1. Um índice alterna “Números” e “Assuntos”, preservando foco e lacunas. Começar na primeira disponível ou continuar. Agrupar PDFs. Manter “Resolvi no papel” e avisar onde a marcação fica salva. |
| Banco · app, catalog-preview, saved-list | Nos primeiros itens de Computação o título tem menos espaço que a soma de ano, modalidade, área e origem. Dois comandos por linha. | Agrupar apenas vizinhos com a mesma edição e origem sem reordenar a busca. Título abre a questão, prévia continua independente. Origem explícita por item quando mista. Voltar precisa recuperar foco, filtros e posição. |
| Biblioteca · core-map, core-area, core-lesson, library | Algoritmos e Sistemas aparecem em duas listas. Três áreas mandam “comece por aqui”. A barra mede incidência histórica, não domínio do aluno. | Uma lista por área. “13 lições” vira acesso direto. Peso, período e denominador em “Como caiu”. Nenhum começo recomendado sem critério. Cortar imagens que não ajudam a deduzir algo. Preservar esquemas, revisão e fontes. |
| Discursivas · discursive | Sete “Não começada” na primeira vista móvel. Tema em segundo plano. | Agrupar por edição e modalidade. O assunto identifica a linha. Só rascunho, enviada e revisada precisam de estado. Manter aviso antes do envio irreversível e distinguir autoavaliação de nota oficial. |
| Provas e treino · exam | “246 questões” duas vezes sem filtro. “Anuladas ou ainda não publicadas” mistura decisão da banca com lacuna do acervo. | Repetir disponibilidade apenas quando o filtro a altera. Informar motivos distintos quando comprovados. Se a causa for desconhecida, usar “indisponível”. Mostrar a cobertura antes de iniciar o relógio. |
| Fim do simulado · exam, practice-request.ts | `misses()` soma erradas e em branco sob “Refazer as erradas”. Uma omissão por tempo não prova desconhecimento. | Dar prioridade a “Rever respostas”. Separar brancos de erros. Oferecer treino posterior pela seleção, preservando tentativa fechada. Não apagar “Tentar novamente” de erros técnicos. |
| Gabarito de 2026 · answer-key-2026, -promo, -table, -notebook, -card, -question, -peek | “Extraoficial” três vezes na primeira vista. O componente específico ainda descreve em frase a letra já marcada. | Uma advertência por superfície independente, inclusive impressão e link direto. Tirar selo vizinho ao título. Unir “Conferir minha prova” e “Marcar minha prova”. Conservar tipo de caderno, ressalvas por questão e crédito de IA. |
| Correção extraoficial · answer-key-discursive, -blocks, -inline, -sheet | O roteiro pode parecer um espelho do Inep. | Manter a distinção junto ao roteiro, sem recitar o aviso em cada passo. Testar texto, código, imagem e versão para impressão. |
| Menu · study-navigation, shelf-panel, exam-shelf, app | Um destino por tarefa é suficiente. O rodapé pode repetir a rota atual e a marca logo depois de um vazio. | Manter ordem previsível e troca de prova. No leitor, reduzir navegação global. No vazio, uma saída pertinente. Testar histórico isolado por prova e volta por Esc. |
| Progresso · progress, goal-ring, achievement-toast, badge | No primeiro acesso já “faltam 5”. Duas medalhas bloqueadas ocupam quase toda a tela. | Antes de uma escolha explícita, oferecer meta opcional. Priorizar o que mudou depois do intervalo. Não chamar acerto imediato de domínio nem gerar aviso sobre a leitura. |

### P2 · O que retirar e o que precisa ficar

| Superfície | Corte recomendado | Preservar |
| --- | --- | --- |
| Flashcards · flashcards | Eliminar a linha “BANCO DE DADOS” sobre “Banco de dados”. Reunir a origem comum no cabeçalho, mantendo-a em aberturas isoladas. | Quantos vencem hoje, revelar antes de avaliar, atalhos ao usar teclado. |
| Leitura · question-content, original-zoom, reading-panel, question-concepts | Só oferecer uma lição quando o vínculo ensinar o conceito em questão. Evitar dois rótulos de fonte na mesma linha. | Documento, página, limites de transcrição, pinça, Esc, teclado e aviso de que tamanho do texto não altera a imagem. |
| Conta · account, password-meter, profile | Evitar introdução antes dos campos e regras de senha no login. Em perfil preenchido, editar somente a seção solicitada. | Consequências para respostas de visitante, validação antes de enviar e revogação de sessões. |
| Novidades e mascote · news-dialog, mascot, dudu-figure, family-landscape | Uma indicação de novidade por acesso. Retirar figura quando desloca o próximo passo para fora da tela. | Dudu opcional, arte de descoberta e capas originais. Testar sem artes. |
| Falhas · public-missing, service-notice | A página 404 descreve em um parágrafo as mesmas duas saídas disponíveis abaixo. | Dizer qual questão faltou, voltar à edição se identificável, avisar manutenção e preservar escrita em risco. |
| Ensino · lessons, class-dashboard | Mostrar a ajuda de matrícula no vazio. Remover totais repetidos no detalhe de aluno. | Denominador, amostra pequena, privacidade da turma e diferenças de papel. |
| Administração · admin, activity | Isolar busca, autorização e redefinição. Recolher instruções extensas após o primeiro uso. | Confirmação de ações destrutivas, alvo identificado e motivo de bloqueio. |
| Curadoria · curation, sources, exam-import, question-imports | Mostrar primeiro o impedimento que bloqueia a publicação. Evitar repetir orientações completas na lista, detalhe e formulário. | Procedência, versão, conferência, permissões, anulação, direitos e identidade do arquivo. |

## Método e limites

- Inspeção de 65 templates Angular. Um componente, um trecho condicional e uma tela são unidades diferentes.
- Chromium local com PostgreSQL e acervo de teste. Visita como visitante a 390 × 844 e 1440 × 900 nas rotas `/`, `/enade/computacao`, `/enade/computacao/2011`, `/questoes`, `/caderno`, `/biblioteca`, `/flashcards`, `/discursivas`, `/treino`, `/provas`, `/conquistas`, `/gabarito-2026`, `/enade/computacao/2011/q10` e `/enade/computacao/2011/q9999`. A última é uma ausência intencional. Números do acervo são locais.
- T1–T4 e questões de controle também em 320 e 768 px. O evento de foco e o nome acessível não medem a fala de um leitor de tela. Conta, classes, administração e curadoria não receberam revisão visual completa de todos os estados. Não se inferiu preferência de alunos nem houve rodada com IA externa.
- Regra de entrega para as próximas telas. Identificar o que muda ao tocar, para quem a ação é útil e em que momento. Se duas ações chegam ao mesmo estado, preservar a de menor custo. Quando a informação muda confiança, consentimento, reversibilidade ou acessibilidade, testar a perda antes de removê-la.
