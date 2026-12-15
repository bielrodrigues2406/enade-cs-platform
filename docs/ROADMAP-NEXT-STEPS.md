# Plano mestre de próximos passos — CadernoCC (`03/12/2026`)

Mapa operacional e estratégico consolidando **o que está pronto**, **o que falta para ir ao ar**, **qual POSCOMP e qual ENADE priorizar**, **quais decisões dependem de Gabriel** e **o que resta para a passagem à fábrica de software (`CQ-2`)**.

> [!NOTE]
> Todas as contagens, URLs, prazos de editais e pendências abaixo vêm de medição direta no repositório, no portal do Inep, no portal da SBC e na pilha de PRs abertos em `03/12/2026` (`#80–#89` + `claude/elegant-einstein-u5hxy5`@`c838788`). Nenhum volume futuro é tratado como já publicado.

> [!IMPORTANT]
> **Atualização de `04/12/2026`:** os passos 1, 2, 3 e 5 do trilho crítico (seção 2) estão concluídos. A `main` (`d912d0b`, CI verde) tem os cinco POSCOMP `2022–2026` conferidos em `held/` (`343/343` aprovadas, nenhuma explicação recusada), a migration `038` (página da SBC como URL oficial de cópias `MIRROR`, decisão 3a resolvida) e o `CQ2-API3b`. Gabriel escolheu o escopo completo `2022–2026` (decisão 3b). Falta só confirmar o e-mail de teste do `direitos@` (passo 4) e então o `POS-PUB1`. A ordem de execução por agente está em [PARALLEL-WORK-PLAN](PARALLEL-WORK-PLAN.md).

---

## 1. Fotografia real do projeto hoje (`03/12/2026`)

