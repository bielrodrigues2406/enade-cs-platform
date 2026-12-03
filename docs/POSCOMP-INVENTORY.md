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

Achados diretos nos PDFs reais 2022–2026 para evitar retrabalho na adaptação de `scripts/extract-questions.mjs` e `scripts/download-sources.mjs`:

1. **Cabeçalhos e rodapés de ruído (`POSCOMP` 2022–2026):**
   - Topo de página: `^\d{3,4}_POSCOMP_NS_DM\b` (ex.: `675_POSCOMP_NS_DM`, `761_POSCOMP_NS_DM`, `905_POSCOMP_NS_DM`, `972_POSCOMP_NS_DM`, `1091_POSCOMP_NS_DM`), às vezes com timestamp à direita (ex.: `21/08/2026 17:29:30`) ou número de página/fragmento.
   - Rodapé: `^EXAME POSCOMP 20\d{2}$`.
2. **Cabeçalhos de questão e alternativas:**
   - Questões seguem `QUESTÃO 01 –` até `QUESTÃO 70 –` (com zero à esquerda de 01 a 09).
   - Alternativas começam no início da linha com `A)`, `B)`, `C)`, `D)` (e `E)` de 2022 a 2025).
   - **Nota sobre Matemática (Q01–Q20):** matrizes, somatórios, integrais e expoentes saem fragmentados no `pdftotext` — confirmar sempre no recorte WebP (`review.html`).
3. **Três formatos distintos de gabarito definitivo no piloto:**
   - **Tabular vertical (`2022`, `2023`):** linhas `1   B   Álgebra Linear` ou `17   *   Matemática` (`*` indica questão anulada → sempre `BLOCKED` na conferência).
   - **Grade horizontal duplicada (`2024`, `2026`):** `01 - D   02 - *   ...` repetida **duas vezes na mesma página** sob `1 - Mestrado/Doutorado` e `2 - Autoavaliação` (respostas idênticas). O parser **precisa parar antes de `2 - Autoavaliação` ou deduplicar** para não acusar conflito de número repetido.
   - **Imagem rasterizada sem camada de texto (`2025` no espelho):** `pdftotext` devolve apenas `\f` (1 byte). Exige OCR (Tesseract) ou leitura visual conferida contra o PNG renderizado (`Assinatura Eletrônica Total: 36530`).
4. **Regra de `officialUrl` para edições ainda não espelhadas na SBC (`2023` gabarito, `2025`, `2026`):**
   - A `source_document` exige `official_url` começando por prefixo da `exam_family` (`www.sbc.org.br/` ou `sbc.org.br/`). Para `2024` (100% SBC) e `2022` (prova com URL oficial listada na SBC + espelho, gabarito oficial HTTP 200 na SBC), já é possível importar sem mudar nenhuma restrição. Para `2023` (gabarito), `2025` e `2026`, recomenda-se começar o piloto por **2024 e 2022** enquanto monitoramos o upload oficial da SBC (ou decidimos em ADR dedicada se cadastraremos o prefixo da Fundatec).

### 5.1 Validação nos cadernos reais (`POS-SRC1`, 03/12)

O que os PDFs mostraram além do que está acima, já tratado no extrator:

- **Cabeçalho de 2022 sem `_DM`:** `675_POSCOMP_NS_6/9/2022…`, com a data colada. O extrator aceita `^\d{3,4}_POSCOMP_NS`. O cabeçalho encosta na primeira linha da página (fim do código = topo da linha seguinte), então sai por palavra, não por faixa; por faixa, a primeira questão da página sumia.
- **Rodapé em duas linhas e sem número de página:** `Execução: Fundatec` e `EXAME POSCOMP AAAA`, logo abaixo de um fio. Também sai por palavra: a regra de número de página do ENADE tomava a alternativa `E) 20` (2023, Q5) por número e cortava D e E.
- **Títulos de bloco** (`MATEMÁTICA`, `FUNDAMENTOS DA COMPUTAÇÃO`, `TECNOLOGIA DE COMPUTAÇÃO`) têm faixa cinza atrás; sem tratamento, a faixa virava "figura" da questão seguinte.
- **Fórmula em destaque no cabeçalho** (fração em 2024 Q8, limites da integral em 2024 Q9) sobe acima de `QUESTÃO NN` e caía na alternativa E da questão anterior. Agora pertence ao cabeçalho.
- **Fio separador entre questões:** a margem do recorte para nele, sem lascas de fio na borda da imagem.
- **Gabarito 2023:** a coluna `Componente` chama o 3º bloco de `Tecnologia de Computadores`; o caderno e o edital usam `Tecnologia de Computação`, que vale (faixa 51–70 igual).
- **Gabarito 2022 do espelho não é o oficial:** a cópia do espelho (`f5e4e49a…`) é uma impressão do navegador da página da Fundatec; o oficial da SBC é `44dcb653…`. O downloader põe a cópia em quarentena, e a extração de 2022 espera o PDF oficial.

