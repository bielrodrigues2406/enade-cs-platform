# Inventário oficial do POSCOMP (`POS-INV1`, 2002–2026)

Data da coleta e inspeção direta dos PDFs: **02/12/2026**.  
Catálogo estruturado com hashes SHA-256 completos: [`data/poscomp-sources.json`](../data/poscomp-sources.json).  
Responde à frente `POS-INV1` ([WORKBOARD.md](WORKBOARD.md)) e às confirmações pendentes da migration `035` ([ADR-017](ADR-017-multi-exam-architecture.md)).

## 1. Resumo executivo

- **25 anos civis auditados (2002–2026):** **23 edições aplicadas** (`2002–2019` e `2022–2026`) e **2 anos sem prova** (`2020`, cancelado pelo *Edital nº 05/2020*, e `2021`, cancelado pela pandemia conforme `sbc.org.br/poscomp/`).
- **Piloto 2022–2026:** **350 itens** (5 edições × 70 questões), sendo **343 objetivas válidas** e **7 anuladas** (`2022: Q40`; `2023: Q17`; `2024: Q02, Q17`; `2025: Q13`; `2026: Q09, Q25`).
- **Descoberta crítica que exige ajuste na migration `035` (via futura migration `037`):**
  - **POSCOMP 2022–2025:** `70` questões, **5 alternativas (`A–E`)**, `240 min` (4 h).
  - **POSCOMP 2026:** mudou para **4 alternativas (`A–D`)**, mantendo `70` questões e `240 min` (confirmado no *Edital de Abertura nº 001/2026*, item 5.2, p. 9, no caderno real `caderno_2026.pdf` e no gabarito definitivo `gabarito_2026.pdf`).
  - **Nome oficial do 3º bloco (2022–2026):** os editais e os cinco cadernos usam **`Tecnologia de Computação`** (com *de*, não *da*).
- **Hosts e limites de arquivo:**
  - Todos os PDFs hospedados pela SBC estão em `https://www.sbc.org.br/wp-content/uploads/...pdf` (URL limpa sem query string — compatível com o prefixo da migration `035`).
  - O portal da Fundatec (`fundatec.org.br/portal/concursos/...`) retornou HTTP `202` sem corpo (proteção anti-bot); não foi contornado.
  - **Todos os 51 PDFs catalogados ficam abaixo do teto de 10 MiB (`10.485.760 B`).** O maior arquivo do piloto é `caderno_2025.pdf` (`1,54 MiB`); o maior do acervo histórico é `caderno_2014.pdf` desmarcado no espelho (`9,64 MB` / `9,19 MiB`).
- **Verificação cruzada SBC × espelho (`amimaro/Provas-POSCOMP@d054d157`):**
  - `2024` (prova e gabarito definitivo) e `2023` (prova) têm **SHA-256 idêntico byte a byte** entre `www.sbc.org.br` e o espelho.
  - Em contrapartida, a SBC possui **links quebrados (HTTP 404)** para provas antigas listadas em `documentosinstitucionais` (`2022`, `2016`, `2015`) e ainda não espelhou os cadernos/gabaritos de `2025` e `2026` nem o gabarito de `2023`.

---

## 2. Leitura direta dos Editais 001/2024, 001/2025 e 001/2026

Os três PDFs oficiais baixados de `www.sbc.org.br` foram lidos integralmente via `pdftotext` (encerrando a pendência de "cláusulas ainda não lidas nos PDFs" registrada no ADR-017):

