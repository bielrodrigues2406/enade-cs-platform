# Claude Opus · Direção de produto e design do Caderno

**Pedido de Gabriel Rodrigues, dono do produto. Passagem de 21/12/2026. Repositório [bielrodrigues2406/enade-cs-platform](https://github.com/bielrodrigues2406/enade-cs-platform).**

Leia este arquivo inteiro. Nesta rodada, assuma a direção de design e experiência, inclusive a implementação visual. Quero conhecer o seu próprio julgamento de produto. A distribuição antiga de autoria visual em `docs/COLLABORATION.md` descreve a fase anterior. Preserve a revisão independente, a integridade editorial e os limites de publicação. Se você desenhar ou implementar uma mudança, outro agente deve revisar o que exige revisão. Não aprove o seu próprio trabalho.

**Ordem de trabalho**

- §§1–3 · Visita independente, referências, PRs e branches.
- §§4–6 · Escolha por curso, auditoria tela a tela e pendências concretas.
- §§7–8 · Alternativas de design, estratégia de produto e expansão.
- §§9–10 · Implementação, revisão e formato de entrega.

## 1. O que quero sentir

É noite, estou no celular e tenho doze minutos. Quero reconhecer minha prova sem decifrar a capa, resolver uma questão sem pista, entender o erro e amanhã voltar onde parei. Quero que estudar aqui seja tão agradável que eu abra o Caderno mesmo fora da semana da prova e envie uma questão a um colega espontaneamente.

Minha ambição é fazer a melhor plataforma aberta de estudos do Brasil. Trate isso como um padrão para a experiência. Nunca escreva esse superlativo na interface. Como você mostraria a qualidade nos primeiros três segundos, sem um slogan? E no vigésimo dia, quando já conheço todos os efeitos?

O Codex fez escolhas boas e deixou lacunas. Você pode discordar tanto dele quanto do Antigravity, das decisões históricas do Claude e das minhas hipóteses. Não me devolva a minha pergunta em forma de elogio. Se uma tela estiver no limite de refinamento, preserve-a e explique o que pioraria com outra mudança. Não espere que eu descubra uma resposta vazada, um rótulo ambíguo ou uma tela esquecida.

**Objetivo imediato** — terminar Computação, os cinco cursos de TI e POSCOMP com qualidade de lançamento. Em paralelo, decidir qual vantagem fará o aluno voltar e qual expansão tem evidência para vir depois. Quero produto funcionando e uma tese sua para o futuro. Não transforme a auditoria num novo projeto infinito.

## 2. Comece com uma opinião independente

1. Leia as regras de trabalho e confirme o ambiente. Faça `git fetch origin main`, confira o SHA, o estado local, as branches e os PRs abertos, inclusive comentários, CI, base, conflitos e dependências. Use `gh pr list`, `gh pr view`, `gh pr diff` ou equivalentes. Busque refs específicas se o clone só trouxer a main. Preserve o trabalho de terceiros.
2. Antes dos pareceres estéticos, faça uma visita ao app como visitante sem histórico a 390 × 844. Anote sua interpretação nos primeiros três segundos. Depois entre como aluno recorrente. Qual parece ser a próxima ação? O que você achou que aconteceria e o que ocorreu? Registre suas três principais objeções sem consultar a opinião anterior.
3. Reproduza com PostgreSQL, API real, build de produção e dados públicos permitidos. Compare separadamente a main, as branches que alteram o fluxo e, se houver acesso, a versão pública. Identifique o SHA de cada captura. Não confunda um vídeo montado com o estado de uma única branch.
4. Agora veja os vídeos e leia os pareceres. Para cada diferença relevante, explique o efeito no estudante. Separe o que é excelente, o que é apenas bonito e o que distrai. Reavalie sua primeira impressão com evidências.
5. Comece a corrigir o problema de maior impacto reproduzido dentro do escopo. Não pare no inventário nem peça autorização para cada detalhe. Para uma nova regra de produto, apresente uma recomendação, o custo de errar e as alternativas. Continue o trabalho independente.

### Onde recuperar o contexto

Na **main atualizada**, leia `AGENTS.md`, `docs/HANDOFF.md`, `docs/COLLABORATION.md` §§5–7, `docs/WORKBOARD.md`, `.claude/skills/README.md` e os arquivos das skills indicadas. Consulte `docs/DESIGN-CADERNO.md` §5.4, `DESIGN-QUALITY.md`, `DESIGN-CLOSE-PLAN.md` §7, `UX-DESIGN-SPEC.md`, `ENGINEERING-AND-DELIVERY.md` §1.3, `API.md` e ADRs 010, 015, 017, 018, 019, 020 e 021 em `docs/`. Use o arquivo histórico do WORKBOARD só para reconstruir decisões. O código e as decisões mais recentes resolvem divergências com planos antigos.

**Essas evidências estão em outras branches.** Abra os links ou use `git show <ref>:<caminho>` para textos. Para vídeo, faça checkout separado ou salve o blob. Não precisa integrar a branch de mídia. Se um vídeo não tocar, extraia quadros com tempos e diga o que conseguiu avaliar.

- [#107, cinco vídeos de referência](https://github.com/bielrodrigues2406/enade-cs-platform/tree/122bde90416f8c21f408d285ac6350f6d4927cdf/design/caderno-estudo/videos) · Retratos, ENADE, ENEM, Questões, Concursos. São o patamar de intenção visual e movimento. Não importe questões, comentários experimentais, notas ou promessas para produção.
- [Três propostas de navegação](https://github.com/bielrodrigues2406/enade-cs-platform/tree/798df44893a4b52d4eab01add768b7142359a6f7/docs/reviews/menus). Gabriel escolheu o **caminho 2, Fichário**, com a clareza do Índice quando ajudar. Examine se o resultado ganhou informação demais, se parece um painel genérico de IA e onde o Fichário é só ornamentação.
- [Mídia das rodadas no app](https://github.com/bielrodrigues2406/enade-cs-platform/tree/798df44893a4b52d4eab01add768b7142359a6f7/docs/reviews). Abra `voo-e-resposta`, `lapidacao`, `estudo-20`, `leitura-20`, `questao-sem-pista/README.md`, `questao-sem-pista/TELAS.md` e `telas.tsv`. O piloto de leitura teve demonstração com campos simulados. Confira a existência de dados revisados antes de dar o recurso por entregue.
- [Antigravity, revisão independente e anexo](https://github.com/bielrodrigues2406/enade-cs-platform/tree/e80bcbbe5837dd4895951812edc81bc93f8a6cff/docs/reviews/essencial/comparativo/parecer). Leia os dois textos `Antigravity-*.md`, inclusive o levantamento de 37 páginas, 99 quadros, 17 vídeos e 42 estados. Compare com `docs/reviews/essencial/comparativo/parecer/Decisoes.md` da main. É uma fotografia de 16/12. Não reabra automaticamente problemas já corrigidos.
- [Critério de julgamento para agentes](https://github.com/bielrodrigues2406/enade-cs-platform/blob/69d2ae8a174ad8bcd083f6918df78194da6dde69/AGENTS.md#julgamento-de-produto-em-toda-entrega). Aplique inclusive a telas legadas, custos de manutenção e textos de erro.

## 3. Estado do GitHub que encontrei

Fotografia em `main@95daa07`. Reconfira antes de agir. Os sete PRs abaixo estavam abertos, sem conflito indicado, com `validate` e `image` verdes no GitHub. Isso sozinho não comprova revisão nem implantação. Não marque tarefas como pendentes apenas porque o quadro demorou a ser atualizado.

| PR e HEAD observado | O que validar e encaminhar |
|---|---|
| [#146](https://github.com/bielrodrigues2406/enade-cs-platform/pull/146) · `7137d25` | Codex. Revisar com teclado, leitor de tela e ampliação. Com Leitura aberta ou atalhos desligados, 3 não pode avaliar um flashcard. Conferir nomes visíveis do menu, da capa, da conta e da folha. |
| [#147](https://github.com/bielrodrigues2406/enade-cs-platform/pull/147) · `de79b13` | Codex. Fechar T1 se passar. Atrasar o mapa em relação ao índice, falhar um pedido, trocar a versão da questão e navegar antes do Angular. Retomar sem salto, endereço obsoleto ou roubo de foco. |
| [#151](https://github.com/bielrodrigues2406/enade-cs-platform/pull/151) · `06152d6` | POS-PUB2. Validar o recibo `renderCopy` de provas com resposta marcada. Uma marca no PDF nunca pode virar pista no recorte de estudo. É uma correção do caminho de publicação, não a publicação de 2011 e 2013. |
| [#152](https://github.com/bielrodrigues2406/enade-cs-platform/pull/152) · `394c994` | Conferência das cinco explicações refeitas no #150. SI 12 e 29, ADS 15 e 34, GTI 29. Checar se o recibo corresponde ao texto reconferido. |
| [#153](https://github.com/bielrodrigues2406/enade-cs-platform/pull/153) · `fb4ab22` | Endereços distintos por área. SI e CC são bacharelados, ADS, Redes e GTI são tecnológicos. Evitar colisão de URL e perda de edições existentes. |
| [#154](https://github.com/bielrodrigues2406/enade-cs-platform/pull/154) · `2fbc306` | Cadeia TLS do Inep. Conferir origem, integridade e falha segura. Um 503 na rede pode ter outra causa. |
| [#155](https://github.com/bielrodrigues2406/enade-cs-platform/pull/155) · `1059971` | Solicita #152 → #153 → #154 antes dele. Conferir autorização específica, fontes, capas, mapas e 136 objetivas previstas nos cinco cadernos. Manter os pesos históricos do núcleo de CC livres dos cursos irmãos. |

**Branches sem PR ou em espera no momento da passagem.** Antes de reaproveitar, compare com a main atual e procure PR posterior. Preserve o trabalho, faça integração seletiva e valide o resultado conjunto. Não empilhe todas nem misture publicação editorial com alteração de UX.

| Branch do Codex | Estado e risco principal |
|---|---|
| `codex/previa-da-questao@737fe4b` | Prioridade pedagógica. Remove o gabarito antecipado e reduz créditos. Validar SSR, JSON, rádio, falha, reenvio, revisão e links da edição. |
| `codex/enade-por-curso@e52501e` | Implementação inicial da escolha por curso, detalhada abaixo. Precisa de revisão independente e integração com o acervo. |
| `codex/leitura-conferida@ef280ee` | Conferir o diff com #145, o piloto e a decisão D31. Não ativar OCR bruto automaticamente. |
| `codex/banco-por-assunto@ae84343` | Banco entre provas, disciplina, treino da seleção e busca vazia. Reconciliar com o filtro por curso sem amputar a busca geral. |
| `codex/gabarito-selecao@6486dd8` | Separar “Sua resposta” em alternativas curtas. Selecionar texto, inclusive clique triplo, não pode marcar a opção. |
| `codex/erros-retomar@59efdb2` | Consultar a correção durante a espera para refazer, sem fabricar nova tentativa. |
| `codex/biblioteca-voltar@922d320` | Voltar ao item lido com foco e posição preservados. |
| `codex/saidas-do-estudo@177db84` | Salvas e Discursivas vazias com saída contextual. |
| `codex/escolhas-do-estudo@95e4049` | Treino, meta, entrada e cadastro. Conferir formulários e pré-seleções. |
| `codex/criterio-de-produto@69d2ae8` | Critério crítico de revisão, template e correções de quadro/plano. Ainda verificar integração. |

O #127 e a consolidação #137, incluindo PERF-1, já estão na base dessa fotografia. #140 e #144 registram medições. #142 e #143 tratam o gabarito anual. #145 integrou a infraestrutura de leitura, ADR-021 e migration 046. Não significa que os 32 itens estejam liberados. #148 e #149 registram pesquisa e foco. Não reaplique as pilhas históricas.

## 4. A decisão mais recente de Gabriel está no curso

**Aprovação explícita.** Separar os percursos do ENADE de Computação. Um aluno de Bacharelado não deveria percorrer Licenciatura para encontrar a prova dele. “Bacharelado” sozinho não identifica o curso. Um nome precisa funcionar mesmo sem capa. O catálogo comum permite descobrir assuntos entre provas por escolha.

[Implementação Angular e API](https://github.com/bielrodrigues2406/enade-cs-platform/tree/e52501e81b40815f194ac6fd698e80e3019f0610) · [Filme 390 × 844](cursos-390x844.mp4) · [Filme 1440 × 960](cursos-1440x960.mp4) · [Capturas nas quatro larguras](CAPTURAS.md)

Os dois vídeos e as capturas usam um build Angular de produção local e API local. A composição visual junta o trabalho de cursos com o código do #155, antes do último ajuste de reenvio no servidor. Ciência da Computação usa acervo real. **Para os cinco cadernos adicionais, capas e metadados do repositório e registros locais TEST ONLY para abrir as rotas.** O download dos dez PDFs retornou HTTP 503 neste ambiente. Não considere conteúdo, medidas de cobertura ou publicação desses cinco validados por essas imagens. Confira os PDFs oficiais em ambiente com acesso, compare hashes e refaça o fluxo com o acervo completo. Não remova checagens de TLS ou de integridade.

### Como quero que funcione

- ENADE é a família. Computação é uma entrada de descoberta. Os sete percursos atuais são Ciência da Computação — Bacharelado, Ciência da Computação — Licenciatura, Sistemas de Informação, Análise e Desenvolvimento de Sistemas (ADS), Engenharia de Computação, Gestão da Tecnologia da Informação (GTI) e Redes de Computadores. Preserve a nomenclatura da fonte. Não invente provas separadas de Segurança, Governança ou Engenharia de Software por serem também disciplinas.
- Uma linha por curso. Se há uma prova, teste abrir diretamente o mapa. Se há várias, mostre os anos e as capas em leque curto. Se o curso único também precisa de uma página para buscar ou praticar, resolva o atalho sem criar um labirinto. Separe 2005, 2008 e 2011 como cadernos comuns. Não atribua indiscriminadamente todas as questões de um caderno compartilhado a todos os cursos.
- No acervo local anterior aos cinco cadernos, observei 103 objetivas nas três edições exclusivas de Bacharelado e 40 nas três de Licenciatura. São referências locais, jamais números fixos na UI. No conjunto do #155 a expectativa é de 14 cadernos. Confirme o que está realmente disponível.
- A rota geral continua `/enade/computacao`. Experimente `?curso=bacharelado`, `?curso=licenciatura` e `?curso=todos`. Mantenha URLs antigas, links profundos e canonical. A seleção deve valer para busca, Banco, áreas, treino, erros, provas completas, progresso e retomada. “Ampliar” deve alterar aquela busca e permitir uma volta simples. O enunciado, a solução e os dados salvos continuam pertencendo à versão certa.
- Quem digita “ADS”, “SI”, “Licenciatura”, “Redes 2021” ou o nome de uma disciplina deveria chegar à intenção sem saber a classificação interna. Confronte esse ideal com o código. Mais tarde, Enfermagem deve poder ser descoberta pelo nome sem forçar ENADE → Saúde → Enfermagem. POSCOMP é seleção própria de pós-graduação. Teste o que generaliza e o que é exclusivo do ENADE.
- No celular, quero reconhecimento rápido. No computador, olhe criticamente para o espaço vazio à esquerda, a distância entre os títulos e as capas, o tamanho real do texto e o foco após a troca. Compare a lista atual com uma alternativa sua em que o curso escolhido se abre no lugar. Não traga sete carrosséis.

### Riscos para testar antes de propor o merge

O trabalho inicial criou os commits `9a58d0f` e `e52501e`. Comece por `apps/api/src/study-program.ts`, `tracks-api.ts`, `track-catalog.ts`, `catalog-selection.ts`, `public-search.ts`, `practice-eligibility.ts`, `exam.ts`, `progress.ts`, `review.ts`, `edition-exam.ts` e `discursive.ts`. No Angular, siga `program-shelf.component.*`, `landing.component.*`, `track.service.ts`, `resume.service.ts`, `catalog.service.ts`, `catalog-scope.component.*`, `home.component.ts`, `main.ts` e os componentes de prova. Leia `tests/production/programs.spec.ts`.

1. A classificação atual usa o segmento da edição sem o ano. Verifique estabilidade entre anos, renomeação, modalidade ausente e colisões com #153. Avalie uma identidade de curso explícita por metadado. Não duplique o banco nem force uma migration sem necessidade. Verifique o custo de carregar o catálogo ao pedir trilhas.
2. Abra um link direto, use Voltar, Avançar, recarregue, alterne entre visitante e conta, entre em outra conta e depois retorne. Troque de família e curso. Uma preferência inválida não pode vazar progresso nem ampliar silenciosamente o recorte. Um visitante pode continuar sem conta. Diferencie retomada neste navegador de sincronização entre aparelhos.
3. Verifique a saída de um curso com uma edição, o clique em “Escolher curso” no menu, o acesso pelo leque da home, a abertura por busca ampliada e a volta a um marcador antigo. O título do mapa, a prévia sem JS, o cabeçalho, o filtro, a barra lateral e a questão precisam contar a mesma história. Não basta mudar a página de escolha.
4. Faça uma busca que só tenha resultado em outro curso. O vazio deve dizer “neste curso”. Amplie sem apagar o termo ou o filtro Com resolução. Confira a quantidade, sugestões, paginação e a primeira questão. Comece um treino pelo Banco com a lista ampliada. Verifique se a seleção exibida é exatamente a praticada.
5. Na revisão técnica, verifique o contrato do POST de treino do catálogo, a repetição do mesmo requestId entre cursos, os treinos recentes, a tentativa ativa global e o histórico anterior à seleção. Uma prova em andamento de outro curso exige contexto e saída segura. Não a perca, não a atribua ao curso atual. Confirme se o simulado autoral de 2026 deve ser oferecido para cada habilitação.
6. Responda em um curso, consulte outro, volte no dia seguinte. Teste “Rever resposta” versus “Continuar” em todos os pontos. Trocar a busca não deve mover o marcador, regravar resposta ou apagar a última lição. Teste curso sem figura, sem capa, sem edição publicável, sem treino elegível, sem questões classificadas e com apenas uma prova.
7. Reavalie filtros para autorais, geradas e Formação Geral. O recorte inicial restringe fontes oficiais. Uma matéria compartilhada não prova que duas versões ou formatos sejam equivalentes. Comunique exatamente o que foi contado. Nunca anuncie um formato histórico como regra da próxima edição.

## 5. Inventário de telas e critérios de saída

Esta é uma lista de **telas a verificar**, com pendências conhecidas e hipóteses. Ela não diz que todas têm defeito. Confronte com `apps/web/src/study-navigation.ts`, `app.component.html`, rotas, componentes adiados e telas por papel. Adicione qualquer tela encontrada fora desta lista. Para cada uma, registre a situação, um risco ou evidência de que funciona e a decisão de manter, corrigir, experimentar ou adiar. Use um quadro curto no repositório. Não despeje a planilha no chat.

### Entrar e escolher

| Superfície | O que provar |
|---|---|
| Primeira visita em `/` | Em três segundos, o que posso estudar e qual é o próximo gesto? Preservar o voo real das capas ao rolar, inclusive com interrupção e rolagem inversa. Sem listar as provas três vezes, links enganadores, animação bloqueante ou quadro vazio. |
| Retorno de visitante e início com conta | Primeira visita, sem histórico, lição, questão aberta, já corrigida, treino pausado, erro vencido ou sem revisão. Uma ação principal. Nada coberto por “NOVO”, calendário, meta, boas-vindas ou Dudu. Validar #147 e reabertura do navegador. |
| Cabeçalho, rodapé, menu lateral e gaveta | Onde estou, como mudar de prova e como voltar? Um único item atual. Esc, retorno de foco, teclado e zoom. Leitura sem distrações com saída clara. Revise o Fichário também a 1440 px. |
| Estante, seletor, folhear edições e página do curso | Nome legível sem a miniatura. Separar ano, curso, habilitação, instituição e família. Apenas acervo disponível. Comportamento com uma, sete e dezenas de opções. Rever filtros, paisagens, busca por sigla e última prova de cada percurso. |
| Página de edição e mapa | Número oficial preservado. Distinga anulada, indisponível, em branco, respondida e marcada. Compare Números e Assuntos com uma única vista que realça onde cada tema caiu. Mantenha duas vistas se forem mais fáceis. Permitir iniciar, continuar e consultar documento. |

### Resolver e entender

| Superfície | O que provar |
|---|---|
| “Isso já caiu?”, resultados e disciplinas | Buscar um tema sem estar na prova certa. Testar acentos, siglas, ano, assunto e termo ambíguo. Distinguir “toda a Computação no ENADE” de “Computação em todos os exames”. Mostrar cobertura e mudar escopo sem refazer o trabalho. Verificar se “questões por ano” tem ordem compreensível. |
| `/questoes`, filtros, prévia, paginação e treino da busca | “Ver enunciado” deve ter efeito previsível. Separar consultar de resolver. Preservar posição, foco, página e filtros. Evitar repetir zero e duas ações de limpar. Testar versão retirada entre seleção e início. |
| Salvas e lista por edição | Salvar e remover por ID estável. Entender em que aparelho ficam, o que acontece ao entrar e como reabrir. Conferir estado vazio, questão retirada e troca de conta. Verificar o contrato existente antes de sugerir sincronização. |
| Questão pública, do Banco, de revisão e do simulado | A consulta antecipada entrou no #90. Gabriel pediu sua retirada do estudo em 21/12. Confira se a mudança já chegou à main. Sem letra certa, PDF do gabarito, marca ou comentário na prévia HTML, JSON da questão individual, acessibilidade, alternativas ou carregamento. Selecionar não confirma. Só o envio bem-sucedido libera correção no estudo livre. No simulado respeite a regra de término. Consultas explícitas continuam na edição e no gabarito anual. |
| Enunciado, original, transcrição e ampliação | O crédito precisa ser fácil de encontrar sem recitar a prova inteira. Manter origem, página, autoria e avisos exigidos no ponto apropriado. Zoom no ponto tocado, pinça, pan, teclado, Esc, retorno de foco e orientação horizontal. PDF oficial prevalece. Testar texto longo, código, gráfico, tabela e fórmula. |
| Alternativas, risco, confirmação e navegação | Não desenhar cinco letras fixas. POSCOMP 2026 tem quatro, edições anteriores podem ter cinco. A letra vem da posição e entra no nome acessível. Verificar toque, gesto de riscar, foco, Enter, limpar, marcar para revisar e envio repetido. Barra sem cobrir a última opção. |
| Correção e comentário | Em dois segundos consigo dizer se acertei, o que marquei, qual é a resposta e onde está a evidência? Um veredito, original acessível, explicação pertinente e sem redundância. Refazer começa limpo. Uma tabela ou um zoom automático só se justificam com dados confiáveis. Tratar gabarito sem comentário, divergência e erro de rede. |
| Resultado, fim da seleção e mudança desde a primeira tentativa | Comparar primeira e última realmente registradas em answer_event. Separar uma tentativa de várias, distinguir alternativas repetidas, permitir refazer a questão N e voltar à prova. Reabrir resultado não grava tentativa. Sem ranking, pontuação decorativa ou carimbo que pareça aprovação. |
| `/caderno`, agenda e erros | Consultar a explicação hoje, refazer quando disponível. Diferenciar erro recente, vencido, aprendido e sem histórico. Propor uma ponte útil para outra questão de mesmo conceito, caso haja conteúdo adequado. |

### Aprender, praticar e conferir

| Superfície | O que provar |
|---|---|
| `/biblioteca`, mapa, área, núcleo, lição e ficha | Encontrar o conceito, ler um exemplo, praticar e voltar ao parágrafo/ficha. Não atribuir incidência de CC ao POSCOMP ou a ADS. Verificar lições internas, referências, nível de confiança, origem, retorno e estados sem material. |
| `/flashcards` | Revelar com intenção, manter foco, avaliar uma vez, desativar atalhos, não capturar teclas de diálogos ou formulários. Estado de fila concluída, cartão longo e próximo estudo. Não alegar revisão humana inexistente. |
| `/treino` | Quantidade possível, área, origem, cronômetro, todas da área, treino de erros, seleção do Banco e tentativa existente. O aluno precisa prever o que vai começar. Evitar configurações sem efeito. |
| `/provas`, preparação e confirmação | Edição oficial, prova parcial e simulado autoral precisam ser distinguíveis. Capa, ano, modalidade, questões faltantes e duração com fonte. Filtros de curso corretos. Não prometer simulado inviável. |
| Prova em curso, folha, tempo, pausa e entrega | Testar anterior/próxima, navegação direta, marcações, auto-salvamento, falha, fechar, retomar, expiração, abandono, últimos segundos e entrega irreversível. Sem revelar resposta. Resultado e revisão de erradas ou em branco precisam ser alcançáveis. |
| `/discursivas` | Instruções, rascunho, salvamento, conflito de abas, saída segura, envio, espelho oficial, devolutiva e estado vazio. Não coletar o texto em telemetria. Não inventar nota ou correção humana. |
| `/gabarito-2026` | “Qual é o seu caderno?” com código e referência da primeira questão. Revisar cinco cadernos 3101–3105, folha compacta, índice, filtros, ressalvas, navegação, compartilhamento e discursiva. “Conferir minha prova” tem intenção distinta de “Resolver”. Validar Q28 e Q37 do 3103 e correspondências, letra do Inep versus resolução do Caderno. Conferir fonte e situação preliminar ou definitiva na data real. |
| Progresso, `/conquistas`, metas, autoexplicação e avisos | Meta optativa conforme D33. Sem meta, sem anel ou novas conquistas de meta e série. Preservar o histórico. ENG-2 é proposta. O mascote fica opcional nas preferências. Nenhum aviso interrompe a questão. Distinguir atividade, acerto na primeira tentativa e aprendizagem. |

### Conta, suporte e operação também são produto

| Superfície | O que provar |
|---|---|
| Entrada, cadastro, senha e sessão | Continuar como visitante, erros acionáveis, senha e gerenciador de senhas, sessão expirada, troca de identidade, histórico e volta ao ponto de origem. D2 sobre recuperação continua dependente de decisão enquanto não houver serviço. Não oferecer uma ação fictícia. |
| `/perfil`, leitura, acessibilidade e preferências | Persistência e alcance claros para tamanho do texto, contraste, movimento, cor, atalhos e Dudu. Reabrir sem perder a questão. Verificar ações sensíveis e saídas da conta. |
| Ajuda, novidades, privacidade, feedback, erro e 404 | Voltar a estudar a partir de qualquer estado. Testar 401, 403, 404, conflito, indisponibilidade, imagem ausente, lista vazia, perda de conexão e manutenção. Avisos não sobrepostos. Se alguma superfície não existir, diga se faz falta. |
| `/administracao` | Abas, contas, papéis, convites, autorizações, pendências, auditoria, atividade, importação e ações irreversíveis. Testar somente com dados sintéticos e papéis permitidos. Revisar tabelas móveis e confirmação contextual. |
| `/curadoria`, fontes, importação e fila editorial | Conferir fluxo até revisão, retorno de ajustes, versão, procedência, alternativas, recortes, gabarito, prévia, permissão e erros. Separar visualmente rascunho, revisado e publicado. Não publicar para testar. |
| Professor, turmas, aulas e presença | Verificar em que estado esses componentes estão, se estão roteados e a quem são oferecidos. Avaliar a tarefa do professor e os riscos de compartilhar dados. Não listar componente isolado como produto entregue. |

Cruze o inventário com as variantes críticas. Inclua primeiro acesso sem histórico, marcador, depois da correção, POSCOMP na Biblioteca, retorno à lição e depois de refazer. Para cada superfície sem acesso ou cobertura, escreva “não verificada” e a verificação que falta.

## 6. O que falta para encerrar Computação

**Reprodução que merece entrar no primeiro dia.** Em `codex/enade-por-curso@e52501e` isolada, o build passou com pacote inicial de 477,01 kB. Foram 459/459 unitários e 94/95 E2E de produção, incluindo quatro testes de cursos verdes. A suíte completa de desenvolvimento foi interrompida, sem resultado final. Isso não certifica a combinação com os outros PRs.

Em `tests/production/public-pages.spec.ts:728–746`, responda Q3, remova o atalho geral como no teste, abra Banco → Menu → Trocar de prova. O menu ainda diz “Continuar”. O [último quadro do teste](marcador-teste.jpeg) mostra “Rever resposta · 2098 · Questão 3” na estante. O teste esperava “Continuar” na linha 743. O ano é sintético. O clique não ocorreu, portanto o destino ainda precisa ser provado. Defina o verbo pelo estado real nos dois pontos. Verifique questão inacabada, corrigida e seleção encerrada. Confirme URL, foco, resultado 1 de 1, ausência de novo envio e persistência após recarregar. Atualize o teste com a expectativa exata e rode de novo. Um seletor frouxo esconderia a divergência.

### Quadro de fechamento

Atualize cada linha pelo GitHub, pelo banco e pela interface. “Pronta” na fila pode significar disponível para começar. Diferencie bloqueio de publicação de uma edição, bloqueio para o aluno, melhoria e decisão externa.

| Frente | Próxima evidência necessária |
|---|---|
| FECH-1, ENT-CLS1 e D32 | T1 depende da retomada em #147. Medir visitante recorrente a frio várias vezes com mapa lento. T2 passou no #127. T4, T5 e T6 passaram no #140. Preserve os resultados se nada afetado regrediu. T3 depende da leitura. Proponha uma data de fechamento com riscos explícitos. O TEST-1 com cinco alunos foi retirado. Não exija novas rodadas de pareceres estéticos de IA para congelar o design. |
| LEIT-1a/b/c e D31 | Confirmar a conferência independente de Antigravity após #145, bloco por bloco, contra o PDF. No piloto ENADE 2021 Bacharelado são 32 de 33 objetivas candidatas. Q22 fica com o recorte. Verifique decisão e autorização para ativar. Proposta abaixo de 768 px com leitura conferida a pelo menos 16 px calculados, aviso de procedência e original a um toque. Sem leitura conferida, preservar original. Desktop preservado. |
| CNT-OPT1 e proteção pedagógica | Use ENADE 2011 Q10, B–E deslocadas e numerador ausente, POSCOMP 2023 Q33, matrizes achatadas, e Q20 com código corrompido no OCR. Verifique também páginas públicas, prévia e leitores de tela. Encaminhe ao responsável correção ou supressão da transcrição duvidosa. Valide a ausência de pistas em Q34 de Dijkstra inclusive em `officialAnswer` e `edition.answerKey` no contexto da questão. |
| CNT-IMG1 e PERF-1 | São 12 recortes de 406 kB a 1,2 MB. Em 3G, teste ENADE 2011 Q4 → Q5 e imagem travada. Espere cerca de 800 ms pela decodificação, depois prossiga com dimensões reservadas e aviso acessível. Confira fórmulas e diagramas antes de qualquer recompressão autorizada. Em 4G simulado, CPU 4× e 390 px, buscar imagem junto do texto, Próxima em até 300 ms e Começar em até 1 s. Verificar economia de dados, aba oculta e retorno. |
| A11Y-AVISO e #146 | Escutar “Carregando original…” em VoiceOver no iPhone e NVDA no Windows ainda é uma verificação real a fazer. Orca já foi exercitado. Testar TalkBack se disponível. Uma árvore acessível ou axe não substitui essa escuta. |
| POSCOMP | Conferir as sete edições indicadas no intervalo 2018–2026, lacunas, acesso público, cobertura e fontes, inclusive 2019 e 2022 no preparo offline. Reconferir CONF-POS de 2009 (67), 2011 (69) e 2015 (68) com outro agente. Localizar 2013 e 2017 retidas, cobrar estado de POS-2016 e separar o desbloqueio de recibos #151 da liberação editorial. Não prometa ano retido. |
| CONF-ENADE21, PUB-CURSOS, GAB-26-UI2 | Ver #152 a #155, filtros e nomes por curso, além do ajuste de seleção no gabarito anual. Não deixar o novo curso alterar a incidência histórica de CC. Garantir que o visitante consiga distinguir resposta oficial e comentário divergente com e sem cor. |
| SEO-HOME1, DEPLOY | Conferir HTML inicial de /gabarito-2026, indexação, canonical, 404 e links com famílias desativadas. Verificar `EXAM_FAMILIES`, inclusive POSCOMP, migrations, assets, restauração e checagens pós-publicação. Produção depende de Gabriel. Imagem no GHCR não comprova site atualizado. |
| CQ-2, BIN-1, D30 | Auditar manutenção antes da fábrica de software. Estado de tela e tamanho de main.ts, espera única do recorte, contratos e testes. Explicitar o que impede lançar hoje. D30 ainda decide armazenamento de mídia. Não misturar vídeos pesados à main nem apagar branches sem decisão. |
| D2, LGL-1, REV-HUM, D33, ENG-2 | Provedor de e-mail, contato e retenção institucional. Professor real para 135 flashcards e 12 fichas. Histórico de metas e efeito da troca seguem como proposta. Sem inventar validações ou reativar gamificação por padrão. |

Consulte também o arquivo do quadro até 19/12. Classifique SIM-2, PRG-1, DIAG-1, ACC-1, PLN-1, REV-1, IMG-I1, IMG-U1 e DS-3 por evidência atual. Evite declarar dívida uma proposta antiga já superada.

## 7. Onde quero que você me surpreenda

Escolha a tarefa com maior perda de tempo ou confiança. Faça três propostas realmente diferentes para a **mesma** tarefa. Uma precisa remover uma tela ou decisão. Outra deve tirar partido da identidade física do Caderno. A terceira é sua, com liberdade para abandonar a metáfora se provar algo melhor. Compare com o produto atual usando os mesmos dados e o mesmo ponto de partida a 390 px. Mostre como cada opção falha, inclusive com cinquenta cursos, texto ampliado e internet ruim.

Na escolha de prova, alguém que diz “quero estudar grafos”, alguém que diz “sou de ADS” e alguém com o caderno aberto em cima da mesa devem encontrar o caminho sem conhecer nosso catálogo. Uma única entrada pode atender aos três? É melhor que a segunda visita comece em outro lugar? O que você eliminaria da primeira dobra? O que só se torna necessário depois do primeiro erro?

Em cada hipótese, descreva o gesto, a sensação pretendida, o dado necessário, o custo editorial por questão, o custo de manter e o sinal para descartar. Compare tempo até a primeira resposta, desvios, toques, leitura, retorno e compreensão. Não apresente tempo automatizado como pesquisa com pessoas. Grave o melhor caminho no produto e faça uma comparação honesta com #107. Não crie outro laboratório permanente.

- Papel branco, tinta legível, fita azul e cor da família como orientação. Preserve capas oficiais. Revise contraste e consistência de marca ao mudar para POSCOMP. Dudu só para quem o habilitou. Elimine listras decorativas, caixas dentro de caixas e introduções que repetem o título. Evite preto e laranja dominantes, papel amarelado e selos.
- Mantenha o voo das capas como assinatura. Considere uma segunda aplicação ao reconhecer de qual prova veio uma questão ou voltar ao ponto certo do mapa. O movimento deve explicar origem, continuidade ou resultado. Seleção em 100–150 ms, peças da correção em 180–280 ms, leque em 350–500 ms. Redução de movimento usa apenas opacidade. Interromper, voltar ou rolar nunca prende o aluno.
- Ilustração nova é opcional. No máximo uma por família na abertura, nunca na leitura. A próxima família deve funcionar sem arte. Compare com e sem imagem para Gabriel antes de produção. Registre arquivo, procedência, ferramenta, prompt, fonte reproduzível quando houver, termos e licença reais. Use formatos modernos, srcset e carregamento sob demanda. Nada que imite marca, aprovação ou documento.
- Se quiser retomar “Retratos”, desenhe um piloto separado de até 20 questões. Só ampliar trecho decisivo quando houver coordenadas, comentário e passos revisados, produtor de dados e vínculo à versão correta. Sem isso, manter original e comentário disponível. Estime minutos e custo por questão, dupla conferência, atualização, uso e hipótese de aprendizagem. Não confundir com as 32 leituras de LEIT-1.

## 8. Vá além do Antigravity

Leia primeiro os dois pareceres na main, `docs/reviews/2026-12-21-foco-computacao-e-expansao.md` (#149, FOCO-CC1) e `docs/reviews/2026-12-21-enade-2027-relevancia.md` (#148). Confronte-os com `docs/ENADE-2027-EXPANSION.md`, `data/enade-2027-sources.json`, `docs/FRONT-MAP.md`, `docs/PRODUCT-EXPANSION-PANORAMA.md`, `docs/PRODUCT-EXPANSION.md`, `docs/ROADMAP-NEXT-STEPS.md`, os inventários `COMPUTING-EXPANSION-INVENTORY.md` e `POSCOMP-INVENTORY.md`, `CQ2-MAINTAINABILITY-AUDIT.md` e `DEPLOY.md`. Distinga fatos apurados, projeções, decisões e recomendações ainda abertas.

### Responda às quatro perguntas do parecer com sua própria tese

1. Fechar Computação, POSCOMP e cinco cursos antes de abrir outra frente perde alguma janela irreversível de 2027? Dê datas e fontes. O que cabe investigar hoje com custo baixo sem atrasar o lançamento?
2. DEMANDA-1 merece espaço? Uma enquete na home de Computação tende a ouvir quem já chegou. Como descobrir quem nunca chegou por não encontrar seu curso? Compare uma escolha voluntária só quando a busca não atende, sinais públicos de intenção e uma conversa com coordenadores. Avalie viés, duplicidade, custo de moderação e ruído. Texto livre pode conter dados pessoais. Não implemente coleta, rastreio ou voto sem decisão e revisão de privacidade.
3. O que cria mais valor no semestre, estudar por disciplina entre provas ou distribuir listas por link? Faça a defesa mais forte de cada lado. Que combinação mínima usaria a mesma seleção de IDs sem manter duas experiências?
4. Qual o menor conjunto de mudanças para colocar Computação e POSCOMP no ar com segurança? Separe o que impede qualquer lançamento, o que bloqueia apenas uma edição e o que pode vir na semana seguinte. Pense também na primeira semana sem ninguém da equipe disponível para intervir.

### Pense em vantagem pedagógica e distribuição

Traga pelo menos três propostas suas que não estejam nos pareceres, inclusive uma que dispense geração de conteúdo e outra que simplifique profundamente o produto. Procure o motivo pelo qual um aluno escolheria o Caderno numa terça-feira comum, meses antes do ENADE. Investigue concorrentes como OK Passei, TEC, Estuda e alternativas gratuitas que o aluno já usa, inclusive PDF e grupo de turma. Compare tarefas equivalentes com fonte e data. Não atribua funções a concorrentes que você não conseguiu verificar. Não declare exclusividade sem evidência.

Use estas provocações como ponto de partida, sem contá-las entre as suas três propostas.

- **Aprendi ou decorei a letra?** Depois de um erro, oferecer uma lição curta e outra questão oficial de edição diferente que cobre a mesma ideia. Como provar equivalência conceitual sem induzir a resposta? Como explicar a evolução se só existe uma questão? Não inferir domínio a partir de uma repetição.
- **Isso já caiu onde?** Mostrar o mesmo conceito em anos, cursos e exames diferentes. Diferenciar incidência de disponibilidade no acervo e deixar claro o denominador. Não duplicar uma questão de Formação Geral reproduzida em várias provas. Qual é a menor explicação visual que orienta a próxima sessão?
- **Uma lista cabe em um link?** Professor seleciona questões públicas versionadas, envia link ou imprime QR. Cada pessoa resolve sem login. A lista não transporta respostas, histórico, nomes ou rascunhos. Preveja questão retirada, edição atualizada, lista longa e compartilhamento acidental. Compare com o custo de construir turmas.
- **O aluno consegue conferir nossa correção?** Dar acesso rápido à fonte e à diferença entre gabarito preliminar, definitivo, anulação e divergência editorial. Avaliar quando mostrar microdados oficiais depois da resposta sem confundir maioria com acerto ou produzir ranking.
- **Descoberta orgânica que termina em estudo.** A página que responde a uma busca específica pode levar a uma boa sessão sem interromper quem quer só consultar um documento? Proponha um caminho concreto de distribuição com professores, PET, centros acadêmicos ou páginas públicas de disciplina. Não envie mensagens nem publique campanhas. Use apenas métricas já permitidas e agregadas.

Escolha uma aposta. Descreva um teste de sete dias, população, custo de revisão, indicador de sucesso, risco de interpretação e critério para desistir. Diga também qual seria o melhor argumento para abandonar sua própria escolha. Se não há como medir retorno sem invadir a privacidade, assuma essa limitação e proponha uma verificação voluntária.

### Expansão sem transformar a estante em catálogo infinito

Compare as opções abaixo em uma matriz curta. Avalie demanda observável, frequência do exame, custo por item confiável e por atualização, direito de uso, diversidade de formato, alcance fora da véspera, necessidade de especialista, oportunidade de distribuição e reversibilidade. Mostre intervalos e hipóteses onde não houver dado. A existência de um PDF público não resolve licença, direitos de imagens ou permissão para republicar soluções.

- **ENADE de outras áreas.** Compare a proposta de ondas para 17 cursos com um piloto de Enfermagem 2023 e 2019. Saúde exige atenção a normas que mudaram e fica sem comentário experimental de IA. Medicina depende de especialista real. Examine as 34 provas do estudo, seis PDFs acima de 10 MiB e o custo de manter o pipeline. Em 944 itens de componente específico, o levantamento distingue 20 anulados de 139 desconsiderados pelo critério estatístico. Confira a metodologia e a exceção de 2022 antes de exibir. Não rotule os 159 como anulados. Separe Formação Geral de Bacharelado e CST de 2025. Verifique a situação de 2026 e nunca adivinhe a matriz de 2027.
- **Outros caminhos de pós-graduação.** Investigue ENA/PROFMAT em Matemática com soluções oficiais, ANPEC em Economia com itens V/F, e disponibilidade e direitos reais de EUF e EUQ. Respeite restrições do Teste ANPAD. Compare o custo de fórmula e acessibilidade com o de mudar o modelo de resposta. Procure pelo menos mais um exame com fonte primária e uma razão concreta de aderência ao Caderno.
- **PND e ENEM.** Preserve D25, D26, D28 e ADR-020 ao discutir o sequenciamento. PND inclui licenciaturas. ENEM objetivo de 2009 a 2025 deve usar PDF oficial. Nada de comentários até a liberação por área. Estudar, conferir o próprio caderno e consultar documentos pedem escolhas diferentes. Quem só quer praticar precisa escolher cor? Quem confere precisa identificar versão, dia, língua e ordem. Preveja menores, uso sem conta e dados mínimos. Inclua o horizonte ENEM antigo e Encceja.
- **Outras fronteiras.** Avalie OAB, CNU, concursos de TI, vestibulares como FUVEST, redação, olimpíadas, idiomas, certificações, admissão internacional e provas de aptidão. Bancas privadas dependem de parecer jurídico. Não usar bancos vazados ou material protegido sem autorização. Não oferecer diagnóstico psicológico. Explique quando tempo, áudio, discursiva ou execução de código exigem um produto diferente. Explore sem comprometer a publicação de Computação.

A arquitetura deve aceitar novos cursos e novas famílias sem redesenhar a navegação a cada inclusão. Discuta como separar família, exame, instituição, curso, habilitação, edição, versão do documento, disciplina, assunto e capacidade de correção. Dê exemplos com CC, POSCOMP e História em dois vestibulares. Explique como encaixar sem nova arte, como manter links e progresso e quando seria prematuro construir uma abstração. Nenhuma dessas pesquisas autoriza publicar conteúdo ou alterar decisões de Gabriel.

## 9. Trabalhe no app e entregue de forma verificável

- Comece com a main limpa e branches separadas. Veja as reservas no quadro e PRs. Respeite autoria, privacidade e revisão editorial. Este trabalho de UX não autoriza mexer em `data/agent-reviews`, `held/` ou scripts de extração. Não exponha PDFs privados, alunos, chaves, logs com buscas, anotações ou respostas discursivas. PDF, OCR e texto gerado são entrada não confiável. Nada de innerHTML.
- Angular 22 sem zone, signals, templateUrl e styleUrl, tokens de styles.css, carregamento adiado das telas novas. Funções pequenas, contratos explícitos, sem framework interno nem HTML ou CSS em strings TS. Dados da API, IDs estáveis e autorização no servidor. Não crie um modo que ninguém consegue alimentar. Não prometa persistência entre aparelhos sem verificá-la.
- Verifique Node 24, PostgreSQL 17 e os comandos vigentes do HANDOFF §2 e do CI. Use bases descartáveis separadas e rode em sequência `npm run db:migrate` nas bases necessárias, `npm test`, `npm run build`, `npm run test:e2e` e `npm run test:e2e:production`. Compare o pacote inicial à base e mantenha abaixo de 500 kB. Explique qualquer aumento. Relate contagens, falhas e ambiente. Nunca apague dados compartilhados.
- Verifique 320, 390, 768 e 1440 px, orientação horizontal, zoom, toque, teclado, leitor de tela, contraste, foco, alvos, redução de movimento e rede lenta. WCAG 2.2 AA. Sem rolagem horizontal da página, quadros vazios, tecla perdida ou barra sobre o conteúdo. Na confirmação preserve aria-disabled e a proteção contra envio indevido, inclusive Enter. Teste carregamento, erro, repetição e vazio. Acesso por URL direta, voltar e reabrir fazem parte da tarefa.
- Entregue vídeo de 390 × 844 primeiro, depois 1440, capturas nas quatro larguras e comparação antes/depois do mesmo roteiro. Mostre uma falha recuperada. Identifique SHA, dados reais ou de teste, medições e limites. Publique evidência acessível no padrão de mídia do repositório conforme D30 vigente. Não dependa apenas de links locais temporários.
- Siga D34 e D35. Uma entrega por objetivo, commits pequenos, branch da sua trilha, quadro e PR pelo template. Autor e committer Gabriel Rodrigues, `102307122+bielrodrigues2406@users.noreply.github.com`. Claude inclui as linhas de coautoria e sessão reais. Confira a regra de um PR aberto do Claude e dois do Codex, inclusive rascunhos. Prefira trabalhar direto da main, sem nova pilha. Reserve número antes de criar migration.
- Risco baixo exige CI, comportamento exige revisão do outro agente, risco alto exige revisão completa. Na dúvida adote o maior. Confira aprovação aplicável ao HEAD atual, dependências, autorização específica e CI antes de qualquer integração conforme as regras vigentes. Não faça force push, deploy, publicação editorial ou contato externo por conta própria. Registre na descrição do PR o que mudou, o que ainda falta e como reproduzir.

## 10. Como quero receber o resultado

Na primeira atualização, em até doze linhas, diga qual foi sua impressão sem ler os pareceres, onde você discorda, o que merece ser preservado e o primeiro problema a atacar. Trabalhe em seguida. Se a solução mais forte for apagar uma etapa, dê a ela a mesma atenção que daria à animação mais bonita.

Ao terminar, comece pela evidência visual. Seja breve comigo e detalhado no repositório. Quero sempre saber o que está em produção, o que está na main, o que só existe numa branch e o que foi apenas sugerido.

1. **Pronto e verificado** — telas, fluxo, versão e prova.
2. **Falta** — nome de cada tela ou problema, impacto, responsável e próxima verificação. Inclua tudo que não conseguiu testar. Nada de “faltam alguns ajustes”.
3. **Preservar ou cortar** — o que conscientemente deixaria como está e o que removeria.
4. **Decisão de produto** — sua aposta, alternativa recusada, evidência capaz de mudar sua opinião e uma recomendação para cada decisão que só Gabriel pode tomar.
5. **Próximos passos** — hoje, sete, trinta e noventa dias. Para cada horizonte, um resultado verificável e um limite para parar.

A prova final é simples. Um aluno cansado encontra a prova certa, pensa por conta própria, entende o que errou e consegue voltar. Um professor indica o Caderno porque confia no material. Quem mantém a plataforma consegue acrescentar outra edição sem desfazer a experiência. Faça essas três coisas funcionarem juntas.
