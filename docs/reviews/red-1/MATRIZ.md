# Revisão das telas e dos caminhos antigos

18/12/2026 · Base de comparação [INT-1](../int-1/AUDITORIA.md) em `6bbbc67`. O inventário abrange os 65 arquivos `*.component.html` em `apps/web/src`, o diálogo e o documento inicial. Vários componentes compõem a mesma tela. **17 templates de componente mudaram diretamente**. Uma página que só herdou um estilo continua em revisão.

**P1** afeta a tarefa, a identificação da prova ou a confiança na resposta. **P2** reduz esforço ou pede verificação de outro estado. As referências entre parênteses indicam arquivos de teste em `tests/browser` ou, com a marca prod, `tests/production`. O teste de uma jornada cobre apenas os estados exercitados.

## Escolher e voltar

| Onde e componentes | Situação | Decisão e evidência | Próxima verificação |
| --- | --- | --- | --- |
| / · landing, cover-shelf, exam-index | P1 · parcial | Criar conta perdeu o preenchimento. As provas disponíveis e a busca permanecem antes das capas. Em ambiente local com acervo, ENADE Computação e POSCOMP. (landing, prod landing) | Comparar o tempo até pesquisar com a chegada das capas em rede lenta. Movimento fica em MOV-1. |
| / com conta · home, goal-ring | P1 · ajustado | Sai a chamada permanente para 2026 e a cobrança de meta repetida pelo mascote. Preservar a retomada. (home, home-tracks) | Conferir concorrência entre prova em andamento e questão aberta numa troca de dispositivo. |
| Menu · app, study-navigation, shelf-panel, exam-shelf | P1 · ajustado | Arquivo fora dos destinos recorrentes. Menu varia com a prova. Rodapé interno sem segundo menu. (navigation, tracks-ui, mascot) | Exercitar volta pelo sistema e histórico com leitor de tela. |
| Família e curso · family-landscape, course-exam, edition-browser, public-trail | P1 · parcial | Em /enade/computacao o acesso ao arquivo segue as capas. A paisagem não é condição para abrir uma família. (prod course-page, tracks-ssr) | Expor edições sem repetir a abertura do produto em famílias com muitos cursos. |
| /enade/computacao/2011 · public-edition, paper-sheet | P1 · ajustado | A pessoa escolhe mapa ou assuntos. A lista fica disponível se o mapa não vier. Preservar posições indisponíveis, impressão e conferência. (prod public-pages) | Voltar à mesma linha em lista longa. Medir a troca se o mapa chegar com atraso. |
| Questão pública · public-question, edition-recap | P1 · mantido | O caminho de edição continua disponível, inclusive em /poscomp/2023/q33. (prod public-pages) | A leitura em texto depende de conferência por questão. |
| /enade/computacao/2011/q9999 · public-missing | P2 · parcial | Menos instruções depois de um endereço inválido. O curso continua como saída. (prod public-pages) | Verificar links externos antigos e ausência de curso. |
| Entrada HTML · index.html | P1 · mantido | Conferir a prévia pública antes da hidratação separadamente da versão interativa. (prod public-pages, tracks-ssr) | Rever a prévia do arquivo quando a fonte oficial for integrada. |

## Arquivo de 2026

| Onde e componentes | Situação | Decisão e evidência | Próxima verificação |
| --- | --- | --- | --- |
| /gabarito-2026 · answer-key-2026, answer-key-promo | P1 · ajustado | Quatro opções pelo código e tema da questão 1. Sem seleção implícita na abertura. Código inválido exige escolha. A antiga peça promocional não é montada na interface. (answer-key) | Conciliar o PR #119 sem tratar a análise do Caderno como gabarito do Inep. |
| Folha · answer-key-table, answer-key-card, answer-key-peek | P1 · parcial | Menos títulos e comandos equivalentes. Preservar impressão, consulta rápida e marcações por código. (answer-key) | Rever textos impressos e procedência em cada caderno se mudar o estado editorial. |
| Caderno · answer-key-notebook, answer-key-question | P1 · ajustado | Evitar repetir a letra na explicação. O seletor de folha quebra linha a 320 px com fonte a 200%. Links novos trazem o código. Links antigos só com questão preservam 3103. (answer-key, testes de URL) | Conferir gestos em Safari móvel. |
| Resolução · answer-key-discursive, answer-key-blocks, answer-key-inline, answer-key-sheet | P1 · mantido | Roteiro, ressalvas e imagens pertencem à análise extraoficial. Sem mudança editorial. (answer-key) | Rever os roteiros divergentes na integração do #119. |

## Estudar e revisar

