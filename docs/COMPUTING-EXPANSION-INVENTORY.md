# Inventário empírico de expansão em Computação — POSCOMP histórico (2017–2019) e ENADE de outros cursos (2008–2023 + 2026)

Pesquisa e medição direta realizadas em **03/12/2026** (Antigravity), cumprindo a **Tarefa 2** do [plano de expansão do acervo](CONTENT-EXPANSION-PLAN.md#9-primeiras-tarefas-executáveis) (Onda 2 — ENADE de outros cursos de Computação) e preparando o pós-piloto imediato do POSCOMP após as cinco edições de `2022–2026` (D23 / [ADR-017](ADR-017-multi-exam-architecture.md)).

> [!NOTE]
> Este documento é um **inventário empírico de preparação**. Nenhuma fonte foi adicionada a `data/official-sources.json` ou `data/poscomp-sources.json`, nenhuma migration foi criada e nenhuma questão nova foi publicada. Todos os status HTTP, tamanhos em bytes, hashes SHA-256, contagens de páginas, testes de extração e sobreposições foram medidos diretamente nos arquivos oficiais em `03/12/2026`.

---

## 1. Resumo executivo

| Frente | Escopo conferido | PDFs oficiais HTTP 200 (HTTPS) | Potencial de objetivas válidas inéditas | Prontidão do extrator atual |
| --- | --- | ---: | ---: | --- |
| **POSCOMP histórico (`2017–2019`)** | 3 edições (`2019`, `2018`, `2017 Tipo 1`) | 5/6 direto na SBC + 1/6 espelho (gabarito 2018) | **202** (`69 + 69 + 64`) | **Alta** — 4 ajustes pequenos em `poscomp-extraction.mjs` + 1 correção em `segmentQuestions` + blueprint `2017–2019` |
| **ENADE outros cursos de Computação (`2008–2023`)** | 5 cursos × 19 combinações curso/ano | **57/57** direto em `download.inep.gov.br` | **107** técnicas inéditas só em **2021** (`SI`, `ADS`, `Redes`, `GTI`) + **~29** em `2023 Eng. Comp.` (+ 14 edições `2008–2019`) | **Alta** — `40/40` segmentados nos 5 pilotos (`2021` + `2023`); exige regra `2023` (`38+2`), título com curso e decisão de modelagem de curso/FG |
| **ENADE `2026` (aplicado em `29/11/2026`)** | 6 cursos de Computação confirmados no [Edital nº 49/2026](https://download.inep.gov.br/enamed/republicacao_do_Edital_n_49_de_2026.pdf) | Cadernos/gabaritos preliminares previstos até `11/12/2026`; finais até `30/04/2027` | 45 objetivas (A–D) + 1 discursiva por caderno (além de CC já em `/gabarito-2026`) | Aguardar publicação oficial no Inep + `historicalFormat(2026)` |

---

## 2. Parte 1 — POSCOMP histórico (`2017–2019`)

Com os cinco anos piloto (`2022–2026`) já extraídos/explicados (e `2023`, `2024`, `2025` conferidos de forma independente), o bloco imediatamente anterior (`2017–2019`, já sob banca Fundatec e estrutura 70 questões / 3 blocos) oferece **202 objetivas válidas** com altíssima disponibilidade direta em `www.sbc.org.br`. *(Os anos `2020` e `2021` não tiveram aplicação, conforme [POSCOMP-INVENTORY](POSCOMP-INVENTORY.md).)*

### 2.1 Fontes verificadas (download local e SHA-256 conferidos contra `data/poscomp-sources.json`)

| Ano | Documento | Origem verificada (03/12/2026) | Páginas | Tamanho (B) | SHA-256 (prefixo) | Gabarito / anuladas | Objetivas válidas |
| --- | --- | --- | ---: | ---: | --- | --- | ---: |
| **2019** | `poscomp-2019-exam` | **SBC direto** (`HTTP 200`, `2025/02/0518.002_Exame_POSCOMP_2019.pdf`) | 22 | 1.499.536 | `d6bac0dc…` | 70 itens, 5 alt. (A–E) | — |
| **2019** | `poscomp-2019-answer-key` | **SBC direto** (`HTTP 200`, `2024/07/Gabarito-2019.pdf`) | 2 | 131.145 | `eba00a52…` | Definitivo; **1 anulada (`Q28`)** | **69** |
| **2018** | `poscomp-2018-exam` | **SBC direto** (`HTTP 200`, `2025/02/0471.001_Exame_POSCOMP_2018.pdf`) | 26 | 1.817.122 | `f32d1458…` | 70 itens, 5 alt. (A–E) | — |
| **2018** | `poscomp-2018-answer-key` | **Espelho** (`amimaro/Provas-POSCOMP`, Edital SBC assinado em 18/10/2018) | 1 | 166.508 | `1338c880…` | Definitivo; **1 anulada (`Q63`)** | **69** |
| **2017** | `poscomp-2017-tipo1-exam` | **SBC direto** (`HTTP 200`, `2024/07/PROVA_POSCOMP_tipo1.pdf`) | 23 | 1.567.732 | `1be85035…` | 70 itens, 5 alt. (A–E) | — |
| **2017** | `poscomp-2017-tipo1-answer-key` | **SBC direto** (`HTTP 200`, `2024/07/Gabaritos_Definitivo_tipo1.pdf`) | 2 | 341.458 | `0bafe23b…` | Definitivo (`PSP 421 - TIPO 1`); **6 anuladas (`Q5, Q16, Q21, Q22, Q24, Q45`)** | **64** |

- **Total (`2017–2019`):** **202 objetivas válidas** (`210` originais − `8` anuladas).
- **Observação sobre `2017 Tipo 2`:** `poscomp-2017-tipo2-exam` (`b4dfacc3…`, 24 pp) existe apenas no espelho e é caderno permutado da mesma prova de 2017; **não deve ser importado como questões distintas**.

### 2.2 Diferenças medidas frente ao extrator atual (`POS-SRC1`)

Ensaio direto com `scripts/lib/poscomp-extraction.mjs` e `scripts/lib/question-extraction.mjs` sobre os 6 PDFs acima identificou **exatamente cinco ajustes técnicos** necessários para habilitar `2017–2019`:

1. **Cabeçalho de página (`scripts/lib/poscomp-extraction.mjs:47`):** `PAGE_HEADER` hoje aceita apenas `/^\d{3,4}_POSCOMP_NS/` (casa com `2018`: `471_POSCOMP_NS_16/8/2018…`). Em `2019` (`518_EXAME_POSCOMP_NS_15/8/2019…`) e `2017` (`421_EXAME POSCOMP_NS_22/8/2017…`) há o prefixo `EXAME_` ou `EXAME `. Ajuste: `/^\d{3,4}_(?:EXAME[_ ])?POSCOMP_NS/`.
2. **Rodapé de página (`scripts/lib/poscomp-extraction.mjs:48`):** `2017` imprime o número da página na mesma linha de `Execução: Fundatec` (`Execução: Fundatec   3`). Ajuste: `/^(?:Execução: Fundatec(?:\s+\d+)?|EXAME POSCOMP \d{4})$/`.
3. **Nome do 3º bloco e blueprint (`migrations/037` + `data/poscomp-sources.json`):** em `2017–2019` o terceiro bloco vem impresso como **`TECNOLOGIA DA COMPUTAÇÃO`** (preposição `DA`), ao contrário de `2022–2026` (`TECNOLOGIA DE COMPUTAÇÃO`). Como `poscompFormat()` recusa anos anteriores a `2022`, será preciso criar o blueprint `poscomp-computacao-2017-2019` (`yearFrom: 2017`, `yearTo: 2019`, `minutes: 240`, `questionCount: 70`, `optionCount: 5`, bloco 3 = `Tecnologia da Computação`) em uma migration futura e registrá-lo em `data/poscomp-sources.json`.
4. **Formato do gabarito de 2018 (`scripts/lib/poscomp-extraction.mjs:71-107`):** `parsePoscompAnswerKey()` já lê **`70/70`** (`definitive: true`) em `2019` e `2017 Tipo 1` sem alteração. Em `2018`, porém, o gabarito definitivo usa **pares de linhas horizontais** (uma linha de números `1 2 … 20` seguida da linha de letras `D A … A`, em 4 blocos `20+20+20+10`), retornando `0` respostas no parser atual — requer um fallback de leitura em pares de linhas.
5. **Falso cabeçalho no enunciado de `2017 Tipo 1` (`Q22`):** no dry-run, `2019` e `2018` segmentaram **`70/70` (`missing: []`, `unexpected: []`, `70/70` com todas as 5 alternativas `A–E`)**. Em `2017 Tipo 1`, o texto da Q22 (`"QUESTÃO 22 – A complexidade de tempo da questão 21 é:"`) contém `"questão 21"` em minúsculas, que gerou uma segunda ocorrência falsa de `Q21` (`segmented: 71`, `unexpected: ["Q21"]`). Exige exigir caixa alta ou separador (`–`/`-`) no cabeçalho de questão do POSCOMP em `segmentQuestions()`.

**Padrão visual conhecido (já tratado em `2022` e `2024`):** tanto `2019` (p. 3) quanto `2018` (p. 3) imprimem a matriz da `Q01` elevada acima da linha `QUESTÃO 01` no cabeçalho da seção `MATEMÁTICA` — exige conferência do recorte da `Q01` (ou override de topo) durante a extração.

**Ordem recomendada no pós-piloto POSCOMP:** começar por **`2019`** (`100%` SBC direto, `69` válidas, `70/70` limpos no dry-run) e **`2017 Tipo 1`** (`100%` SBC direto, `64` válidas), deixando **`2018`** (`69` válidas, gabarito só no espelho) para a rodada seguinte ou após eventual publicação do gabarito 2018 pela SBC.

---

## 3. Parte 2 — ENADE de outros cursos de Computação (`2008–2023` + `2026`)

Varredura direta das páginas oficiais `https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enade/provas-e-gabaritos/<ANO>` de `2005` a `2025`, excluindo Ciência da Computação (Bacharelado e Licenciatura, já inventariadas em `data/official-sources.json`).

### 3.1 Cobertura real no portal do Inep e no Edital nº 49/2026

Foram encontrados **5 cursos adicionais de Computação** no histórico oficial do ENADE (`2008–2023`), totalizando **19 combinações curso × edição** e **57 PDFs** (`19` provas, `19` gabaritos e `19` padrões de resposta). **Todos os 57 PDFs retornaram `HTTP 200 OK` por `HTTPS` em `download.inep.gov.br`** em `03/12/2026`.

- **Anos sem novos cursos de Computação no portal do Inep:** `2005` (caderno único de Computação já em `official-sources.json`), `2006`, `2007`, `2009`, `2010`, `2012`, `2013`, `2015`, `2016`, `2018`, `2020`, `2022`, `2025`. *(Em `2024`, a avaliação foi o ENADE das Licenciaturas, com página própria já catalogada em `official-sources.json`.)*
- **Cursos de Computação sem prova própria no ENADE (`2005–2026`):** **Engenharia de Software**, **Ciência de Dados**, **Segurança da Informação**, **Sistemas para Internet** e **Jogos Digitais** **não possuem prova oficial** nas páginas do Inep (`2005–2025`) nem figuram nas áreas avaliadas do **ENADE 2026** (conferido diretamente na [Republicação do Edital Inep nº 49/2026](https://download.inep.gov.br/enamed/republicacao_do_Edital_n_49_de_2026.pdf), DOU nº 149 de `10/08/2026`, SHA-256 `0aeda6e7…`, itens `2.1.3` e `2.1.4`).
- **ENADE 2026 (aplicado em `29/11/2026`, Edital nº 49/2026):** **todos os 5 cursos abaixo foram aplicados em 2026** (além de Ciência da Computação Bacharelado nº `29` e Licenciatura/PND nº `18`). Pelos itens XVI e XXVI do Anexo IV do edital, os cadernos e gabaritos preliminares estão previstos **até `11/12/2026`** e os definitivos **até `30/04/2027`**.

| Curso (Área de Avaliação Inep) | Modalidade | Código CINE (Edital 49/2026) | Edições com caderno próprio no Inep (`2008–2023`) | Cadernos compartilhados já em `official-sources.json` | Aplicado em `2026`? | Total PDFs (`2008–2023`) |
| --- | --- | --- | --- | --- | --- | ---: |
| **Sistemas de Informação** | Bacharelado | `0613S01` | `2021`, `2017`, `2014` (`3`) | `2005`, `2008`, `2011` (blocos de SI no caderno de Computação) | Sim (item `2.1.3` nº `28`) | 9 |
| **Tecnologia em Análise e Desenvolvimento de Sistemas (ADS)** | CST | `0613S01` | `2021`, `2017`, `2014`, `2011`, `2008` (`5`) | — | Sim (item `2.1.4` nº `37`) | 15 |
| **Engenharia de Computação** | Bacharelado | `0714E04` | `2023`, `2019`, `2017`, `2014` (`4`) | `2005`, `2008`, `2011` (blocos de EC no caderno de Computação) | Sim (item `2.1.3` nº `31`) | 12 |
| **Tecnologia em Redes de Computadores** | CST | `0612R01` | `2021`, `2017`, `2014`, `2011`, `2008` (`5`) | — | Sim (item `2.1.4` nº `40`) | 15 |
| **Tecnologia em Gestão da Tecnologia da Informação (GTI)** | CST | `0612G01` | `2021`, `2017` (`2`) | — | Sim (item `2.1.4` nº `38`) | 6 |
| **Total** | — | — | **19 combinações curso × edição** | — | **5/5 cursos** | **57** |

> [!TIP]
> As páginas do Inep de `2008–2019` ainda listam alguns links com esquema `http://`, mas a verificação direta por `curl.exe -sI` confirmou que **todos os 57 PDFs respondem `HTTP 200 OK` diretamente em `https://download.inep.gov.br/...`**, todos dentro dos 4 prefixos já autorizados na tabela `exam_family` (`migrations/035_multi_exam.sql:25-30`) e em `scripts/download-sources.mjs:24-28`.

### 3.2 Matriz completa de URLs verificadas (`57/57` HTTPS `HTTP 200 OK` em `03/12/2026`)

#### 3.2.1 Sistemas de Informação (Bacharelado) — 3 edições / 9 PDFs

| Ano | Tipo | Tamanho (B) | URL oficial verificada (HTTPS, HTTP 200) |
| --- | --- | ---: | --- |
| 2021 | Prova | 6.921.221 | `https://download.inep.gov.br/enade/provas_e_gabaritos/2021_PV_bacharelado_sistema_informacao.pdf` |
| 2021 | Gabarito | 522.400 | `https://download.inep.gov.br/enade/provas_e_gabaritos/2021_GB_bacharelado_sistema_informacao.pdf` |
| 2021 | Padrão | 2.371.401 | `https://download.inep.gov.br/enade/padrao_resposta/2021_bacharelado_sistema_de_informacao.pdf` |
| 2017 | Prova | 1.229.756 | `https://download.inep.gov.br/educacao_superior/enade/provas/2017/40_SIS_INFORMACAO_BAIXA.pdf` |
| 2017 | Gabarito | 216.878 | `https://download.inep.gov.br/educacao_superior/enade/gabaritos/2017/40_Sistemas_de_Informacao.pdf` |
| 2017 | Padrão | 820.190 | `https://download.inep.gov.br/educacao_superior/enade/padrao_resposta/2017/Pad_Resp_Sistemas_de_Informacao.pdf` |
| 2014 | Prova | 1.064.138 | `https://download.inep.gov.br/educacao_superior/enade/provas/2014/39_sistemas_informacao.pdf` |
| 2014 | Gabarito | 193.450 | `https://download.inep.gov.br/educacao_superior/enade/gabaritos/2014/39_gab_sistemas_informacao.pdf` |
| 2014 | Padrão | 699.875 | `https://download.inep.gov.br/educacao_superior/enade/padrao_resposta/2014/padrao_resposta_sistemas_informacao.pdf` |

#### 3.2.2 Tecnologia em Análise e Desenvolvimento de Sistemas (ADS, CST) — 5 edições / 15 PDFs

| Ano | Tipo | Tamanho (B) | URL oficial verificada (HTTPS, HTTP 200) |
| --- | --- | ---: | --- |
| 2021 | Prova | 8.557.655 | `https://download.inep.gov.br/enade/provas_e_gabaritos/2021_PV_tecnologia_analise_desenvolvimento_sistemas.pdf` |
| 2021 | Gabarito | 522.015 | `https://download.inep.gov.br/enade/provas_e_gabaritos/2021_GB_tecnologia_analise_desenvolvimento_sistemas.pdf` |
| 2021 | Padrão | 1.522.253 | `https://download.inep.gov.br/enade/padrao_resposta/2021_tecnologia_em_analise_e_desenvolvimento_de_sistemas.pdf` |
| 2017 | Prova | 1.297.145 | `https://download.inep.gov.br/educacao_superior/enade/provas/2017/41_TEC_ANA_DES_SIS_BAIXA.pdf` |
| 2017 | Gabarito | 216.933 | `https://download.inep.gov.br/educacao_superior/enade/gabaritos/2017/41_CST_Analise_e_Desenvolvimento_de_Sistemas.pdf` |
| 2017 | Padrão | 1.077.360 | `https://download.inep.gov.br/educacao_superior/enade/padrao_resposta/2017/Pad_Resp_CST_em_Analise_e_Desenvolvimento_de_Sistemas.pdf` |
| 2014 | Prova | 1.523.024 | `https://download.inep.gov.br/educacao_superior/enade/provas/2014/40_tecnologia_analise_desenv_sistemas.pdf` |
| 2014 | Gabarito | 193.508 | `https://download.inep.gov.br/educacao_superior/enade/gabaritos/2014/40_gab_tecnologia_analise_desenv_sistemas.pdf` |
| 2014 | Padrão | 527.442 | `https://download.inep.gov.br/educacao_superior/enade/padrao_resposta/2014/padrao_resposta_tecnologia_analise_desenv_sistemas.pdf` |
| 2011 | Prova | 1.149.582 | `https://download.inep.gov.br/educacao_superior/enade/provas/2011/ANALISE_E_DESENVOLVIMENTO_DE_SISTEMAS.pdf` |
| 2011 | Gabarito | 24.226 | `https://download.inep.gov.br/educacao_superior/enade/gabaritos/2011/Enade2011_Gab_Def_Tec_Analise_Des_Sistemas.pdf` |
| 2011 | Padrão | 141.923 | `https://download.inep.gov.br/educacao_superior/enade/padrao_resposta/2011/TECNOLOGIA_EM_ANALISE_DESENVOLVIMENTO_SISTEMAS.pdf` |
| 2008 | Prova | 1.004.456 | `https://download.inep.gov.br/download/Enade2008_RNP/TECNOLOGIA_DESENVOLVIMENTO_SISTEMAS.pdf` |
| 2008 | Gabarito | 10.246 | `https://download.inep.gov.br/download/Enade2008_RNP/GABARITO_TECNOLOGIA_EM_ANALISE_DESENVOLVIMENTO_SISTEMAS.pdf` |
| 2008 | Padrão | 43.206 | `https://download.inep.gov.br/download/Enade2008_RNP/PADRAO_DE_RESPOSTA_DE_TECNOLOGIA_EM_ANALISE_DESENVOLVIMENTO_SISTEMAS.pdf` |

#### 3.2.3 Engenharia de Computação (Bacharelado) — 4 edições / 12 PDFs

| Ano | Tipo | Tamanho (B) | URL oficial verificada (HTTPS, HTTP 200) |
| --- | --- | ---: | --- |
| 2023 | Prova | **10.268.386** (`9,79 MiB`) | `https://download.inep.gov.br/enade/provas_e_gabaritos/2023_PV_engenharia_da_computacao.pdf` |
| 2023 | Gabarito | 181.724 | `https://download.inep.gov.br/enade/provas_e_gabaritos/2023_GB_engenharia_da_computacao.pdf` |
| 2023 | Padrão | 395.170 | `https://download.inep.gov.br/enade/padrao_resposta/2023_engenharia_da_computacao.pdf` |
| 2019 | Prova | 3.093.347 | `https://download.inep.gov.br/educacao_superior/enade/provas/2019/ENGENHARIA_COMPUTACAO.pdf` |
| 2019 | Gabarito | 95.039 | `https://download.inep.gov.br/educacao_superior/enade/gabaritos/2019/engenharia_de_computacao.pdf` |
| 2019 | Padrão | 709.178 | `https://download.inep.gov.br/educacao_superior/enade/padrao_resposta/2019/engenharia_de_computacao.pdf` |
| 2017 | Prova | 1.268.083 | `https://download.inep.gov.br/educacao_superior/enade/provas/2017/13_ENG_COM_BACHAREL_BAIXA.pdf` |
| 2017 | Gabarito | 216.884 | `https://download.inep.gov.br/educacao_superior/enade/gabaritos/2017/13_Engenharia_de_Computacao.pdf` |
| 2017 | Padrão | 902.328 | `https://download.inep.gov.br/educacao_superior/enade/padrao_resposta/2017/Pad_Resp_Engenharia_de_Computacao.pdf` |
| 2014 | Prova | 1.175.686 | `https://download.inep.gov.br/educacao_superior/enade/provas/2014/14_engenharia_computacao.pdf` |
| 2014 | Gabarito | 193.578 | `https://download.inep.gov.br/educacao_superior/enade/gabaritos/2014/14_gab_engenharia_computacao.pdf` |
| 2014 | Padrão | 686.832 | `https://download.inep.gov.br/educacao_superior/enade/padrao_resposta/2014/padrao_resposta_engenharia_computacao.pdf` |

#### 3.2.4 Tecnologia em Redes de Computadores (CST) — 5 edições / 15 PDFs

| Ano | Tipo | Tamanho (B) | URL oficial verificada (HTTPS, HTTP 200) |
| --- | --- | ---: | --- |
| 2021 | Prova | 8.318.597 | `https://download.inep.gov.br/enade/provas_e_gabaritos/2021_PV_tecnologia_redes_computadores.pdf` |
| 2021 | Gabarito | 523.151 | `https://download.inep.gov.br/enade/provas_e_gabaritos/2021_GB_tecnologia_redes_computadores.pdf` |
| 2021 | Padrão | 1.467.918 | `https://download.inep.gov.br/enade/padrao_resposta/2021_tecnologia_em_redes_de_computadores.pdf` |
| 2017 | Prova | 1.290.835 | `https://download.inep.gov.br/educacao_superior/enade/provas/2017/44_TEC_RED_COM_BAIXA.pdf` |
| 2017 | Gabarito | 216.667 | `https://download.inep.gov.br/educacao_superior/enade/gabaritos/2017/44_CST_em_Redes_de_Computadores.pdf` |
| 2017 | Padrão | 792.896 | `https://download.inep.gov.br/educacao_superior/enade/padrao_resposta/2017/Pad_Resp_CST_em_Redes_de_Computadores.pdf` |
| 2014 | Prova | 1.429.387 | `https://download.inep.gov.br/educacao_superior/enade/provas/2014/43_tecnologia_redes_computadores.pdf` |
| 2014 | Gabarito | 193.244 | `https://download.inep.gov.br/educacao_superior/enade/gabaritos/2014/43_gab_tecnologia_redes_computadores.pdf` |
| 2014 | Padrão | 775.563 | `https://download.inep.gov.br/educacao_superior/enade/padrao_resposta/2014/padrao_resposta_tecnologia_em_redes_computadores.pdf` |
| 2011 | Prova | 1.436.447 | `https://download.inep.gov.br/educacao_superior/enade/provas/2011/TECNOLOGIA_EM_REDES_DE_COMPUTADORES.pdf` |
| 2011 | Gabarito | 24.218 | `https://download.inep.gov.br/educacao_superior/enade/gabaritos/2011/Enade2011_Gab_Def_Tec_Redes_Computadores.pdf` |
| 2011 | Padrão | 124.398 | `https://download.inep.gov.br/educacao_superior/enade/padrao_resposta/2011/TECNOLOGIA_EM_REDES_COMPUTADORES.pdf` |
| 2008 | Prova | **10.500.957** (`10,01 MiB`, **acima de 10 MiB**) | `https://download.inep.gov.br/download/Enade2008_RNP/TECNOLOGIA_REDES_COMPUTADORES.pdf` |
| 2008 | Gabarito | 10.200 | `https://download.inep.gov.br/download/Enade2008_RNP/GABARITO_TECNOLOGIA_EM_REDES_DE_COMPUTADORES.pdf` |
| 2008 | Padrão | 110.397 | `https://download.inep.gov.br/download/Enade2008_RNP/PADRAO_DE_RESPOSTA_DE_TECNOLOGIA_EM_REDES_COMPUTADORES.pdf` |

#### 3.2.5 Tecnologia em Gestão da Tecnologia da Informação (GTI, CST) — 2 edições / 6 PDFs

| Ano | Tipo | Tamanho (B) | URL oficial verificada (HTTPS, HTTP 200) |
| --- | --- | ---: | --- |
| 2021 | Prova | 7.265.578 | `https://download.inep.gov.br/enade/provas_e_gabaritos/2021_PV_tecnologia_gestao_tecnologia_informacao.pdf` |
| 2021 | Gabarito | 522.069 | `https://download.inep.gov.br/enade/provas_e_gabaritos/2021_GB_tecnologia_gestao_tecnologia_informacao.pdf` |
| 2021 | Padrão | 772.555 | `https://download.inep.gov.br/enade/padrao_resposta/2021_tecnologia_gestao_tecnologia_informacao.pdf` |
| 2017 | Prova | 1.316.180 | `https://download.inep.gov.br/educacao_superior/enade/provas/2017/43_TEC_GES_TEC_INF_BAIXA.pdf` |
| 2017 | Gabarito | 217.008 | `https://download.inep.gov.br/educacao_superior/enade/gabaritos/2017/43_CST_em_Gestao_da_Tecnologia_da_Informacao.pdf` |
| 2017 | Padrão | 791.025 | `https://download.inep.gov.br/educacao_superior/enade/padrao_resposta/2017/Pad_Resp_CST_em_Gestao_da_Tecnologia_da_Informacao.pdf` |

---

### 3.3 Ensaio técnico nos PDFs piloto (`2021` e `2023`) + `2008 Redes`

Baixamos localmente (em `.local/enade-comp-probe/`, fora do Git) as provas e gabaritos das **5 edições mais recentes** (`2021 SI`, `2021 ADS`, `2021 Redes`, `2021 GTI` e `2023 Engenharia de Computação`) além de `2008 Redes`, e executamos `pdfinfo`, `pdftotext`, `parseAnswerKey()`, `segmentQuestions()`, `classify()` e `completeness()` de `scripts/lib/question-extraction.mjs`:

| Edição piloto | Páginas | SHA-256 prova / gabarito | Estrutura real | Gabarito (`parseAnswerKey`) | Segmentação (`segmentQuestions`) | 5 alt. (A–E) | Anuladas | `rascunho` / `revisao-manual` |
| --- | ---: | --- | --- | --- | --- | ---: | --- | ---: |
| **2021 SI** | 40 | `13d81a46…` / `aba7bbc1…` | `35` obj (`Q1–Q8` FG + `Q9–Q35` CE) + `5` disc | `40/40`, definitivo | `40/40` (`0` falt., `0` inesp.) | `35/35` | `Q33` | `19` / `15` |
| **2021 ADS** | 48 | `2f00d0e4…` / `248bd4dd…` | `35` obj (`Q1–Q8` FG + `Q9–Q35` CE) + `5` disc | `40/40`, definitivo | `40/40` (`0` falt., `0` inesp.) | `35/35` | `0` | `20` / `15` |
| **2021 Redes** | 40 | `285a80b6…` / `d862a507…` | `35` obj (`Q1–Q8` FG + `Q9–Q35` CE) + `5` disc | `40/40`, definitivo | `40/40` (`0` falt., `0` inesp.) | `35/35` | `0` | `17` / `18` |
| **2021 GTI** | 40 | `07821239…` / `9e2c73a5…` | `35` obj (`Q1–Q8` FG + `Q9–Q35` CE) + `5` disc | `40/40`, definitivo | `40/40` (`0` falt., `0` inesp.) | `35/35` | `0` | `28` / `7` |
| **2023 Eng. Comp.** | 40 | `e9939d22…` / `617675ef…` | **`38` obj (`Q1–Q9` FG + `Q10–Q38` CE) + `2` disc (`D1`, `D2`)** | `40/40`, definitivo | `40/40` (`0` falt., `0` inesp.) | `38/38` | `0` | `16` / `22` |

#### Achados críticos do ensaio

1. **Qualidade de texto (zero OCR necessário nos pilotos):** todas as 5 provas recentes e `2008 Redes` (`47f078eb…`, `20 pp`, `1.920` chars/pág.) têm camada de texto português nativa limpa (`2.194`–`2.677` acentos por prova, `0`–`8` caracteres suspeitos em `76k`–`91k` caracteres). O marcador circular `BundesbahnPiStd-1` é reconhecido pela geometria em `2021` e `2023` sem precisar de `--ocr` nem `--repair-calibri` nos cabeçalhos/alternativas.
2. **Sobreposição medida em `2021` (Formação Geral vs Componente Específico):**
   - **Formação Geral (`Q1–Q8` e `D1–D2`):** **100% compartilhada** entre `CC`, `SI`, `ADS`, `Redes` e `GTI` — todas apresentam o mesmo gabarito (`Q1:E, Q2:C, Q3:B, Q4:B, Q5:A, Q6:A, Q7:C, Q8:D`) e os mesmos enunciados (ex.: `Q01` *"A chance de uma criança de baixa renda…"*), que **já estão publicados** em `enade-2021-bacharelado-exam`.
   - **Componente Específico (`Q9–Q35`):** **0 questões repetidas** entre `CC`, `SI`, `ADS`, `Redes` e `GTI`. Só a safra de `2021` desses 4 cursos adiciona **`107` objetivas técnicas inéditas válidas** (`26` SI + `27` ADS + `27` Redes + `27` GTI) e **`12` discursivas técnicas inéditas**.
3. **Mudança de estrutura no ENADE `2023` (`Engenharia de Computação`):**
   - O ENADE `2023` passou de `35 objetivas + 5 discursivas` para **`38 objetivas + 2 discursivas`** (`D1` e `Q1–Q9` em Formação Geral; `D2` e `Q10–Q38` no Componente Específico).
   - `parseAnswerKey()` já interpreta o gabarito `40/40` (`definitive: true`), mas `scripts/extract-questions.mjs` (`historicalFormat()`, linhas 112–114) hoje termina em `doc.year <= 2021`. Para extrair `2023`, será necessário adicionar o caso `doc.year === 2023` (`generalObjectiveThrough: 9`, `generalDiscursiveThrough: 1`, `expectedDiscursive: ["D1", "D2"]`, `lastObjective: 38`).
   - **Triagem temática de `2023 Eng. Comp.` (`Q10–Q38`):** `~22` de `29` objetivas específicas são diretamente de núcleo de Computação (redes/OSPF/enfileiramento/TCP-UDP `Q11, Q34, Q35`; relações de equivalência/grafos/DP/vetores dinâmicos/listas `Q12, Q14, Q17, Q18, Q32`; SO/memória/paginação/virtualização `Q15, Q27, Q28`; banco de dados relacional `Q22`; arquitetura/sistemas digitais/compilação/desempenho `Q19, Q25, Q26, Q30, Q36`; nuvem/IoT/segurança/sistemas distribuídos `Q20, Q21, Q37, Q38`), enquanto `~7` tratam de circuitos elétricos, filtros analógicos, sinais contínuos, controle automático e embarcados (`Q10, Q13, Q16, Q23, Q24, Q29, Q31, Q33`).
4. **Teto rígido de `10 MiB` (`10.485.760 B`) no downloader e no PostgreSQL:**
   - `scripts/lib/source-download.mjs:4` (`MAX_PDF_BYTES = 10 * 1024 * 1024`) **e** `migrations/005_official_sources.sql:10` (`CHECK (byte_size BETWEEN 5 AND 10485760)`) impõem o teto exato de `10 MiB`.
   - `2008 Tecnologia em Redes de Computadores` (`TECNOLOGIA_REDES_COMPUTADORES.pdf`) mede **`10.500.957 B`** (`+15.197 B` acima do teto) e **seria rejeitado** sem uma migration que eleve o limite (ex.: `15 MiB`) + atualização de `MAX_PDF_BYTES`.
   - `2023 Engenharia de Computação` (`10.268.386 B`) cabe abaixo do teto (`217 KiB` de margem); todos os outros `55` PDFs ficam abaixo de `8,16 MiB`.

---

## 4. Acoplamentos arquiteturais a resolver antes da 1ª publicação da Onda 2

A conferência direta das migrations `005`, `035`, `036` e `037` e dos módulos da API mostrou **quatro decisões/ajustes obrigatórios** antes de publicar qualquer questão de outro curso de Computação:

1. **Título da questão oficial (`apps/api/src/exam-families.ts:88-96`):** hoje `officialQuestionTitle()` só acrescenta qualificador para `modality === "LICENCIATURA"` (`"ENADE 2021 · Questão 9"`). Sem incluir o nome do curso quando `area` não for Ciência da Computação (ex.: `"ENADE 2021 · Sistemas de Informação · Questão 9"`), questões de `SI`, `ADS`, `Redes` e `GTI` ficariam visualmente indistinguíveis das de Ciência da Computação — violando [CONTENT-EXPANSION-PLAN §7](CONTENT-EXPANSION-PLAN.md#7-integridade-e-seleção-para-estudo).
2. **Modelagem de curso e trilha (`migrations/036_exam_tracks.sql` / [ADR-018](ADR-018-tracks-courses-areas.md)):** hoje `exam_course` tem apenas `computacao`, que é dono das 17 áreas técnicas em `question_area` (`Algoritmos`, `Banco de dados`, `Redes`, `Engenharia de software`, etc.). Antes de importar `SI`/`ADS`/`Eng. Comp.`/`Redes`/`GTI`, decidir formalmente em adendo ao ADR-018 entre:
   - **Opção A (cursos/trilhas próprios com áreas compartilhadas):** cadastrar `sistemas-de-informacao`, `ads`, `engenharia-computacao`, `redes-de-computadores` e `gti` em `exam_course`/`exam_track` (`/enade/sistemas-de-informacao`, `/enade/ads`, etc.) e permitir que cursos de Computação compartilhem o vocabulário técnico de `question_area` (desacoplando a posse 1:1 de `question_area.course_slug`); ou
   - **Opção B (mesmo `course_slug = 'computacao'` com distinção por `source_document.area`):** manter as 17 áreas compartilhadas na trilha `/enade/computacao` e expor `source_document.area` + cobertura da edição (`completa` vs `parcial`) nos cartões, nos filtros do banco e em `edition-exam.ts`, mantendo `enade-format.ts` (simulado 2026 de Ciência da Computação) filtrado explicitamente por curso.
3. **Deduplicação de Formação Geral (`Q1–Q8` de 2021):** como `exam_occurrence` ficou adiada para a Fase 2 do [ADR-017](ADR-017-multi-exam-architecture.md), decidir se o piloto da Onda 2 importa apenas o **Componente Específico (`Q9–Q35`, edição parcial marcada como tal)** — maximizando ganho nas lacunas **A** (`Banco de dados`, `Programação`, `Algoritmos`, `Engenharia de software`) sem duplicar FG — ou se importa a prova completa de cada curso anotando a equivalência de FG no contador editorial.
4. **Suporte a `2023` (e depois `2026`) no extrator:** adicionar o formato `2023` (`38` objetivas + `2` discursivas) em `scripts/extract-questions.mjs` (`historicalFormat`) antes de processar `2023 Engenharia de Computação`.

---

## 5. Sequência recomendada de execução (sem conflito com o piloto POSCOMP)

1. **Fechar piloto POSCOMP `2022–2026` e publicar (`POS-IMP1`, após salvaguardas do ADR-017):** prioridade máxima já aprovada por Gabriel (D23).
2. **POSCOMP histórico `2017–2019` (`+202` válidas):** menor custo marginal de engenharia (5 ajustes pontuais em `poscomp-extraction.mjs` / `segmentQuestions` + migration de blueprint `poscomp-computacao-2017-2019`), começando por **`2019`** (`69`) e **`2017 Tipo 1`** (`64`), ambas `100%` SBC direto.
3. **Piloto Onda 2 — ENADE Computação (`2021 SI` + `2021 ADS`, `+53` objetivas técnicas inéditas):** cobre diretamente as maiores lacunas **A** do [CONTENT-EXPANSION-PLAN §3](CONTENT-EXPANSION-PLAN.md#3-matérias-e-temas-prioritários) (`Banco de dados`, `Programação`, `Engenharia de software`), com `40/40` já validados no dry-run, `0` sobreposição técnica com CC e ambas abaixo de `8,56 MiB`. Depende apenas da decisão de modelagem (§4 itens 1–3).
4. **Segunda leva Onda 2 — `2023 Engenharia de Computação` (`+29` específicas, `~22` núcleo CS) + `2021 Redes` (`+27`) + `2021 GTI` (`+27`):** após adicionar `historicalFormat(2023)`.
5. **ENADE `2026` oficial (todos os 6 cursos de Computação):** acompanhar a divulgação do Inep prevista até `11/12/2026` (preliminar) e `30/04/2027` (definitivo).