| Edital | Arquivo oficial (`www.sbc.org.br`) | SHA-256 (prefixo) | Cláusulas confirmadas no PDF |
| --- | --- | --- | --- |
| **001/2024** (19 pp, 614 KB) | `2024/07/905-Edital-de-Abertura-POSCOMP-Vers-o-Final-1.pdf` | `bd29cfc66a4c` | Preâmbulo: SBC como *Instituição de Direito Privado*; item `1.1.2`: FUNDATEC elabora/aplica; `5.2`: **5 alternativas (A–E)**; `5.3`: 20 Matemática + 30 Fundamentos da Computação + 20 Tecnologia de Computação = 70; `5.7.5`: 4 h; `7.9.1`: anulação reverte ponto sem alterar o total de 70. **Nenhuma cláusula de copyright/proibição de reprodução de questões.** |
| **001/2025** (21 pp, 540 KB) | `2025/05/972-Edital-de-Abertura-POSCOMP-2025.pdf` | `9896f4df3fa2` | Mesma estrutura (`5.2`: **5 alternativas A–E**; `5.3`: 20/30/20 = 70; `5.7.10`: 4 h; `7.9.1`: anulação). A palavra `reprodução` aparece exclusivamente na cláusula de tratamento de dados pessoais da **LGPD** (Lei nº 13.709/2018). **Sem cláusula autoral sobre questões.** |
| **001/2026** (21 pp, 594 KB) | `2026/04/edital_abertura_POSCOMP_2026.pdf` | `e87b127e40a1` | Item `5.2` (p. 9): **4 alternativas (A, B, C, D)**; `5.3`: 20 Matemática + 30 Fundamentos da Computação + 20 Tecnologia de Computação = 70; `5.7.10`: 4 h; `7.9.1`: anulação. A palavra `reprodução` aparece apenas na cláusula da LGPD. **Sem cláusula autoral sobre questões.** |
| **05/2020** (1 pp, 178 KB) | `2024/07/Edital_05-2020-Cancelamento_do_Exame.pdf` | `3a47a4f39902` | Cancela formalmente o POSCOMP 2020 devido à pandemia de COVID-19 e estabelece devolução da taxa. |

> **Lembrete de salvaguarda (ADR-017):** ausência de proibição no edital não equivale a licença aberta explícita. Continuam obrigatórias todas as cinco salvaguardas definidas no ADR-017 antes de habilitar `POSCOMP` em produção (`EXAM_FAMILIES`, acesso 100% gratuito sem patrocínio nas páginas oficiais, crédito SBC/Fundatec com link, aviso de projeto independente e canal de retirada).

---

## 3. Ajuste necessário na Migration `035` (para futura Migration `037`)