| Onde e componentes | Situação | Decisão e evidência | Próxima verificação |
| --- | --- | --- | --- |
| /questoes · app, catalog-preview, saved-list | P1 · parcial | Paginação pode quebrar linha com texto maior. A prévia e as salvas seguem no banco. (catalog, navigation) | Reduzir metadados repetidos na linha e testar retorno a filtros, foco e rolagem em lista longa. |
| Resolução · study-reader, question-content, original-zoom, reading-panel | P1 · mantido | Nas oficiais em imagem, a fonte é o original. Preservar zoom e respostas por letra de INT-1. (image-question, study) | Testar pinça e foco em dispositivo real. Nenhuma substituição por OCR. |
| Após responder · correction, question-concepts, answer-reflection, study-result | P1 · mantido | Uma leitura das letras e uma saída. Reflexão opcional. Consultar uma resolução não registra nova tentativa. (study, mascot, review) | Conferir o estado sem explicação com leitor de tela real. |
| /caderno · review | P1 · mantido | Revisitar a explicação e treinar quando a API habilitar são tarefas separadas. (review, resume) | Preservar a fila ao retornar de outra prova. |
| /treino e /provas · exam | P1 · ajustado | Contagem repetida reduzida. Indisponibilidade não afirma anulação. Ao terminar, rever respostas. Ao reabrir o histórico, distinguir erros, brancas ou ambos. (exam, edition-exam, enade-format) | Reabrir histórico não impõe espera por data no servidor. Conferir duração e faltas antes de estender formatos. |
| /discursivas · discursive, app | P1 · ajustado | Sem série de “Não começada”. Se a prova não oferece discursivas, há saída para objetivas. (discursive, home-tracks) | Agrupamento por edição, validade da transcrição e zoom em telas pequenas. |
| /biblioteca · library, core-map | P1 · ajustado | Um índice por área. Sem três recomendações de início. Percentuais são históricos do ENADE. (core, engagement, home-tracks) | Auditar fichas e figuras antigas individualmente. O número de provas do período ainda pertence ao acervo específico. |
| /biblioteca/:area e /:conceito dentro da área · core-area, core-lesson | P1 · ajustado | Incidências e previsões do ENADE saem da leitura de outras provas. Questões relacionadas identificam a prova de origem. (core-lessons, home-tracks) | Não extrapolar o núcleo de Computação para outras áreas. |
| /biblioteca/fichas/:ficha · library | P2 · mantido | Acesso direto à ficha. (engagement) | Conferir a legibilidade de cada ilustração antes de conservar ou remover. |
| /flashcards · flashcards | P2 · ajustado | Omitir o nome da área quando é igual ao título. (engagement) | Conferir baralhos longos e repetição da origem entre cartões. |
| /conquistas · progress, badge, achievement-toast | P2 · ajustado | Sem dívida antes da primeira resposta. A meta é configurável. Medalhas bloqueadas só aparecem ao expandir depois da primeira conquista. (engagement, mascot) | Avaliar se “Histórico” descreve melhor o destino. A meta padrão no servidor não mudou. |

## Conta, sistema e operação

| Onde e componentes | Situação | Decisão e evidência | Próxima verificação |
| --- | --- | --- | --- |
| Entrar e criar conta · account, password-meter | P1 · mantido | Entrada por ação explícita. (accounts, password-visibility) | Conferir conflitos de dados de visitante e recuperação por e-mail antes de prometer sincronização. |
| /perfil · profile, mascot, dudu-figure | P1 · ajustado no acesso | Só o perfil controla a visibilidade de Dudu. O navegador respeita preferências antigas. Alternar por teclado, recarregar e reativar. (mascot, mascot-motion, prod landing) | Sem esse controle no rodapé, um visitante sem conta mantém a escolha local anterior e não tem controle de edição. |
| Novidades, indisponibilidade e confirmação · news-dialog, service-notice, choice-dialog.html | P2 · mantido | Manter registros históricos identificados e confirmação de descarte. (news, service-messages, mascot) | Separar aviso temporário de histórico. Não cobrir o enunciado. |
| /administracao · admin, activity | P2 · pendente visual | Testes de permissão não avaliam densidade dos formulários. (admin) | Separar pesquisa, permissões e redefinição. Conferir a fila em celular. |
| /curadoria · curation, sources | P1 · parcial | Crédito oficial provém da prova selecionada. Autoral pede autoria. (curation, sources) | Rever bloqueios e créditos nos caminhos de edição e rejeição. |
| Importação · exam-import, question-imports | P1 · parcial | Escopo ENADE explícito no fluxo correspondente. Nenhuma mudança de extração ou permissão. (exam-import, question-imports) | Validar por família antes de ampliar o importador. |
| Turmas e lições · lessons, class-dashboard | P2 · restrito | Texto de exemplo revisto. Turmas permanecem específicas do ENADE e dependentes de habilitação. (lessons) | Rever a experiência docente antes de reativar. Não expor turmas genéricas. |

## Medições reproduzíveis

- Abrir a aplicação local com a API de teste e acervo de ENADE Computação e POSCOMP. Verificar as telas depois do carregamento, com movimento reduzido. Nos controles de mapa e assuntos, manter a mesma edição.
- Em 320 × 640, 390 × 844, 768 × 900 e 1440 × 900, foram registrados 21 estados por largura. A amostra inclui a escolha de caderno, 3103, código inválido, 404, Biblioteca, lição, metas, discursivas e banco em duas provas. Não houve rolagem horizontal do documento nos estados medidos. O perfil foi conferido à parte com conta de teste a 390 × 844.
- Após fixar a largura em 320 px e a fonte raiz em 200%, conferir a largura do documento contra a janela após o carregamento das fontes. Nos 17 caminhos medidos, a diferença foi zero. O caso de 3103 está em `answer-key.spec.ts`. A navegação do rodapé por Tab e Shift+Tab a 200% está em `tests/production/landing.spec.ts`.
- A 844 × 390, 20 visitas sem excesso de largura nem violações detectadas nas regras axe `color-contrast`, `label`, `button-name`, `link-name` e `duplicate-id-aria`. Trata-se de uma amostra de estados estáticos.

## Limites de liberação

A inspeção local não substitui a revisão de Claude em navegador real. Não há parecer de VoiceOver ou TalkBack, validação em aparelho físico ou revisão editorial de cada figura. A amostra de contraste automatizada não certifica WCAG. Não houve ampliação de catálogo, migração, envio a outra IA, teste com alunos ou implantação.
