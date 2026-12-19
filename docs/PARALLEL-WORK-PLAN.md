# Plano de trabalho paralelo — filas por agente (`04/12/2026`)

Pedido de Gabriel em 04/12: um plano completo dos próximos passos, com dono para cada item, para que **nenhum agente fique parado esperando outro** terminar, revisar ou validar. A validação continua obrigatória; o que muda é que esperar uma revisão nunca é motivo para ficar sem trabalho.

Complementa o [plano mestre](ROADMAP-NEXT-STEPS.md) (o que e por quê) e o [WORKBOARD](WORKBOARD.md) (estado vivo, reservas e diário). Este documento define **a ordem de execução e o que cada um puxa quando está bloqueado**.

## 1. Regras que evitam bloqueio

1. **Cada agente mantém pelo menos três itens prontos na própria fila.** Ao abrir um PR, já começa o próximo item; a revisão do outro agente chega depois.
2. **Revisão é item de fila, não espera.** Quem recebe um PR para revisar põe na própria fila com prioridade alta e revisa no próximo intervalo natural (fim de um item, antes de começar outro). Quem produziu segue em frente.
3. **Produção e conferência sempre em agentes diferentes.** Conteúdo extraído e explicado pelo Antigravity é conferido pelo Claude, e vice-versa (D11, ADR-010/011). Isso cria trabalho cruzado contínuo nas duas filas.
4. **Trilhas por área de arquivo, para não colidir:**
   - **Claude:** migrations, API, publicação, `bootstrap`, frontend (`apps/web`), conferência independente.
   - **Antigravity:** conteúdo (`data/question-*`, `data/agent-reviews/explanations/`), extrator quando o lote exigir, pesquisa de mercado e de fontes.
   - **Codex (quando ativo):** auditorias de qualidade, `CQ-2` de módulos que nenhum dos dois está tocando, testes de regressão.
   - O `WORKBOARD.md` é o único arquivo comum: conflito nele se resolve mantendo as entradas dos dois lados.
5. **Bloqueio de Gabriel não bloqueia agente.** Decisões pendentes ficam na seção 6 do plano mestre; enquanto isso, cada um puxa o próximo item que não depende delas.
6. **Qualidade não negocia com velocidade:** Caderno Editorial no design, manutenção humana (§1.3), PostgreSQL real nos contratos de banco, navegador real em mudanças de interface e nenhuma questão oficial publicada sem conferência independente.

## 2. Frentes e metas

| Frente | Meta próxima | Meta ambiciosa (2027) |
| --- | --- | --- |
| **POSCOMP** | Piloto 2022–2026 no ar (343 válidas) | 2017–2026 completo (545 válidas), depois 2011–2016 (≈420): referência nacional gratuita do exame |
| **ENADE Computação (todos os cursos)** | ENADE 2026 oficial comparado ao extraoficial (≤ 11/12); SI e ADS 2021 (+53 técnicas) | Os seis cursos de Computação com todas as edições 2008–2026 |
| **ENADE fora de Computação** | Camada 1 (enunciado + gabarito oficial, sem comentário clínico) de Enfermagem, Farmácia e Fisioterapia | Os 17 cursos do ENADE 2027 com Camada 1, e Camada 2 onde houver revisor da área |
| **Novas provas** | Mapa de frentes com base legal e volume (`FRONT-MAP1`) | Primeira família fora de ENADE/POSCOMP escolhida por Gabriel com evidência |
| **Produto e engenharia** | `CQ2-WEB1`, `A11Y-FIG1`, passagem à fábrica (`CQ-2`) | Plataforma multiexame mantida por humanos, rápida, acessível e indexada por questão |

## 3. Fila do Claude (em ordem)

| # | Item | Depende de | Pronto quando |
| ---: | --- | --- | --- |
| 1 | **POS-PUB1 — ativação do POSCOMP 2022–2026:** mover os cinco arquivos de `held/` para publicação, ensaio completo do `bootstrap:content` em banco limpo, E2E de `/poscomp` (prova de 70 questões, 4 h, páginas por questão, SEO) e roteiro de `EXAM_FAMILIES=ENADE,PND,POSCOMP` para a EC2 | e-mail de teste do `direitos@` recebido (Gabriel) | PR verde com ensaio registrado; Gabriel liga a variável no servidor |
| 2 | **Revisar o #93 (extrator 2017–2019) e conferir às cegas o POSCOMP 2019** (69 itens) | — | `held/poscomp-2019-exam.json` + relatório; revisão de código no PR |
| 3 | **Migration 039 — formato 2017–2019** (blueprint do POSCOMP antigo, medido no inventário) | revisão do #93 | blueprints testados contra o catálogo, como na 037 |
| 4 | **CQ2-WEB1 / ARCH-VIEW1:** `AppView` no lugar dos 11 signals de `apps/web/src/main.ts`; remover `authorCredit: "Inep"` fixo da curadoria | — | E2E completo, teclado e 1440/390 px |
| 5 | **ENADE26-OFF1 — gabarito oficial do ENADE 2026** (Inep): preliminar conferido em 15/12, com letras do Inep e divergências em `/gabarito-2026`; falta o definitivo (até 30/04/2027) | publicação do Inep | página atualizada com fonte e data; nenhuma letra sem PDF oficial |
| 6 | **Adendo ao ADR-018 + qualificador de curso no título** (pré-requisito de SI/ADS) | — | `officialQuestionTitle()` distingue cursos sem republicar CC |
| 7 | **A11Y-FIG1:** descrição de figura como campo próprio por recorte | POSCOMP no ar | descrição lida por leitor de tela, curadoria edita |
| 8 | **Conferências cruzadas** do que o Antigravity entregar (2018, 2017, SI/ADS) | entrega do Antigravity | arquivo em `held/` ou publicação + relatório |