| Ano | Questões | Rascunho | Revisão manual | Anuladas | Gabarito | Conferência |
| --- | --- | --- | --- | --- | --- | --- |
| 2022 | 70, em ordem | — | — | — | só a cópia divergente do espelho | segmentação sem gabarito: blocos 20/30/20, 5 alternativas em todas, sem ruído |
| 2023 | 70 | 29 | 40 | Q17 | tabela vertical | 70/70 respostas iguais à leitura independente (`pdftotext -raw`) |
| 2024 | 70 | 22 | 46 | Q2, Q17 | grade + Autoavaliação idêntica | 70/70; recortes sem aviso |
| 2025 | 70 | — | — | — | só imagem: nenhuma resposta inferida, 70 sem gabarito definitivo | segmentação e recortes sem aviso |
| 2026 | 70 | 26 | 42 | Q9, Q25 | grade, alternativas A–D | 70/70 |

A revisão manual vem sobretudo da fonte de símbolos da Matemática e das sobrelinhas (`notacao-combinada`), que o texto extraído não reproduz: a conferência usa o recorte. Nada disso publica; a importação continua dependendo da URL oficial no catálogo.

---

## 6. Acervo histórico 2002–2019 — mapa completo e armadilhas

| Anos | Situação em `www.sbc.org.br` | Situação no espelho (`amimaro`) | Armadilhas confirmadas nos PDFs |
| --- | --- | --- | --- |
| **2019** | Prova (HTTP 200) + Gabarito Definitivo (HTTP 200) | Idênticos | Nenhuma anomalia grave detectada no primeiro exame |
| **2018** | Prova (HTTP 200); gabarito ausente | Prova + Gabarito Definitivo | Gabarito apenas no espelho |
| **2017** | `TIPO 1` (HTTP 200) + Gabarito Definitivo `TIPO 1` (HTTP 200) | `TIPO 1`, `TIPO 2` e gabarito combinado `TIPO 1/2` | Edição com **dois cadernos** (`TIPO 1` e `TIPO 2`); usar `TIPO 1` como fonte oficial |
| **2016** | Provas em **HTTP 404**; Gabarito Final HTTP 200 | Prova + Gabarito Final | Prova precisa de `MIRROR` |
| **2015** | Prova em **HTTP 404**; Gabarito Final HTTP 200 | Prova + Gabarito Final | Prova precisa de `MIRROR` |
| **2011–2014** | Provas + Gabaritos HTTP 200 | Cópias limpas + `_marcado.pdf` + Gabaritos | **Armadilha 1 (`2012`):** o gabarito tanto na SBC quanto no espelho (`71ebbb1b`) declara **`GABARITO OFICIAL PROVISÓRIO`** (`isFinal: false`) — bloqueado para publicação até localizar o definitivo. **Armadilha 2 (`2011–2014`):** o tamanho dos PDFs na SBC coincide com as versões `_marcado.pdf` do espelho; conferir visualmente se há resposta assinalada antes de extrair recortes. |
| **2010** | Ausente na SBC | Prova + Gabarito Definitivo | Só no espelho |
| **2004–2009** | Provas + Gabaritos HTTP 200 | Idênticos | Gabaritos sem rótulo explícito "definitivo" (único publicado pela SBC → regra D10) |
| **2002–2003** | 3 PDFs de prova por ano (`Matemática`, `Fundamentos`, `Tecnologia`) + 1 Gabarito (HTTP 200) | Idênticos | `Fundamentos` de 2002 e 2003 têm **tabela CID corrompida** (caracteres de controle no `pdftotext`, exigem OCR); `gabarito-ano2002.pdf` traz cabeçalho `"Gabarito Provas Exemplo Poscomp"`. |
| **2020–2021** | Cancelados (`Edital 05/2020` e aviso em `sbc.org.br/poscomp/`) | Sem aplicação | Anos sem aplicação (não são lacunas de busca) |