> **Aplicado na migration `037`** (`MULTI-2`, PR #75, 03/12): a faixa única saiu e as duas abaixo entraram com os blocos conferidos. `tests/exam-families.test.ts` compara o banco com `data/poscomp-sources.json`.

A migration `035` semeou uma única faixa `poscomp-computacao-2022-2026` com `option_count = 5`. A inspeção dos PDFs prova que ela precisa ser dividida em duas faixas:

| Blueprint | Anos | Tempo | Objetivas | Alternativas | Blocos confirmados nos cadernos e editais |
| --- | --- | --- | --- | --- | --- |
| `poscomp-computacao-2022-2025` | 2022–2025 | 240 min | 70 | **5 (A–E)** | `Matemática` (1–20), `Fundamentos da Computação` (21–50), `Tecnologia de Computação` (51–70) |
| `poscomp-computacao-2026` | 2026–2100 | 240 min | 70 | **4 (A–D)** | `Matemática` (1–20), `Fundamentos da Computação` (21–50), `Tecnologia de Computação` (51–70) |

---

## 4. Piloto 2022–2026 — situação detalhada

| Ano | Prova | Gabarito definitivo | Alt. | Anuladas | Válidas | Prontidão p/ importação |
| --- | --- | --- | --- | --- | --- | --- |
| **2024** | `sbc.org.br` HTTP 200 (`d0f8a4b2`, 19 pp, 1,10 MB) — **SHA-256 = espelho** | `sbc.org.br` HTTP 200 (`bf7ffdc3`, 1 pp, 47 KB) — **SHA-256 = espelho** | 5 (A–E) | `Q02, Q17` | 68 | **Pronta hoje com 100% URLs oficiais SBC** (primeira prova recomendada para validar PR 3) |
| **2023** | `sbc.org.br` HTTP 200 (`f276fae4`, 20 pp, 1,30 MB) — **SHA-256 = espelho** | Apenas espelho (`d772dafc`, 2 pp, 207 KB, Fundatec) | 5 (A–E) | `Q17` | 69 | Prova oficial OK; gabarito requer espelho ou aguardar upload da SBC |
| **2022** | URL listada na SBC retorna **HTTP 404**; disponível no espelho (`e445ac0b`, 20 pp, 1,37 MB) | `sbc.org.br` HTTP 200 (`44dcb653`, 2 pp, 230 KB — inclui subcomponente por questão!) | 5 (A–E) | `Q40` | 69 | **Pronta hoje via `officialUrl` (404) + `MIRROR` para prova e `DIRECT` para gabarito** |
| **2025** | Ainda ausente na SBC; espelho (`82da1e56`, 20 pp, 1,54 MB) | Ainda ausente na SBC; espelho (`d3a16913`, 1 pp, 160 KB — **imagem sem texto!**) | 5 (A–E) | `Q13` | 69 | Gabarito é PDF rasterizado (`pdftotext` = 1 byte); exige OCR/leitura visual |
| **2026** | Ainda ausente na SBC; espelho (`2ad9659e`, 20 pp, 934 KB) | Ainda ausente na SBC; espelho (`d8b54e87`, 1 pp, 588 KB, `ANEXO II`) | **4 (A–D)** | `Q09, Q25` | 68 | Migration `037` aplicada (`option_count = 4`); falta a decisão sobre `officialUrl` pendente na SBC |

---

## 5. Especificação técnica para o extrator e parser de gabarito (PR 3)

> **Implementado no `POS-SRC1`** (03/12): `scripts/lib/poscomp-extraction.mjs` traz o formato do POSCOMP para `extract-questions.mjs`, e `--catalog poscomp` liga o catálogo ao downloader e ao importador de fontes ([OFFICIAL-SOURCES](OFFICIAL-SOURCES.md#poscomp-sbc)). As correções que os cadernos reais pediram e o resultado por edição estão em [5.1](#51-validação-nos-cadernos-reais-pos-src1-0312).

Achados diretos nos PDFs reais 2022–2026 (com edição e página conferidas em cada padrão) para evitar retrabalho na adaptação de `scripts/extract-questions.mjs` e `scripts/download-sources.mjs`:

1. **Cabeçalhos e rodapés de ruído (`POSCOMP` 2022–2026):**
   - Topo de página: `^\d{3,4}_POSCOMP_NS` (conferido em **2022 p. 3–20** sem `_DM`: `675_POSCOMP_NS_6/9/202211:41:36`; e em **2024 p. 2–19** com `_DM`: `905_POSCOMP_NS_DM 6/9/202410:37:32`), acompanhado de timestamp à direita e encostado na primeira linha de conteúdo.
   - Rodapé em duas linhas, sem número de página: `Execução: Fundatec` e `EXAME POSCOMP AAAA` abaixo de fio horizontal (conferido em **2022 p. 3–20** e **2024 p. 2–19**).
   - Faixas cinzas atrás dos títulos de bloco (`MATEMÁTICA`, `FUNDAMENTOS DA COMPUTAÇÃO`, `TECNOLOGIA DE COMPUTAÇÃO`), conferidas em **2022 pp. 3, 7 e 15** e **2024 pp. 2, 6 e 14**.
2. **Cabeçalhos de questão, alternativas e armadilhas de recorte:**
   - Questões seguem `QUESTÃO 01 –` até `QUESTÃO 70 –` (com zero à esquerda de 01 a 09), conferido em **2022 p. 3–20** e **2024 p. 2–19**.
   - Alternativas começam no início da linha com `A)`–`E)` (conferido em **2022 p. 3–20** e **2024 p. 2–19**; `A)`–`D)` em **2026**, conforme Edital 001/2026 item 5.2 p. 9 e `caderno_2026.pdf`).
   - Fio separador horizontal entre questões (conferido em **2024 p. 2–19** e **2022 p. 3–20**).
   - Fórmulas elevadas acima da linha do cabeçalho: conferido em **2024 p. 3** (`Q08` fração e `Q09` integral definida).
   - Enunciado compartilhado separado por fio horizontal: conferido em **2024 p. 5** (lista de 80 tempos `"Para responder às questões 19 e 20..."` entre `Q18` e `Q19`/`Q20`), resolvido com caixas explícitas em `data/question-crop-overrides.json`.
   - **Nota sobre Matemática (Q01–Q20):** matrizes, somatórios, integrais e expoentes saem fragmentados no `pdftotext` (conferido em **2024 pp. 2–5** e **2022 pp. 3–6**) — confirmar sempre no recorte WebP.
3. **Três formatos distintos de gabarito definitivo no piloto:**
   - **Tabular vertical (`2022`, `2023`):** linhas `1   B   Álgebra Linear` ou `40   *   Linguagens Formais...` (conferido no PDF oficial SBC **2022 pp. 1–2**, `44dcb653…`, `Assinatura Eletrônica: 137975`; e em **2023 pp. 1–2** no espelho, onde `Q17` traz `*` e o 3º bloco aparece como `Tecnologia de Computadores`). No Windows, `pdftotext -layout` emite `\r\n`, exigindo quebra `/\r?\n/` em `parsePoscompAnswerKey`.
   - **Grade horizontal duplicada (`2024`, `2026`):** `01 - D   02 - *   ...` repetida **duas vezes na mesma página** sob `1 - Mestrado/Doutorado` e `2 - Autoavaliação` (conferido no PDF oficial SBC **2024 p. 1**, `bf7ffdc3…`, `Assinatura Eletrônica: 18329`, anuladas `Q02` e `Q17`; e no espelho **2026 p. 1**, `d8b54e87…`, `A–D`, anuladas `Q09` e `Q25`). O parser valida igualdade das duas grades.
   - **Imagem rasterizada sem camada de texto (`2025` no espelho):** `pdftotext` devolve apenas `\f` (1 byte) em **2025 p. 1** (`d3a16913…`, `Assinatura Eletrônica: 18265` em cada grade, Total `36530`, anulada `Q13`). Leitura visual com dupla conferência registrada em [5.2](#52-fontes-da-sbc-e-dupla-leitura-do-gabarito-2025-0312) e transcrita para o extrator em `data/answer-key-transcriptions/`.
4. **Regra de `officialUrl` para edições ainda não espelhadas na SBC (`2023` gabarito, `2025`, `2026`):**
   - A `source_document` exige `official_url` começando por prefixo da `exam_family` (`www.sbc.org.br/` ou `sbc.org.br/`). Nova consulta à API de mídia da SBC (`sbc.org.br/wp-json/wp/v2/media`) em **03/12/2026** confirmou que os gabaritos oficiais de `2023`, `2025` e `2026` continuam sem publicação no site da SBC. Para `2024` (100% SBC) e `2022` (gabarito oficial HTTP 200 na SBC + prova via espelho), o extrator já fecha 70/70.

### 5.1 Validação nos cadernos reais (`POS-SRC1`, 03/12)

O que os PDFs mostraram além do que está acima, já tratado no extrator:

- **Cabeçalho de 2022 sem `_DM`:** `675_POSCOMP_NS_6/9/2022…`, com a data colada (conferido em **2022 pp. 3–20**). O extrator aceita `^\d{3,4}_POSCOMP_NS`. O cabeçalho encosta na primeira linha da página (fim do código = topo da linha seguinte), então sai por palavra, não por faixa; por faixa, a primeira questão da página sumia.
- **Rodapé em duas linhas e sem número de página:** `Execução: Fundatec` e `EXAME POSCOMP AAAA`, logo abaixo de um fio (conferido em **2022 pp. 3–20** e **2024 pp. 2–19**). Também sai por palavra: a regra de número de página do ENADE tomava a alternativa `E) 20` (**2023, Q5**) por número e cortava D e E.
- **Títulos de bloco** (`MATEMÁTICA`, `FUNDAMENTOS DA COMPUTAÇÃO`, `TECNOLOGIA DE COMPUTAÇÃO`) têm faixa cinza atrás (**2022 pp. 3, 7, 15**; **2024 pp. 2, 6, 14**); sem tratamento, a faixa virava "figura" da questão seguinte.
- **Fórmula em destaque no cabeçalho** (fração em **2024 p. 3, Q8**, limites da integral em **2024 p. 3, Q9**) sobe acima de `QUESTÃO NN` e caía na alternativa E da questão anterior. Agora pertence ao cabeçalho.
- **Fio separador entre questões:** a margem do recorte para nele, sem lascas de fio na borda da imagem. Em **2024 p. 5**, o enunciado compartilhado de `Q19` e `Q20` ficava abaixo de `Q18` e exigiu override em `data/question-crop-overrides.json`.
- **Gabarito 2023:** a coluna `Componente` chama o 3º bloco de `Tecnologia de Computadores`; o caderno e o edital usam `Tecnologia de Computação`, que vale (faixa 51–70 igual).
- **Cadernos da SBC (2010–2014), conferidos em 13/12 nos de 2011 e 2013:**
  - **Enunciado comum sem rótulo próprio:** "Para responder às questões 21 e 22, considere…" (**2011 p. 9**), "Considere o algoritmo, a seguir, e responda às questões 21 e 22." (**2012**) e "Considere o pseudocódigo a seguir e responda às questões 21 e 22." (**2014**). O segmentador reconhece as três formas além do "Texto para as questões" do ENADE e repete o enunciado nos itens citados (`texto-compartilhado`). 2010 e 2013 não têm enunciado comum.
  - **Pouco espaço entre questões:** a última linha de uma questão fica a 2–4 pt do número da seguinte, impresso numa caixa preta que sobe cerca de 2 pt acima do texto. A margem de 6 pt do recorte trazia uma lasca do cabeçalho seguinte (**2011**: Q1, Q2, Q10, Q13, Q15, Q36 e Q47; **2013**: Q8 e Q9). Nesse formato, a margem para 3 pt antes do texto que ficou fora do recorte. O numerador de fração na linha do rótulo (**2011 p. 3**, Q2; **p. 6**, Q11) passa a acompanhar o rótulo, como no ENADE. As duas regras valem só para o layout da SBC, para não mudar recortes já revisados de outras edições.
- **Caderno de 2009, conferido em 13/12:** feito no Word e passado pelo Distiller, com rótulo "Questão 1. [MAT]" (etiquetas `[MAT]`, `[FUN]` e `[TEC]`), alternativas "A)", "POSCOMP 2009" no topo e "Página 2 de 36" no rodapé. Blocos 1–20, 21–50 e 51–70 com "Fundamentos da Computação"; as capas de 2004 a 2008 dividem os blocos de outro jeito (2008: Tecnologia 1–15, Fundamentos 16–55, Matemática 56–70; 2004–2007: 1–20, 21–40 e 41–70), então a faixa da migration 041 fica só em 2009.
  - **Texto impresso duas vezes na p. 17:** cada trecho repete por cima a última letra do anterior ("Ques" + "stão"), e os rótulos das Q38 e Q39 não eram reconhecidos. O formato junta a palavra que começa dentro da anterior e repete exatamente as letras cobertas; nas p. 2 e 4, onde índices de fórmulas se sobrepõem sem repetir letras, nada muda.
  - **Fórmulas sem texto:** as equações usam uma fonte matemática que quase não deixa texto extraível; o recorte da Q18 cortava o ")dx" à direita. Nesse formato a caixa vai de margem a margem do bloco de texto da página. A transcrição das questões de Matemática continua incompleta (marca `fonte-de-simbolos`); vale o recorte.
  - **Gabarito:** a anulada aparece como "- anulada -" (Q24, Q27 e Q49), e o PDF não se declara definitivo; é o único publicado pela SBC (regra D10).
- **Gabarito 2022 oficial baixado da SBC (`44dcb653…`):** a cópia do espelho (`f5e4e49a…`) é uma impressão do navegador divergente; com o PDF oficial baixado de `www.sbc.org.br` e a normalização `\r?\n` no parser, o extrator fechou **70/70** (`21` rascunho, `48` revisão manual, `1` anulada `Q40`, `0` sem gabarito definitivo).

| Ano | Questões | Rascunho | Revisão manual | Anuladas | Gabarito | Conferência |
| --- | --- | --- | --- | --- | --- | --- |
| 2022 | 70 | 21 | 48 | Q40 | tabela vertical oficial SBC (`44dcb653…`, pp. 1–2) | 70/70 após baixar o gabarito oficial da SBC (03/12); 69 recortes (override Q1 p. 3), relatório e 69 explicações (`harness: "antigravity"`, PR #81); conferência independente em 04/12 (69 aprovadas; as 10 explicações recusadas foram refeitas no #94 e aceitas; letras iguais às da cópia `f5e4e49a…`, que difere do oficial só no formato) |
| 2023 | 70 | 29 | 40 | Q17 | tabela vertical (espelho; ausente na SBC em 03/12) | 70/70 respostas iguais à leitura independente (`pdftotext -raw`); 69 recortes sem override, relatório e 69 explicações (`harness: "claude-code"`), conferidas pelo Antigravity (PR #83) |
| 2024 | 70 | 22 | 46 | Q2, Q17 | grade oficial SBC (`bf7ffdc3…`, p. 1) + Autoavaliação idêntica | 70/70; 46 revisões manuais e 68 explicações (`harness: "antigravity"`) com override Q18–Q20 na p. 5 |
| 2025 | 70 | 32 | 37 | Q13 | só imagem no espelho (`d3a16913…`, p. 1): respostas da transcrição versionada (§5.2) | 70/70 pelas duas leituras concordantes; 69 recortes sem override, relatório e 69 explicações (`harness: "claude-code"`), conferidas pelo Antigravity (PR #84) |
| 2026 | 70 | 26 | 42 | Q9, Q25 | grade no espelho (`d8b54e87…`, p. 1; ausente na SBC em 03/12), A–D | 70/70; 68 recortes sem override, relatório e 68 explicações (`harness: "antigravity"`); conferência independente em 04/12 (68 aprovadas; as 14 explicações recusadas foram refeitas no #92 e aceitas) |

A revisão manual vem sobretudo da fonte de símbolos da Matemática e das sobrelinhas (`notacao-combinada`), que o texto extraído não reproduz: a conferência usa o recorte. Nada disso publica; a importação continua dependendo da URL oficial no catálogo.

### 5.2 Fontes da SBC e dupla leitura do gabarito 2025 (03/12)

- **Consulta ao portal da SBC (03/12/2026):** `poscomp-2022-answer-key` baixado diretamente de `https://www.sbc.org.br/wp-content/uploads/2024/07/Gabarito_Definitivo_2022.pdf` (`229.751 B`, `SHA-256: 44dcb653faea96c609fca1acdf885a0c411855aac1d690f35f0dd7cebccf03a3`, idêntico ao catálogo). Consulta à mídia WordPress da SBC (`sbc.org.br/wp-json/wp/v2/media`) confirmou que os gabaritos oficiais de **2023**, **2025** e **2026** ainda não foram publicados pela SBC.
- **Dupla leitura visual do gabarito 2025 (`poscomp-2025-answer-key`, espelho `d3a16913…`, p. 1):** imagem rasterizada conferida em três passagens independentes — linha a linha na grade `1 - Mestrado/Doutorado` (`Assinatura Eletrônica: 18265`), linha a linha na grade `2 - Autoavaliação` (`Assinatura Eletrônica: 18265`, total `36530`) e coluna a coluna — com **70/70 de concordância** (69 válidas + `Q13` anulada `*`):

| Faixa | Respostas (`*` = anulada) |
| --- | --- |
| 01–10 | `01-A · 02-E · 03-E · 04-C · 05-B · 06-A · 07-B · 08-C · 09-A · 10-A` |
| 11–20 | `11-B · 12-E · 13-* · 14-C · 15-C · 16-D · 17-C · 18-A · 19-D · 20-B` |
| 21–30 | `21-C · 22-B · 23-D · 24-A · 25-C · 26-B · 27-D · 28-E · 29-D · 30-E` |
| 31–40 | `31-A · 32-E · 33-E · 34-C · 35-E · 36-D · 37-B · 38-A · 39-E · 40-D` |
| 41–50 | `41-A · 42-C · 43-B · 44-D · 45-A · 46-D · 47-A · 48-B · 49-A · 50-C` |
| 51–60 | `51-D · 52-E · 53-A · 54-C · 55-E · 56-A · 57-E · 58-E · 59-B · 60-C` |
| 61–70 | `61-B · 62-D · 63-A · 64-C · 65-D · 66-D · 67-B · 68-B · 69-D · 70-C` |

- **Leitura independente do Claude (03/12/2026, harness `claude-code`):** as duas grades foram lidas célula a célula no PDF renderizado a 300 dpi. Resultado: **70/70 igual** à tabela acima.
  - A leitura visual não foi cega, porque a tabela já estava neste inventário. Por isso houve uma checagem objetiva: em cada grade, as 69 letras recortadas da imagem foram comparadas entre si, sem a célula gêmea da outra grade.
  - Cada letra ficou mais parecida com outra lida igual do que com qualquer letra diferente. Nenhuma divergência nas 138 células, com folga mínima de 0,13 na distância normalizada.
  - Com isso, o gabarito 2025 tem leitura de dois agentes em harness diferentes. O documento é o "ANEXO II - Gabaritos Definitivos" da Fundatec, mas continua fora do prefixo oficial da SBC: a publicação espera o upload da SBC (regra de `officialUrl`, item 4 da §5).
- **Transcrição versionada para o extrator (03/12/2026):** as duas leituras estão em `data/answer-key-transcriptions/poscomp-2025-answer-key.json`, cada uma no texto que a página mostra e presa ao SHA-256 `d3a16913…`.
  - O extrator só usa a transcrição porque o PDF não tem texto. Cada leitura passa pelo mesmo leitor das grades em texto, e as duas precisam concordar.
  - Resultado: 70/70, `Q13` anulada e `answerKeyDefinitive` verdadeiro pelo título transcrito ("Gabaritos Definitivos"). A procedência fica em `extraction.answerKey` do relatório e no pacote de conferência.
  - `tests/answer-key-transcription.test.ts` confere o arquivo contra o catálogo e contra a tabela acima. Regras gerais em [OFFICIAL-SOURCES](OFFICIAL-SOURCES.md#extração-assistida-cnt-0-etapa-1).

---

## 6. Acervo histórico 2002–2019 — mapa completo e armadilhas

| Anos | Situação em `www.sbc.org.br` | Situação no espelho (`amimaro`) | Armadilhas confirmadas nos PDFs |
| --- | --- | --- | --- |
| **2019** | Prova (HTTP 200) + Gabarito Definitivo (HTTP 200) | Idênticos | Nenhuma anomalia grave detectada no primeiro exame |
| **2018** | Prova (HTTP 200); gabarito ausente | Prova + Gabarito Definitivo | Gabarito apenas no espelho |
| **2017** | `TIPO 1` (HTTP 200) + Gabarito Definitivo `TIPO 1` (HTTP 200) | `TIPO 1`, `TIPO 2` e gabarito combinado `TIPO 1/2` | Edição com **dois cadernos** (`TIPO 1` e `TIPO 2`); usar `TIPO 1` como fonte oficial |
| **2016** | Provas em **HTTP 404**; Gabarito Final HTTP 200 | Prova + Gabarito Final | Prova precisa de `MIRROR` |
| **2015** | Prova em **HTTP 404**; Gabarito Final HTTP 200 | Prova + Gabarito Final | Prova precisa de `MIRROR` |
| **2011–2014** | Provas + Gabaritos HTTP 200 | Cópias limpas + `_marcado.pdf` + Gabaritos | **Armadilha 1 (`2012`):** o gabarito tanto na SBC quanto no espelho (`71ebbb1b`) declara **`GABARITO OFICIAL PROVISÓRIO`** (`isFinal: false`) — bloqueado para publicação até localizar o definitivo. **Armadilha 2 (`2011–2014`), confirmada em 13/12:** os PDFs da SBC são idênticos (mesmo SHA-256) aos `_marcado.pdf` do espelho e pintam de vermelho puro a alternativa correta de cada questão. O catálogo marca essas provas com `answerMarks: "RED_FILL"` e aponta o espelho para o `_marcado.pdf`; o extrator gera figuras e recortes de uma cópia de renderização em que só esse vermelho vira preto (`scripts/hide-answer-marks.py`, recibo no manifesto, `renderCopy`). Texto, páginas e procedência continuam vindo do PDF catalogado. As "cópias limpas" do espelho foram impressas por navegador e têm outro SHA; não são usadas. |
| **2010** | Ausente na SBC | Prova + Gabarito Definitivo | Só no espelho |
| **2004–2009** | Provas + Gabaritos HTTP 200 | Idênticos | Gabaritos sem rótulo explícito "definitivo" (único publicado pela SBC → regra D10) |
| **2002–2003** | 3 PDFs de prova por ano (`Matemática`, `Fundamentos`, `Tecnologia`) + 1 Gabarito (HTTP 200) | Idênticos | `Fundamentos` de 2002 e 2003 têm **tabela CID corrompida** (caracteres de controle no `pdftotext`, exigem OCR); `gabarito-ano2002.pdf` traz cabeçalho `"Gabarito Provas Exemplo Poscomp"`. |
| **2020–2021** | Cancelados (`Edital 05/2020` e aviso em `sbc.org.br/poscomp/`) | Sem aplicação | Anos sem aplicação (não são lacunas de busca) |