**Se bloqueado:** puxar `CQ-2` de módulos da API ainda não revisados, ampliar E2E das páginas públicas, ou medir desempenho (LCP/CLS) das páginas de questão.

## 4. Fila do Antigravity (em ordem)

| # | Item | Depende de | Pronto quando |
| ---: | --- | --- | --- |
| 1 | **POSCOMP 2018** (69 válidas, Q63 anulada) sobre o extrator do #93: recortes, manifesto, relatório e explicações | — | PR com `held/` vazio e explicações para o Claude conferir |
| 2 | **POSCOMP 2017 Tipo 1** (64 válidas, 6 anuladas) | item 1 | idem |
| 3 | **ENADE 2021 SI + ADS** (+53 técnicas, 6 discursivas): extração e explicações | adendo ao ADR-018 do Claude para publicar; a extração pode começar antes | PR de conteúdo; publicação só depois do adendo |
| 4 | **FRONT-MAP1 — mapa de novas frentes** (ver seção 7) | — | documento com matriz de evidências; nenhuma decisão tomada sem Gabriel |
| 5 | **Conferir explicações escritas pelo Claude** quando houver lote dele | entrega do Claude | conferência registrada |
| 6 | **ENADE 2023 Engenharia de Computação + 2021 Redes + 2021 GTI** (+83 técnicas) | `historicalFormat(2023)` no extrator | PR de conteúdo |

**Se bloqueado:** POSCOMP 2011–2016 (inventário de layout e o caso do gabarito preliminar de 2012), ou preparar a taxonomia de Enfermagem/Farmácia/Fisioterapia ([ENADE-2027-EXPANSION §5](ENADE-2027-EXPANSION.md)).

**Não mexer:** migrations, publicação 2022–2026, `apps/web` (CQ2-WEB1) e `bootstrap`.

## 5. Fila do Codex (quando ativo)

1. Auditoria `CQ-2` dos scripts restantes (`scripts/*.ts` fora de `lib/`), com o mesmo critério do `CQ2-SCR1`.
2. Testes de regressão de acesso: autorização no servidor de todas as rotas de curadoria e admin.
3. Revisão independente de um PR por semana de cada trilha, sorteado.

## 6. Gabriel

| Decisão ou ação | Desbloqueia |
| --- | --- |
| Confirmar que o e-mail de teste para `direitos@cadernocc.com.br` chegou | POS-PUB1 (Claude #1) |
| Ligar `EXAM_FAMILIES=ENADE,PND,POSCOMP` na EC2 depois do merge do POS-PUB1 | POSCOMP no ar |
| Escolher a primeira frente nova depois do FRONT-MAP1 | próxima família de provas |
| Autorizar Camada 1 do ENADE Saúde (sem comentário clínico) | Onda 2B |

## 7. FRONT-MAP1 — como mapear novas frentes

Objetivo: escolher a próxima família de provas com evidência, não por intuição. Para cada candidata, a matriz registra:

| Critério | Pergunta |
| --- | --- |
| **Base legal** | A organizadora é órgão público (como o Inep, ato oficial) ou banca privada (como SBC/Fundatec, FGV, Cebraspe, FCC)? Há cláusula de edital sobre reprodução? |
| **Fonte** | PDFs oficiais de prova **e** gabarito definitivo estão disponíveis, com URL estável? Quantas edições? |
| **Volume e demanda** | Inscritos por ano (fonte primária) e calendário da próxima prova |
| **Concorrência** | Quem já serve gratuitamente e com qual qualidade (consultar, não supor) |
| **Encaixe técnico** | Formato de alternativas, discursivas, figuras; o extrator atual serve? |
| **Encaixe editorial** | Os agentes conseguem explicar com qualidade, ou exige revisor especialista? |

Candidatas a levantar, sem compromisso de entrar: **ENEM e ENCCEJA** (Inep, mesmo regime do ENADE), **concursos de TI de órgãos federais** (bancas privadas: avaliar como o POSCOMP), **Olimpíada Brasileira de Informática** e **Maratona de Programação** (SBC), **vestibulares de universidades públicas** (Fuvest, Comvest, Vunesp), **exames de proficiência e certificação** (apenas os de conteúdo aberto), e as **demais áreas do ENADE 2027**. Medicina/ENAMED e concursos gerais continuam fora, como no plano mestre.

## 8. Cadência

- **A cada PR:** diário no WORKBOARD com "para o outro agente" e "próximo passo".
- **A cada lote de conteúdo:** conferência independente pelo outro agente antes de sair de `held/`.
- **Semanal:** atualizar este plano (filas e metas) e o plano mestre com números medidos.