| Frente | Estado atual | Quantidade medida | Onde está |
| --- | --- | --- | --- |
| **ENADE Ciência da Computação (`2005–2021`)** | **Em produção** | `246` objetivas + `39` discursivas oficiais publicadas | `main` (`data/agent-reviews/`) |
| **ENADE 2026 (`/gabarito-2026`)** | **Em produção; preliminar do Inep em revisão** | `75` objetivas + `1` discursiva em 5 cadernos (`3101` a `3105`) | `main`; letras do preliminar em `claude/enade-2026-gabarito-oficial` (definitivo até `30/04/2027`) |
| **Arquitetura multiexame + trilhas + SEO por questão** | **Pronto p/ integração** | Migrations `035–037` na `main` (#75/#77); correções web no `#80`; `SEO-Q1` (API + Web + E2E) na branch do Claude (`c838788`) | `main` + `#80` + `claude/elegant-einstein-u5hxy5` |
| **POSCOMP Piloto `2022–2026` (`343` válidas)** | **5/5 extraídos e explicados; 3/5 conferidos** | `2024` (`68`, conferido **68/68** pelo Claude); `2023` (`69`, conferido **69/69** no `#83`); `2025` (`69`, conferido **69/69** no `#84`); `2026` (`68`, em conferência com Claude — `18/68` feitos); `2022` (`69`, fila do Claude) | Retido fora do deploy em `data/agent-reviews/held/` |
| **Salvaguardas legais/editoriais POSCOMP (ADR-017)** | **5 de 6 prontas; 1 pendente de Gabriel** | Editais `001/2023–001/2026` e capas `2022–2025` conferidos no `#86` (capa `2026` ausente no espelho); `EXAM_FAMILIES` desligável pronto; falta **encaminhamento de `direitos@cadernocc.com.br`** | [ADR-017](ADR-017-multi-exam-architecture.md) |
| **Manutenção humana (`CQ-2` — fábrica de software)** | **4 de 6 lotes entregues** | `CQ2-API1` (`#87`), `CQ2-API2` + `CQ2-API3a` (`#88`), `CQ2-SCR1` (`#89`) entregues; faltam `CQ2-API3b`, `CQ2-WEB1`/`ARCH-VIEW1` (Claude) e guia final | [CQ2-MAINTAINABILITY-AUDIT](CQ2-MAINTAINABILITY-AUDIT.md) |

---

## 2. Trilho crítico imediato — o que falta para colocar o POSCOMP no ar

Sequência fechada, sem atalhos, preservando 100% das salvaguardas do [ADR-017](ADR-017-multi-exam-architecture.md):

| Ordem | Ação concreta | Dono | Critério de pronto |
| ---: | --- | --- | --- |
| **1** | Concluir conferência independente de **POSCOMP 2026** (`Q19–Q70`) e **POSCOMP 2022** (`Q1–Q70`), gravando em `data/agent-reviews/held/` | **Claude** | `held/poscomp-2026-exam.json` e `held/poscomp-2022-exam.json` validados via `parseReview()` + relatórios |
| **2** | Corrigir em rodada única qualquer explicação recusada pelo Claude em `2026` (ex.: `Q11`) e `2022`, com contas executadas em código | **Antigravity** | Reconferência do Claude aceitando 100% dos itens alterados |
| **3** | Integrar a pilha `#80 → #89` + `claude/elegant-einstein-u5hxy5` na `main` (regenerando `data/study-analysis/inventory.json` no merge) | **Gabriel** (autorização) + agente | `main` verde no CI com todos os lotes `2022–2026` e `SEO-Q1` |
| **4** | Configurar encaminhamento `direitos@cadernocc.com.br` + e-mail de teste (salvaguarda 4 do ADR-017) e decidir sobre `2026` sem folha de capa | **Gabriel** | E-mail de teste recebido; decisão: subir `2022–2025` (`275` válidas, capa 100% conferida) imediatamente ou incluir `2026` (`+68`) |
| **5** | Executar **`POS-IMP1`**: adaptar `scripts/bootstrap-content.ts` para ler `data/poscomp-sources.json`, confirmar política de `officialUrl` pendente em `2023/2025/2026`, mover os arquivos aprovados de `held/` para o nível superior, validar em ensaio e habilitar `EXAM_FAMILIES=ENADE,PND,POSCOMP` | **Claude / Antigravity** | `/poscomp` ao vivo com provas completas (70 questões, 4 h), páginas SEO por questão e zero regressão em ENADE |

> [!IMPORTANT]
> **Atenção operacional em `POS-IMP1`:** hoje `source_document` exige `official_url` começando por `https://www.sbc.org.br/` ou `https://sbc.org.br/`. Das cinco edições piloto, **`2024`** (`68` válidas) e **`2022`** (`69` válidas, usando a URL 404 histórica da SBC + cópia de espelho `MIRROR`) já possuem URLs oficiais na SBC; **`2023` (gabarito)**, **`2025`** e **`2026`** ainda não foram espelhados pela SBC em `www.sbc.org.br`. Antes do `POS-IMP1`, definir se o piloto sobe primeiro **`2024` + `2022`** (`137` válidas) enquanto se monitora a SBC, ou se `source_document` passa a aceitar `acquisition_method = 'MIRROR'` com `official_url` apontando para a página oficial `https://www.sbc.org.br/poscomp/` (via migration `038`).

---

## 3. Qual POSCOMP fazer depois? (Mapa das 23 edições `2002–2026`)

*(Anos `2020` e `2021` foram cancelados pela SBC devido à pandemia — não existem provas.)*

| Onda POSCOMP | Edições | Válidas / brutas | Disponibilidade oficial na SBC | Esforço técnico | Recomendação |
| --- | --- | ---: | --- | --- | --- |
| **Piloto (em fechamento)** | `2022–2026` (5 edições) | **343 válidas** (`350 − 7` anuladas) | `2024` 100% SBC; `2022` gab. SBC; `2023` prova SBC; `2025–2026` espelho | Já extraído e explicado; falta só `POS-IMP1` | **Prioridade 1 — publicar agora** |
| **Lote histórico 1 (imediato)** | **`2019`, `2017 Tipo 1`, `2018`** (3 edições) | **202 válidas** (`69 + 64 + 69`) | **`2019` e `2017 Tipo 1` são 100% SBC direto**; `2018` prova SBC + gab. espelho | **Baixo:** apenas os 5 ajustes já medidos em [COMPUTING-EXPANSION-INVENTORY §2.2](COMPUTING-EXPANSION-INVENTORY.md#22-diferenças-medidas-frente-ao-extrator-atual-pos-src1) + migration de blueprint `2017–2019` | **Prioridade 2 — fazer logo após `POS-IMP1`** (eleva POSCOMP para **545 válidas** em 8 edições recentes!) |
| **Lote histórico 2 (médio prazo)** | `2011–2016` (6 edições) | `~420` brutas | `2014`, `2013`, `2011` 100% SBC; `2015–2016` gab. SBC + prova espelho (404); **`2012` só gabarito preliminar (`PROVISIONAL_ONLY`)** | **Médio:** conferir layout de cadernos 2011–2016 e decidir `2012` (excluir ou aplicar D10) | **Fazer só depois de medir tração** de `2017–2026` |
| **Arquivo clássico** | `2002–2010` (9 edições) | `~630` brutas | `2002–2009` 100% SBC; `2010` só espelho | **Alto:** bancas pré-Fundatec, formatos antigos e obsolescência em Tecnologia de Computação | **Não priorizar agora** (no futuro, avaliar triagem só de Matemática e Fundamentos) |

---

## 4. Qual ENADE fazer a seguir? (Sequência objetiva em 3 ondas)

### 4.1 Onda 2.0 — ENADE 2026 oficial (dezembro/2026 → abril/2027)

- **Gatilho de data fixa (Edital Inep nº 49/2026, Anexo IV):** divulgação dos cadernos e **gabaritos preliminares até `11/12/2026`** e dos **gabaritos finais até `30/04/2027`**.
- **O que fazer imediatamente quando sair o preliminar (`<= 11/12/2026`):**
  1. **Feito em 15/12 (Ciência da Computação):** os 5 cadernos foram comparados com `/gabarito-2026`. 73 das 75 questões batem, não há anuladas e as 2 divergências aparecem na página. Ver [ENADE-2026-GABARITO](ENADE-2026-GABARITO.md#conferência-com-o-gabarito-preliminar-do-inep-15122026).
  2. Catalogar os PDFs oficiais de **todos os 6 cursos de Computação aplicados em 2026**: Ciência da Computação (`29`), Sistemas de Informação (`28`), Engenharia de Computação (`31`), ADS (`37`), GTI (`38`) e Redes de Computadores (`40`).

### 4.2 Onda 2A — ENADE de outros cursos de Computação (`2008–2023`) — **MELHOR ROI IMEDIATO**

Por que vem **antes** de cursos fora de Computação: (a) **57/57 PDFs oficiais estão `HTTP 200` por HTTPS** em `download.inep.gov.br` ([COMPUTING-EXPANSION-INVENTORY §3](COMPUTING-EXPANSION-INVENTORY.md#3-parte-2--enade-de-outros-cursos-de-computação-20082023--2026)); (b) **zero OCR** necessário nos pilotos de `2021` e `2023` (`40/40` segmentados no extrator atual); (c) **zero dependência de especialista externo** — os agentes e Gabriel dominam Computação; (d) ataca direto as maiores lacunas **A** do [CONTENT-EXPANSION-PLAN §3](CONTENT-EXPANSION-PLAN.md#3-matérias-e-temas-prioritários) (`Banco de dados`: 8; `Programação`: 10; `Engenharia de software`: 13).

| Ordem | Edições-alvo | Inéditas técnicas medidas | Pré-requisito técnico único |
| ---: | --- | ---: | --- |
| **1º piloto** | **`2021 Sistemas de Informação`** + **`2021 ADS`** | **+53 objetivas técnicas inéditas** (`26` SI + `27` ADS; `0` sobreposição técnica com CC; FG `Q1–Q8` compartilhada) + `6` discursivas técnicas | Adendo ao ADR-018 (modelagem de curso/FG) + qualificador de curso em `officialQuestionTitle()` (`apps/api/src/exam-families.ts`) |
| **2º lote** | **`2023 Engenharia de Computação`** + **`2021 Redes`** + **`2021 GTI`** | **+83 objetivas técnicas inéditas** (`29` Eng. Comp. com `~22` núcleo CS + `27` Redes + `27` GTI) + `7` discursivas técnicas | Adicionar `historicalFormat(2023)` (`38` obj + `2` disc) em `scripts/extract-questions.mjs` |
| **3º lote (sob demanda)** | `2017` e `2014` (SI, ADS, Redes, Eng. Comp., GTI) + `2019` Eng. Comp. | Preencher temas ainda abaixo da meta de `30` itens distintos por matéria | Somente onde houver lacuna medida após o 2º lote (`2008 Redes` fica por último por exceder `10 MiB`: `10.500.957 B`) |

*(Confirmado na varredura do Inep e no Edital 49/2026: não existem provas de Engenharia de Software, Ciência de Dados, Segurança da Informação, Sistemas para Internet ou Jogos Digitais no ENADE `2005–2026`.)*

### 4.3 Onda 2B — ENADE 2027 fora de Computação (Saúde: Enfermagem, Farmácia, Fisioterapia)

- **Quando começar:** **Q1/2027** (janela real de maturação SEO antes da prova de novembro/2027), **somente após** `SEO-Q1` estar em produção e `POSCOMP` estar no ar.
- **Cursos recomendados (dos 17 do Edital Inep nº 160/2026):** **Enfermagem**, **Farmácia** e **Fisioterapia** (maior base de IES privadas preocupadas com CPC/IDD — no ENADE 2023, `85,7%` das `1.347` IES eram privadas — e forte sinergia em Saúde Coletiva/SUS).
- **Três travas obrigatórias (não negociáveis):**
  1. **ADR de obsolescência normativa/clínica** (etiqueta *"Questão desatualizada"* com filtro de exclusão, separação entre gabarito da época e nota vigente ligada a PCDT/Anvisa/MS, botão de reporte por norma).
  2. **Honestidade editorial em comentários clínicos:** não publicar explicações clínicas de IA sem base normativa verificada e revisor habilitado da área. Opção segura para capturar SEO cedo em Q1/2027: **Camada 1 primeiro** (enunciado oficial + recorte + gabarito definitivo + padrão oficial de discursivas, **sem comentário clínico não revisado**), liberando Camada 2/3 só com parceria real de docente/liga acadêmica.
  3. **Não abrir agora:** **Medicina/ENAMED** (mercado hipercompetitivo com Estratégia MED, Medway, MedCof, SanarFlix, MedQ), **Concursos Gerais** nem os **17 cursos de 2027 de uma vez**.

---

## 5. O que falta de Engenharia, Produto e Passagem à Fábrica (`CQ-2`)

| Trilha | Estado em `03/12/2026` | Próximo passo concreto |
| --- | --- | --- |
| **`CQ2-API1` (`assisted-publication`)** | **Entregue (#87, CI verde)** | Integrar |
| **`CQ2-API2` (`question-imports`) + `CQ2-API3a` (`ApiRequest`, `source-store`)** | **Entregue (#88)** | Integrar |
| **`CQ2-SCR1` (`scripts/lib/question-extraction.mjs`)** | **Entregue (#89)** | Integrar |
| **`CQ2-API3b`** (`exam.ts` `view()`, `curation.ts` `content()`, `ApiRequest` nos controladores secundários restantes e `main.ts`) | **Pendente** | Executar após merge do `SEO-Q1` |
| **`CQ2-WEB1` / `ARCH-VIEW1`** (`apps/web/src/main.ts` 11 sinais → união `AppView`; `curation.component.ts:71` resíduo `"Inep"`; mapa de `styles.css`) | **Reservado ao Claude** | Executar após merge do `#80` e `SEO-Q1` |
| **`CQ-2` documentação final** | **Pendente** | Atualizar `docs/ARCHITECTURE.md` e guia do mantenedor humano após fechar todos os lotes |
| **`A11Y-FIG1`** (descrição de figura como campo próprio por recorte, proposta do Claude) | **Aguardando priorização** | Decisão de Gabriel: fazer antes ou depois do `POS-IMP1` |
| **Gabarito 2026 oficial + exportação da folha** | **Preliminar conferido em 15/12; falta o definitivo e a exportação** | Letras do Inep e divergências em `/gabarito-2026` |

---

## 6. Decisões que dependem apenas de Gabriel (em ordem de urgência, atualizado em `04/12/2026`)

Resolvidas: merge da pilha (`#80–#96`), política de URL (migration `038`), escopo `2022–2026` com `343` válidas, ordem `POSCOMP 2017–2019` → demais cursos do ENADE, e `A11Y-FIG1` depois do POSCOMP no ar.

1. **Salvaguarda 4 do ADR-017:** confirmar que um e-mail de teste enviado a `direitos@cadernocc.com.br` chegou à caixa de destino (DNS e encaminhamento já configurados).
2. **Ligar o POSCOMP em produção:** `EXAM_FAMILIES=ENADE,PND,POSCOMP` na EC2, depois do merge do `POS-PUB1`.
3. **Primeira frente nova:** escolher com base no `FRONT-MAP1` ([PARALLEL-WORK-PLAN §7](PARALLEL-WORK-PLAN.md#7-front-map1--como-mapear-novas-frentes)).
4. **ENADE 2027 Saúde:** autorizar a Camada 1 (enunciado e gabarito oficial, sem comentário clínico).
