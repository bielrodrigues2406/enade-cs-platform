# Quadro de trabalho

Atualizado em 22/12/2026. Regras em [COLLABORATION.md](COLLABORATION.md) (fluxo rápido, D34). Aqui ficam só as tarefas ativas, as reservas de migration e as decisões de Gabriel. Cada entrega fica registrada na descrição do seu PR; não há diário. O quadro e o diário até 19/12/2026 estão em [archive/WORKBOARD-ate-2026-12-19.md](archive/WORKBOARD-ate-2026-12-19.md).

Status: `pronta` · `em andamento` · `bloqueada` · `backlog`. O PR da tarefa tira a linha do quadro; o que está em revisão aparece na lista de PRs abertos.

## Tarefas ativas

| ID | Tarefa | Dono | Status | Depende de | PR / branch |
| --- | --- | --- | --- | --- | --- |
| DIR-1 | Direção de produto e design: visita, três formas de ler a questão, inventário de telas, fechamento de Computação e tese ([resumo](reviews/direcao/README.md)). Ordem de integração sugerida no resumo; a primeira é o PR de `codex/previa-da-questao` | Claude · revisão: Codex | em revisão | — | — |
| DIR-2 | Telas do estudo: prévia do servidor, estante e Provas com uma linha por curso, Treino em uma frase, oficiais primeiro no Banco, Flashcards em lista e lista de questões por link ([ADR-023](ADR-023-question-list-link.md)). Concorrentes, próximas provas e e-mail em [mercado e próximas frentes](reviews/direcao/mercado-e-proximas-frentes.md) | Claude · revisão: Codex | na `main`, aguarda deploy | — | #162 |
| DIR-3 | Entrada responde qual prova fazer (curso, capa e botão juntos) e início da conta com as provas da pessoa questão por questão. Dudu no início só quando há erro para refazer | Claude · revisão: Codex | na `main`, aguarda deploy | — | #163 |
| MESA-1 | Protótipo da Mesa de prova: marcar, riscar e corrigir sobre a folha oficial, com mapa da página tirado do PDF no lugar da medida por pixels ([ADR-024](ADR-024-exam-page-map.md)). ENADE 2021 Bacharelado, Q9 de 2017 para o caso sem A–E, Q24 e Q27 de 2014 para alternativa em figura e notas de amostra em cinco questões, fora de produção | Claude | protótipo, aguarda Gabriel | — | `claude/mesa-de-prova` |
| MESA-2 | Abrir o caderno: a prova oficial inteira para folhear, com as questões e as marcas da pessoa no papel ([ADR-025](ADR-025-open-booklet.md)). Só ENADE 2021 Bacharelado | Claude | protótipo, aguarda Gabriel | MESA-1 | `claude/abrir-o-caderno` |
| LEIT-1a | ADR-021 (leitura em blocos de texto puro na questão lógica, figuras recortadas a 300 DPI), migration 046, publicação e API; piloto ENADE 2021 Bacharelado com 32 das 33 objetivas (a Q22 fica com o recorte), sem conferência; a conferência vai para `held/` ([plano §6](DESIGN-CLOSE-PLAN.md#6-leit-1--ler-a-questão-no-celular)) | Claude | em revisão | — | [#145](https://github.com/bielrodrigues2406/enade-cs-platform/pull/145) |
| LEIT-1b | Conferir o piloto de leitura bloco a bloco contra o PDF (quem extrai não confere, ADR-010) | Antigravity | backlog | LEIT-1a | — |
| LEIT-1c | Exibir os blocos conferidos como corpo de leitura abaixo de 768 px (≥ 16 px calculados), com "Ver original" a um toque e rótulo da ADR-010; desktop sem mudança | Codex · revisão: Claude | backlog | LEIT-1a; merge após LEIT-1b; D31 | — |
| FECH-1 | T1 aguarda a revisão da retomada do visitante. T2 passou no #127. T3 depende do piloto de leitura. T4, T5 e T6 passaram no [#140](https://github.com/bielrodrigues2406/enade-cs-platform/pull/140), integrado em 19/12. [Critérios e medidas](DESIGN-CLOSE-PLAN.md#7-congelamento) | Codex · revisão: Claude | bloqueada | Revisão de T1, LEIT-1c e D32 (prazo) | — |
| LEIT-2 | Questão recomposta: as palavras impressas do recorte se distribuem na largura do celular, sem reconhecer texto ([ADR-022](ADR-022-recomposed-crop.md)). Vale para o acervo inteiro; o LEIT-1c continua para as questões com leitura conferida | Claude · revisão: Codex | em revisão | — | — |
| FECH-1 | T1 espera o ENT-CLS1. T2 passou no #127. T3 depende do piloto de leitura. T4, T5 e T6 passaram no [#140](https://github.com/bielrodrigues2406/enade-cs-platform/pull/140), integrado em 19/12. [Critérios e medidas](DESIGN-CLOSE-PLAN.md#7-congelamento) | Codex · revisão: Claude | bloqueada | ENT-CLS1, LEIT-1c e D32 (prazo) | — |
| ENT-CLS1 | Visitante que volta com uma questão para retomar: a entrada pinta o herói da primeira visita, com o leque, e depois troca para "Continuar" (CLS de 0,187 a 0,202 em 5 de 18 cargas na revisão do #140). Segurar o `ready` até `lastEdition` resolver quando o marcador tem caminho, ou desenhar o bloco de retomada na primeira pintura com espaço reservado. E2E de produção com `/api/collection/edition` respondendo depois do índice ([plano §7](DESIGN-CLOSE-PLAN.md#7-congelamento)) | Codex · revisão: Claude | pronta | — | — |
| CNT-OPT1 | Auditar a transcrição das alternativas das oficiais (frações, fórmulas, matrizes): ENADE 2011 Q10 tem B–E deslocadas e E sem numerador; POSCOMP 2023 Q33 tem matrizes achatadas. Corrigir ou marcar como sem transcrição confiável; as páginas públicas por questão também exibem esse texto | Claude | pronta | — | — |
| CNT-IMG1 | 12 recortes oficiais em WebP sem perda entre 406 KB e 1,2 MB (ENADE 2005 Q7, Q62, Q67; 2008 Q1, Q6, Q8; 2011 Q5; 2014 Lic. Q31; 2017 Q4, Q5, Q8, Q26); no 3G, o maior leva cerca de 14 s. Recodificar com perda só depois de conferência visual de fórmulas e figuras, por um caminho editorial que preserve a versão publicada | Claude | backlog | — | — |
| CONF-POS | Conferência às cegas das explicações do POSCOMP 2009 (67), 2011 (69) e 2015 (68), em `data/agent-reviews/explanations/` | Antigravity | pronta | — | — |
| POS-2016 | Extrair e explicar o POSCOMP 2016 (passado em 12/12) | Antigravity | sem retorno desde 12/12 | — | — |
| BIN-1 | Verificação no CI: recusar arquivo acima de 300 KB e vídeo ou PDF em `docs/` | Claude | backlog | D30 | — |
| ENG-2 | Meta que vale a partir da troca: subir a meta não encurta a sequência já feita (histórico de metas, migration a reservar). Na interface, a quem não escolheu e tem sequência calculada, oferecer manter 5 por dia | Claude | backlog: proposta, aguarda Gabriel | D33 | — |
| SEO-HOME1 | Prévia do servidor para `/gabarito-2026`. A primeira visita a `/` já recebe a prova e os links da estante desde o #140 | Claude | backlog | — | — |
| CQ-2 | **Obrigatória antes da passagem à fábrica de software:** revisar toda a base para manutenção humana (ENGINEERING-AND-DELIVERY §1.3). Primeiros alvos: `apps/web/src/main.ts` (1.652 linhas; ARCH-VIEW1, estado de tela único) e uma só espera do recorte para o Banco e para as páginas públicas | Claude · Codex | backlog | fechamento do design | — |
| DEPLOY | Publicar a `main` atual: a imagem sai no GHCR a cada merge; na EC2, `./atualizar.sh --pull` aplica as migrations novas. O POSCOMP só aparece com `POSCOMP` em `EXAM_FAMILIES` | Gabriel | aguarda Gabriel | — | — |
| A11Y-AVISO | Ouvir o aviso "Carregando original…" no VoiceOver (iOS) e no NVDA (Windows); o Orca já foi testado | Gabriel | pronta | — | — |
| REV-HUM | Revisão de professor dos 135 flashcards e das 12 fichas escritos por IA; depois, trocar o selo para "Revisado por …" | Gabriel (indica o professor) | backlog | — | — |
| LGL-1 | Texto de privacidade revisado pela instituição, contato oficial e prazo de retenção | Gabriel | backlog | D2 | — |
| FOCO-CC1 | Priorizar fechamento e lançamento de Computação + POSCOMP + 5 cursos irmãos de TI (`CONF-ENADE21`, `CONF-POS`, `POS-PUB2`, `PUB-CURSOS`, `DEPLOY`), mantendo outros ENADEs (ciclo 2027), provas de pós-graduação (ENA/PROFMAT, ANPEC) e ENEM preservados por demanda real; parecer do Claude no [#149](https://github.com/bielrodrigues2406/enade-cs-platform/pull/149#issuecomment-7917141077); falta o do Codex ([alinhamento 21/12](reviews/2026-12-21-foco-computacao-e-expansao.md)) | Gabriel · parecer: Claude, Codex | aguarda Gabriel | — | — |
| DEMANDA-1 | Bloco discreto sem login e sem dado pessoal para visitantes votarem ou sugerirem próximos cursos/exames (outros ENADEs, pós-graduação, PND) antes de expandir acervo ([proposta §3](reviews/2026-12-21-foco-computacao-e-expansao.md#3-prioridades-de-curto-prazo-computação--distribuição)) | Claude · Codex | backlog: proposta, aguarda Gabriel | FOCO-CC1 | — |

Antes de pegar uma linha, confira os PRs abertos: o PR em rascunho é a reserva da tarefa. Frentes de expansão já planejadas (ENEM-INV1, ENEM-MOD1, ENEM-DATA1, PND-LIC1, PAN-*, CC-*) e o backlog herdado de R1 (SIM-2, PRG-1, DIAG-1, ACC-1, PLN-1, REV-1, IMG-I1, IMG-U1, DS-3) estão descritos no [arquivo](archive/WORKBOARD-ate-2026-12-19.md#panorama-de-expansão). Confira o código antes de retomar uma delas; parte já pode existir por outras entregas. Ao priorizar, a linha volta para esta tabela.

## Reservas de migration

| Número | Tarefa | Dono |
| --- | --- | --- |
| 006 | SRC-1 — criada/aplicada localmente antes da publicação deste quadro | Codex |
| 007 | CNT-I1 — prioridade de importação solicitada por Gabriel em 26/10 | Codex |
| 008 | CT-1 — imagem da questão (passou ao Claude em 28/10, D8) | Claude |
| 009 | reserva antiga de SIM-1 cancelada após aplicação da 011; não reutilizar | Codex |
| 010 | CT-1b — não usada: a 008 cobriu as imagens; não reutilizar o número | Claude |
| 011 | PUB-A1 — publicação por agente (passou ao Claude em 28/10, D8) | Claude |
| 012 | SIM-P1 / núcleo de SIM-1 — treino parcial, reservada antes do código | Codex |
| 013 | PUB-A2 — assunto e nota; reserva observada na branch Claude `09a40f7`, ainda fora da main | Claude |
| 014 | ROLE-1 — papéis, convites e perfil (nome, prontuário) | Claude |
| 015 | IMP-1 — importação de provas com editor de caixas | Claude |
| 016 | IMP-1 — correção de gabarito na importação e inconsistências do lote | Claude |
| 017 | AULA-1 — turmas, aulas e presença | Claude |
| 018 | HIST-1 — histórico de respostas somente de inserção | Claude |
| 019 | DISC-1 — discursivas | Claude |
| 020 | SIM-1 — prova completa da edição | Claude |
| 021 | SIM-1 — pausa da prova completa | Claude |
| 022 | SIM-1 — treino por área de qualquer tamanho e cronometrado | Claude |
| 023 | ROLE-1 — convite de papel com confirmação do admin | Claude |
| 024 | SIM-1 — treino de erros e refazer as erradas (`focus`, `retry_of`) | Claude |
| 025 | ACT-1 — registro de atividades (auditoria) | Claude |
| 026 | DISC-2 — discursivas conferidas por agente (`review_origin` ASSISTED) | Claude |
| 027 | ENG-1/FLASH-1 — meta diária, conquistas, ranking e flashcards | Claude |
| 028 | MAS-2 — preferência do mascote e autoexplicação do próprio estudante | Codex |
| 029 | SIM26-1 — tentativa no formato de 2026, sem editar migrations aplicadas | Codex |
| 030 | NUC-1 — núcleo por área: autoavaliação de conceitos e confiança | Claude |
| 031 | GEN-1 — questões geradas por IA (review_origin GENERATED, metadados) | Claude |
| 032 | GEN-4 — formatos e estímulos das questões geradas (`ITENS3`/`ITENS4`, ordem, cálculo…) | Claude |
| 033 | NEWS-1 — novidades vistas por identidade (usada) | Claude |
| 034 | origem do treino (`practice_source`), integrada na main pelo PR #66 | Claude |
| 035 | MULTI-1 — base multiexame: `exam_family`, família/curso na fonte, formato da edição (`exam_blueprint`), crédito por família e teto de 200 questões (PR 2a, ADR-017) | Claude |
| 036 | MULTI-2 — trilhas: `exam_course`, `exam_track`, `question_area`, curso da questão, trilha do treino e `track_contains()` (ADR-018) | Claude |
| 037 | MULTI-2 — formato do POSCOMP conferido no POS-INV1: 5 alternativas até 2025, 4 a partir de 2026, bloco "Tecnologia de Computação" | Claude |
| 038 | POS-IMP1 — `acquisition_method = 'MIRROR'` com `official_url` na página do POSCOMP na SBC, para documentos que a SBC não publicou (gabarito 2023, prova e gabarito 2025 e 2026) | Claude |
| 039 | POS-HIST1 — formato do POSCOMP 2015–2019 (70 objetivas, A–E, bloco 3 "Tecnologia da Computação"), conferido no inventário e nos cadernos de 2015 a 2018 | Claude |
| 040 | POS-HIST2 — formato do POSCOMP 2010–2014 (70 objetivas, A–E, bloco 2 "Fundamentos de Computação"), conferido nos cadernos de 2010 a 2014 | Claude |
| 041 | POS-HIST3 — formato do POSCOMP 2009 (70 objetivas, A–E, blocos 1–20, 21–50 e 51–70, bloco 2 "Fundamentos da Computação"), conferido no caderno de 2009; 2004–2008 têm outra divisão de blocos | Claude |
| 042 | INT-1 — `official_only_practice` (escolha estrita só de oficiais no treino parcial), renumerada da 039 da pilha do Codex, que colidia com a POS-HIST1; aplicada só em bancos locais | Codex |
| 043 | reserva do LEIT-1a cancelada: a `main` ganhou a 044 e a 045 antes do primeiro commit; não reutilizar | Claude |
| 044 | Retomada de treino por erros ou questões em branco | Codex |
| 045 | Treino com seleção do Banco, sem guardar a busca | Codex |
| 046 | LEIT-1a — leitura estruturada da questão oficial e figuras da leitura (ADR-021), no lugar da 043 | Claude |
| 047 | próxima livre — conferir branches e reservar antes do primeiro commit | |

## Decisões de Gabriel

Decisões que mudam regra de produto ou o processo. Nenhum agente as altera; proponha uma nova.

### Pendentes

| ID | Decisão | Recomendação | Bloqueia |
| --- | --- | --- | --- |
| D2 | Provedor de e-mail para recuperar a conta, ou seguir sem recuperação (limitação já informada no cadastro). Recomendação: [Resend](reviews/direcao/mercado-e-proximas-frentes.md#e-mail-d2) | — | recuperação de conta; LGL-1 |
| D30 | Onde ficam vídeos, PDFs e capturas pesadas | Release no próprio repositório (ex.: tag `revisoes-design`), fora do clone, ou o Drive. Depois, decidir se as branches de mídia podem ser apagadas: `git clone` baixa todas as branches | BIN-1 |
| D31 | Leitura no celular (muda a forma de exibição da ADR-010, não a regra de fonte) | Abaixo de 768 px, com texto de leitura conferido, o texto estruturado vira o corpo de leitura e o original fica a um toque. Sem texto conferido, a questão fica como hoje. O desktop não muda | LEIT-1c |
| D32 | Prazo do fechamento do design | Uma data-limite. O TEST-1 saiu em 18/12 e os PRs #117, #118 e #121 foram fechados em 19/12 | FECH-1 |

### Tomadas

| ID | Decisão | Impacto |
| --- | --- | --- |
| D1 | Onde hospedar R1. 26/10: Gabriel escolheu Railway e em seguida apontou o incidente de segredos do Railway (21/10/2026); escolha final pendente após o guia de segurança de DEP-1. O código de deploy fica independente de provedor | Bloqueia publicação de DEP-1 |
| D3 | ~~Adotar as skills de design-taste~~ — aprovado em 26/10; copiadas para `.claude/skills/` | DS-1/DS-2 |
| D4 | ~~Agentes podem fazer merge após revisão cruzada, ou o merge é sempre seu~~ — resolvida por D34 (19/12) | — |
| D5 | Quem será a segunda conta de curadoria para conferência independente. A publicação exige outra pessoa; uma única pessoa não consegue publicar sozinha | Bloqueia CNT-1 e todo conteúdo oficial |
| D6 | ~~Escopo de Licenciatura~~ — resolvida por D9 | — |
| D7 | **Decidida por Gabriel em 28/10:** não haverá conferência humana nem segunda pessoa de curadoria. Conteúdo oficial transcrito passa a ser conferido por agentes (quem extrai não confere), sempre exibido com a imagem original da questão e rótulo de transcrição automatizada. Ver [ADR-010](ADR-010-agent-review-and-question-images.md) | Substitui D5 para conteúdo transcrito de PDF; destrava CNT-1 |
| D8 | **Decidida por Gabriel em 28/10:** o Codex está com limite baixo; Claude assume CT-1, PUB-A1 e CAT-1 (além de CNT-C1/CT-1b). O Codex fica com a conferência (CNT-T1/CNT-V1), que pela ADR-010 não pode ser de quem extraiu | Divisão das trilhas |
| D9 | **Decidida por Gabriel em 28/10:** primeira leva de questões oficiais = Bacharelado 2014/2017/2021 e os blocos de Computação (e Formação Geral) dos cadernos compartilhados de 2005–2011. Licenciatura exclusiva, 2024 e PND ficam para depois | Escopo de CNT-V1 e da publicação |
| D10 | **Decidida por Gabriel em 28/10:** gabaritos sem a palavra "definitivo" entram com aviso na questão, depois de buscar se há versão definitiva. Resultado da busca (OFFICIAL-SOURCES): 2011 é definitivo pelo nome do arquivo oficial (`Enade2011_Gab_Def`); 2005 e 2008 não indicam e entram com o aviso "gabarito publicado pelo Inep, sem indicação de definitivo" | Libera 2005–2011 |
| D11 | **Decidida por Gabriel em 28/10:** questões oficiais podem ser publicadas sem explicação; a explicação é acrescentada depois, identificada como gerada por IA e conferida por agente | Não bloqueia publicação |
| D12 | **Pedido de Gabriel em 29/10:** Codex conclui CAT-1, transferindo somente o catálogo da divisão D8. Treino parcial deve ser maior; proposta operacional de 10/20/30 questões, padrão 20, sem duplicar itens nem relaxar revisão para preencher. Imagens/publicação continuam na trilha Claude | CAT-1 e SIM-1/2 |
| D13 | **Decidida por Gabriel em 30/10:** presença das aulas de preparação usa a lista da turma (nome + prontuário, importada da planilha atual), com ou sem conta; quando o aluno cria conta com o mesmo prontuário, presença e desempenho se ligam a ele | Modelo de AULA-1 |
| D14 | **Decidida por Gabriel em 30/10:** o administrador autoriza o e-mail do professor; ao criar a conta (ou se já tiver), a pessoa recebe o papel. O primeiro admin é criado por comando no servidor. Atribuições auditadas e revogáveis | Modelo de ROLE-1/ADM-1 |
| D15 | **Decidida por Gabriel em 30/10:** só fidelidade bloqueia publicação (recorte incompleto, número, gabarito ou alternativas errados, ilegível). Ressalva de conteúdo do próprio Inep vira nota visível ao estudante. Instâncias separadas de agentes conferem em paralelo, nunca quem extraiu nem quem explicou | Libera CNT-ALL; altera o publicador (PUB-A2) |
| D16 | **Decidida por Gabriel em 30/10:** hospedagem no Render | Resolve D1 |
| D17 | **Decidida por Gabriel em 03/11:** descartar VPS compartilhada + Caddy; operar no servidor institucional do câmpus IFSP durante novembro (`deploy/campus/` com Docker e Nginx do câmpus), com scripts documentados de atualização, backup, desligamento limpo ao fim do mês 11 e restauração integral para próximas equipes | Atualiza D16 e define DEP-4 |
| D18 | **Confirmada por Gabriel após o PR #67:** POSCOMP aprovado para execução; preparar agora o panorama das outras frentes (ENEM/vestibulares, concursos TI, outros ENADE, Medicina e oferta para professores/cursinhos) | POS-INV1/POS-IMP1 seguem sem nova autorização comercial; demais frentes entram em preparação, não lançamento simultâneo |
| D19 | **Pedido de análise de Gabriel após o PR #69:** estudar referência nacional em Computação, roadmaps profissionais, certificados e conteúdo autoral/licenciado; registrar para Claude e Gemini | PROD-CC1 e preparação CC-UNIT1/ROAD1/CERT1/LIC1/REV1; não é autorização implícita de parceria, selo oficial ou lançamento simultâneo; D18 preservada |
| D20 | **Decidida por Gabriel em 02/12 (`/grill-me`):** visão ambiciosa de **motor aberto multiexame nacional** de provas públicas brasileiras (ENADE, POSCOMP, PND, futuros exames) com fidelidade máxima ao PDF oficial + gabarito; Fase 1 prova a arquitetura com POSCOMP e Fase 2 abre ENADE 2027 / PND | Define [ADR-017](ADR-017-multi-exam-architecture.md) e a próxima migration `035` |
| D21 | **Decidida por Gabriel em 02/12:** desativar `Aulas`/Turmas na UI pública por enquanto (preservando tabelas e API sem migration destrutiva) para remover o resíduo IFSP e focar 100% em estudo aberto | `CLEAN-IFSP` antes da Fase 1 |
| D22 | **Decidida por Gabriel em 02/12:** seletor de exame/trilha no topo + rotas limpas por exame/curso/modalidade para SEO (`/poscomp`, `/enade/computacao`), preservando **Bacharelado, Licenciatura, CST/Tecnólogo e PND** sempre explícitos e compatibilidade das rotas antigas | Arquitetura de rotas e banco na Fase 1 (PR 2) |
| D23 | **Decidida por Gabriel em 02/12:** no POSCOMP, entregar primeiro o **piloto completo 2022–2026** (~5 edições / ~350 questões) com recorte, transcrição, gabarito definitivo, explicações comentadas conferidas e provas completas (70 questões, 4 h); só depois decidir o modo de subida de **2002–2019** | Sequência executável de `POS-INV1` → `POS-IMP1` |
| D24 | **Decidida por Gabriel em 02/12:** direção visual **"Caderno Editorial"** (*Stripe Press + Readwise + Linear* sobre papel/tinta atuais, com lombada/carimbo sutil por família de exame e Dudu contido), **qualidade absoluta e design impecável exigidos em todas as entregas** (Claude, Codex e demais agentes); **sem anúncios/AdSense**, questões oficiais sempre gratuitas, `cadernocc.com.br` mantido na Fase 1 | Elevação visual do app (PR 4) e diretriz permanente no diário e HANDOFF |
| D25 | **Decidida por Gabriel em 05/12:** ENEM objetivo 2009–2025 e PND de todas as licenciaturas em paralelo; depois ENEM 1998–2008 e Encceja; Medicina só com especialista real; bancas privadas (CNU, OAB) só com parecer jurídico | [ADR-020](ADR-020-enem-and-pnd-licenciaturas.md); `PAN-ENEM1`, `ENEM-*`, `PND-LIC1` |
| D26 | **Decidida por Gabriel em 05/12:** o ENEM estreia com questão, recorte, gabarito oficial e fonte, sem explicação por IA; explicações liberadas por área de conhecimento quando todas as da área passarem pela conferência (ADR-010, D15) | Aplica D11 ao ENEM com a área como unidade de liberação |
| D27 | **Decidida por Gabriel em 05/12:** o domínio continua `cadernocc.com.br` por enquanto, com a marca Caderno | Nenhuma mudança de domínio na expansão |
| D28 | **Decidida por Gabriel em 05/12:** menores de idade: tudo funciona sem conta; conta opcional com o mínimo de dados (LGPD, art. 14) | Nenhuma função nova do ENEM pode exigir conta para o que hoje é aberto |
| D29 | **Merge do #127 autorizado por Gabriel em 18/12:** a pilha #120, #122–#126 entrou pelo INT-1 em branch nova da `main`, sem binários (opção A do [plano de fechamento](DESIGN-CLOSE-PLAN.md#2-decisões-de-gabriel)); os PRs foram fechados com link | INT-1 entregue |
| D33 | **Escolhida por Claude a pedido de Gabriel em 19/12 (#129):** a meta diária é opcional. Sem escolha, não há anel, sequência nem medalhas de meta ou sequência; as já gravadas ficam. Ao escolher, a sequência e as medalhas vêm do histórico de 400 dias | [FLASHCARDS §4–5](FLASHCARDS.md#4-meta-diária-e-sequência); próxima melhoria em ENG-2 |
| D34 | **Decidida por Gabriel em 19/12:** fluxo rápido. PRs pequenos saídos da `main`, revisão por risco no próprio PR e merge com CI verde e aprovação, sem pedir a Gabriel. Deploy, publicação de conteúdo oficial, regras de produto e migrations que apagam dados continuam com ele. O quadro fica só com o que está ativo | [COLLABORATION §6](COLLABORATION.md#6-revisão-e-integração-fluxo-rápido-d34); resolve D4 |
| D35 | **Decidida por Gabriel em 19/12:** os commits dos agentes saem em nome de Gabriel Rodrigues, com o e-mail noreply do GitHub. O Claude mantém a coautoria e o link da sessão na mensagem | [AGENTS.md](../AGENTS.md#validação-e-conclusão) |
| D36 | **Decidida por Gabriel em 21/12:** cada agente pode tocar até 3 ou 4 frentes em paralelo, cada uma no seu PR pequeno saído da `main` | [COLLABORATION §6](COLLABORATION.md#6-revisão-e-integração-fluxo-rápido-d34) |
