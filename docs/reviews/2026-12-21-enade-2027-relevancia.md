# Análise: quais provas do ENADE 2027 valem o esforço

Data da pesquisa e capturas: `20/12/2026` · Responsável: Antigravity · Escopo: análise documental e agregados por questão (sem alteração de código de aplicação, migrations, catálogo ou conteúdo publicado).

## Resumo

O recorte do Claude acerta na direção (cortar 2010, condicionar 2016/2013 ao uso, vetar explicações em Saúde sem revisor e diferenciar com microdados do Inep), mas **não funciona como proposto para janeiro de 2027**:
1. **Ato oficial:** a Portaria 359/2025 delega o formato a edital (art. 38); quem rege a FG de 15 questões "a partir de 2026" é a **Portaria Inep nº 154/2026**, e o CE, alternativas e 17 matrizes de 2027 ainda não saíram.
2. **FG 2025/2026:** o gabarito de **2026 é preliminar até 30/04/2027** (Edital 61/2026), e **2025 teve duas FGs distintas** (15 Bacharelado + 15 CST, já definitivas com microdados).
3. **Microdados (34 provas):** o Inep excluiu **159/944 itens de CE (16,84%)** — 20 anulados e 139 por PB `< 0,20` (12 mascarados em 2022) — e nenhum concorrente verificado mostra esses dados.
4. **Bloqueio técnico:** **6 das 34 provas** passam do teto de `10 MiB` (Agronomia 2023 tem 39,47 MiB); até Enfermagem 2023 já tem ~10% de itens com norma alterada (e 2013 chega a ~30–33%).
5. **Recomendação:** lançar em **2 ondas** — Onda 1 com os 10 maiores cursos (**91,3%** dos 253.307 presentes, iniciando nos 8 `< 10 MiB` enquanto sobe o teto para `50 MiB`) e Onda 2 com os 7 menores — levando 2 edições recentes + FG 2025 separada (Bacharelado/CST) + FG 2026 com selo de *Gabarito Preliminar* + microdados/avisos + selo de edição em Saúde; adiar matriz 2027 para abril–maio/2027; condicionar 2016/2013 a métrica agregada sem dado pessoal; cortar 2010 e manter Saúde sem explicações por IA.

---

## 1. Formato do ENADE 2027 e atos oficiais

### 1.1. Atos oficiais verificados (PDFs do DOU e portal do Inep, capturados em `20/12/2026`)

| Ato oficial | Publicação no DOU | O que define de fato |
| --- | --- | --- |
| **Portaria MEC nº 392**, de 26/05/2025 | Citada nas Portarias Inep nº 339 e 340/2025 | Dispõe sobre as áreas e diretrizes gerais do Enade 2025. |
| **Portaria Inep nº 339**, de 28/05/2025 | DOU Ed. 101, `30/05/2025`, Seção 1, p. 79 | Diretrizes da **Formação Geral dos Bacharelados (Enade 2025)**: 15 objetivas; parágrafo único remete os CSTs a portaria específica. |
| **Portaria Inep nº 340**, de 28/05/2025 | DOU Ed. 101, `30/05/2025`, Seção 1 | Diretrizes da **Formação Geral dos CSTs (Enade 2025)**: 15 objetivas **distintas** da prova de Bacharelados. Portarias específicas de área de 2025 (ex.: Tecnologia em Marketing, mesma edição do DOU) fixaram o CE em 30 objetivas + 1 discursiva. |
| **Portaria Inep nº 359**, de 29/05/2025 | DOU Ed. 101, `30/05/2025`, Seção 1, pp. 87–94 | Regulamento geral do Enade. **Não fixa 15 FG + 30 CE + 1 discursiva**: o **Art. 38** delega expressamente *"A estrutura da prova e o tempo máximo de aplicação da prova serão explicitados em edital específico, considerando as características do instrumento teórico de cada Área de Avaliação."* |
| **Portaria MEC nº 276**, de 27/03/2026 | DOU Ed. 60, `30/03/2026`, Seção 1, p. 63 | Define as áreas de avaliação do Enade 2026 (Licenciaturas, Bacharelados e CSTs); Medicina segue trilha anual própria no ENAMED (art. 11 §3º, integrado ao ENARE). |
| **Portaria Inep nº 154**, de 14/04/2026 | DOU Ed. 72, `16/04/2026`, Seção 1, p. 90 | **Diretrizes da Formação Geral "a partir da edição 2026"**: unifica Bacharelados e CSTs (Art. 1º), fixa duração de **4 horas** (Art. 1º, parágrafo único) e **15 objetivas** de Formação Geral (Art. 2º). O **Art. 3º** define 30 objetivas + 1 discursiva no CE especificamente *"de cada área avaliada no Enade 2026"*. |
| **Portarias Inep nº 155 a 172**, de 14/04/2026 | DOU Ed. 72, `16/04/2026`, Seção 1 | Matrizes/diretrizes do Componente Específico de cada área de Bacharelado e CST do Enade 2026 — publicadas **cerca de 7 meses antes** da prova de `29/11/2026`. |
| **Edital Inep nº 49**, de 24/04/2026 (republicado) | DOU Ed. 149, `10/08/2026`, Seção 3 | Edital geral do Enade 2026 (atualizado após MP nº 1.370/2026 sobre ENAMED). |
| **Edital Inep nº 61**, de 14/05/2026 | DOU Ed. 90, `15/05/2026`, Seção 3, p. 49 | Edital do Enade 2026 para Bacharelados e CSTs (exceto Medicina). Itens 3.7–3.9: 4h, 15 FG + 30 CE + 1 discursiva. Item 1.3 (ações XXIV e XXV): **gabaritos finais até `30/04/2027`** e **microdados a partir de `30/08/2027`**. |
| **Edital Inep nº 160**, de 19/10/2026 (retificado em 15/12/2026) | DOU Ed. 199, `21/10/2026`, Seção 3, p. 106 (retif. `15/12/2026`, inscrições até `30/01/2027`) | Chamada pública BNI-ES/Ceres para o Enade 2027. **Único ato oficial de 2027 publicado até `20/12/2026`**: confirma apenas as **17 áreas** (14 Bacharelados + 3 CSTs: Estética e Cosmética, Gastronomia e Radiologia). |

### 1.2. O que está definido para 2027 vs. o que segue em aberto

- **Já definido oficialmente para 2027:**
  1. As **17 áreas de avaliação** (Edital Inep nº 160/2026).
  2. A **Formação Geral** unificada para Bacharelados e CSTs, com **15 questões objetivas** (sem discursiva) dentro de uma prova total de **4 horas** (Portaria Inep nº 154/2026, Art. 1º e 2º, cuja ementa estabelece vigência *"a partir da edição 2026"*).
- **Ainda NÃO definido oficialmente em `20/12/2026`:**
  1. **Portaria MEC do Enade 2027** e **Edital de aplicação 2027** (data da prova e regras formais da edição).
  2. **Estrutura do Componente Específico em 2027**: o Art. 3º da Portaria 154/2026 restringiu literalmente os *"30 itens objetivos + 1 discursiva"* ao Enade 2026; embora a continuidade do modelo 2025–2026 seja altamente provável, não há ato vigente que a fixe para 2027.
  3. **Número de alternativas (4 opções, `A–D`)**: não aparece escrito expressamente nas portarias nem nos editais de 2025 e 2026, mas foi **verificado empiricamente em 2025 e 2026** nos cadernos e gabaritos oficiais (`2025_administracao_PV_1/GB_1`, `2025_gestao_comercial_PV_1/GB_1`, `2026_ciencia_da_computacao_PV_1/GB_1`, `2026_analise_desenvolvimento_sistemas_GB_1`) e nos microdados de 2025 (`0` ocorrências da letra `E` em `115.277` participantes do Caderno 1). Ou seja, 4 alternativas já é o padrão adotado desde **2025** (não estreou só em 2026), porém depende de confirmação formal no edital/caderno de 2027.
  4. **Matrizes de referência das 17 áreas de 2027**: **ainda não saíram.** Em 2026, as matrizes de Bacharelados e CSTs (Portarias Inep nº 155–172/2026) foram publicadas em **`16/04/2026`** (assinadas em `14/04/2026`), ~7 meses antes da prova. Se o Inep repetir o cronograma, as matrizes de 2027 sairão apenas entre **março e maio de 2027** — 3 a 4 meses depois do lançamento pretendido para janeiro.

### 1.3. Impacto direto sobre a Premissa 2 (Formação Geral 2025 e 2026)

A inspeção dos PDFs oficiais e dos microdados de 2025 (`microdados_enade_bacharelado_CST_2025.zip`, publicado em `14/12/2026`) revelou **dois fatos omitidos na proposta do Claude**:

1. **Em 2025 não houve uma única Formação Geral de 15 questões — houve duas provas completamente diferentes:**
   - **FG 2025 Bacharelados** (verificada em Administração `PV_1`/`GB_1` e nos microdados Caderno 1, `N = 52.290` presentes válidos): gabarito definitivo `CADBCABCABADACB`, média nacional de acerto `69,56%`, `0` anuladas/excluídas, 4 alternativas (`A–D`).
   - **FG 2025 CSTs** (verificada em Gestão Comercial `PV_1`/`GB_1` e nos microdados Caderno 1, `N = 62.987` presentes válidos): gabarito definitivo `CBAACDCDDBBDCDA`, média nacional de acerto `65,32%`, `0` anuladas/excluídas, 4 alternativas (`A–D`).
   - Como o ENADE 2027 reúne **14 Bacharelados e 3 CSTs** (Estética e Cosmética, Gastronomia e Radiologia), colocar indiscriminadamente "15 questões de 2025" em todos os cursos misturaria modalidades ou desperdiçaria um segundo conjunto oficial já pronto com gabarito definitivo e microdados.
2. **Em 2026 a Formação Geral foi unificada, mas o gabarito ainda é PRELIMINAR:**
   - Verificado em `2026_ciencia_da_computacao_GB_1.pdf` e `2026_analise_desenvolvimento_sistemas_GB_1.pdf` (ambos com o mesmo gabarito de FG `CAABA DDCAB BABBC`, 4 alternativas): o cabeçalho oficial em `20/12/2026` é **`GABARITO PRELIMINAR`**.
   - Pelo Edital Inep nº 61/2026 (item 1.3, ações XXIV e XXV), o **gabarito final só será divulgado até `30/04/2027`** e os microdados apenas a partir de **`30/08/2027`**. Publicar a FG 2026 em janeiro exige selo explícito de gabarito preliminar (coerente com D10) e rotina planejada de atualização em maio/2027.

---

## 2. Uso real em Saúde e Agrárias

### 2.1. Fatos verificados (capturados em `20/12/2026`)

| Fonte / Instituição | Data do registro | Evidência concreta verificada em `20/12/2026` |
| --- | --- | --- |
| **USP — EEFERP / EACH** (`eeferp.usp.br`) | `01/12/2026` | Após decisão do Conselho Universitário de aderir ao ENADE (`24/06/2025`, estreia em 2027), a EEFERP/USP realizou em `11/12/2026` um **Simulado ENADE 2027** presencial para alunos de 3º e 4º anos usando **40 questões oficiais no formato anterior (35 objetivas + 5 discursivas)** para diagnóstico de curso. |
| **UniFOA — Enfermagem** (`unifoa.edu.br`) | `09/04/2026` | O NDE de Enfermagem aplicou em `07/04/2026` simulado preparatório voltado simultaneamente ao **ENADE e às residências em Enfermagem e multiprofissionais**. |
| **UniRV — Medicina Veterinária** (`unirv.edu.br`) | `17/11/2026` | A Coordenação das Ações do ENADE aplicou em `13/11/2026` o *1º Simulado Diagnóstico* para **300 acadêmicos** de todos os períodos, já estruturado em **31 questões (30 objetivas + 1 discursiva)** — espelhando o CE do modelo novo — para gerar mapas de desempenho por período e competência. |
| **AGES / Ecossistema Ânima** (`ages.edu.br`) | Vigente em `20/12/2026` | Editais institucionais públicos de *Simulado Enade*, *Simulado E+*, *Prêmio Desempenho de Excelência* e *Regulamento de Bonificação Acadêmica* concedendo **4, 12 ou 20 pontos extras** na nota do semestre mediante participação/entrega do gabarito. |
| **PUCRS** (`pucrs.br`, Res. nº 012/2026) | Vigente em `20/12/2026` | Programa *Bolsa Mérito Enade* oferecendo **bolsa de 100% em pós-graduação Lato Sensu** a concluintes com desempenho igual ou superior ao Percentil 75 (P75) nacional na respectiva área. |
| **IES privadas, AVAs e UGC** (`ajuda.faculdadedescomplica.com.br`, Passei Direto, Multivix) | Verificado em `20/12/2026` | Disciplinas de preparação já ativas em AVAs (ex.: *ENADE 2027 - Enfermagem* na Multivix), aplicação de simulados institucionais via Prova Fácil (Descomplica) e circulação intensa de PDFs de provas antigas e gabaritos do Inep em repositórios UGC como o Passei Direto. |
| **Fornecedores B2B e editoras** (`playenade.com.br`, `qstione.com.br`, Estratégia MED, SanarMed) | Verificado em `20/12/2026` | PlayEnade e Qstione operam sob contrato institucional fechado com IES/coordenações (sem acesso aberto ao estudante). Editoras e cursinhos de grande porte em Saúde concentram seus produtos pagos no **ENAMED (Medicina)**, em residências e em concursos públicos de Saúde, não em preparatórios B2C dedicados ao ENADE 2027. |

### 2.2. Inferências (separadas dos fatos acima)

- **Motor de demanda diferente de Medicina:** nos 17 cursos do ENADE 2027, a nota obtida pelo estudante não reprova na graduação nem classifica para residência — apenas o comparecimento e o Questionário do Estudante são obrigatórios para colar grau (Lei nº 10.861/2004, art. 5º §5º). Em Medicina, o ENAMED unifica a nota objetiva com o ENARE (Portaria MEC nº 276/2026, art. 11 §3º), criando pressão individual direta de alto risco.
- **Consequência prática para o Caderno:** em Saúde e Agrárias, o engajamento regular de estudo ao longo do ano tende a ser puxado por **dois vetores combinados**: (1) **uso institucional** — coordenações, NDEs e professores selecionando questões oficiais para simulados diagnósticos, disciplinas de revisão e programas de bonificação/bolsa; e (2) **estudo oportunista/híbrido do estudante**, que usa provas oficiais do ENADE para cumprir atividades da faculdade, buscar prêmios internos (como P75 ou pontos extras) ou treinar temas transversais (SUS, saúde coletiva, políticas públicas, casos clínicos) que se sobrepõem a residências multiprofissionais e concursos.
- **Implicação de produto:** isso favorece páginas abertas por curso e edição sem cadastro obrigatório, visualização limpa e imprimível/compartilhável por link e estatísticas nacionais do Inep (valiosas para docentes calibrarem simulados diagnósticos e para alunos compararem seu desempenho com a média do Brasil).

---

## 3. Valor das edições antigas em Enfermagem (`2023`, `2019`, `2016`, `2013`)

Foram lidas e classificadas todas as **110 questões objetivas do Componente Específico (CE)** de Enfermagem diretamente dos PDFs oficiais do Inep em ordem de coluna (`2023`: Q10–Q38; `2019`: Q9–Q35; `2016`: Q9–Q35; `2013`: Q9–Q35), confrontadas com os gabaritos definitivos e com atos oficiais posteriores. **Não há juízo de mérito clínico**: listam-se apenas alterações documentais de leis, resoluções, portarias, notas técnicas, calendários ou diretrizes de referência.

### 3.1. Comparativo estrutural e taxa de dependência normativa

| Edição | Itens CE | Afirmativas (I–IV/V) | Múltipla escolha direta | Asserção-razão (`PORQUE`) | Enunciados com caso/paciente | Excluídas pelo Inep (microdados) | Itens com norma/marco diretamente alterado depois | Itens adicionais com referência/termo sucedido |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **2023** | 29 (`Q10–Q38`) | 17 (`58,6%`) | 10 (`34,5%`) | 2 (`6,9%`: Q15, Q38) | 16 (`55,2%`) | 1 (`3,4%`: Q17 PB `< 0,20`) | **3 (`10,3%`)** — Q10, Q27, Q35 | 2 (`Q18` AHA 2020→2025; `Q24` RDC 15/2012 em revisão) |
| **2019** | 27 (`Q9–Q35`) | 13 (`48,1%`) | 9 (`33,3%`) | 5 (`18,5%`: Q9, Q18, Q20, Q21, Q23) | 13 (`48,1%`) | **6 (`22,2%`)** — Q32 anulada + 5 PB `< 0,20` | **5 (`18,5%`)** — Q10, Q13, Q21, Q24, Q26 | 2 (`Q17` ISO 11140-1 "classe"; `Q25` SAMU 2016/AHA 2018) |
| **2016** | 27 (`Q9–Q35`) | 10 (`37,0%`) | 13 (`48,1%`) | 4 (`14,8%`: Q18, Q20, Q23, Q25) | 9 (`33,3%`) | Não medido (fora dos 5 anos) | **3–4 (`11,1%–14,8%`)** — Q18, Q20, Q25, Q30 | 2 (`Q21` Gaidzinski/COFEN; `Q23` recorte étnico/HAS) |
| **2013** | 27 (`Q9–Q35`) | 12 (`44,4%`) | 15 (`55,6%`) | **0 (`0,0%`)** | 16 (`59,3%`, casos mais curtos) | Não medido (1 anulada no PDF: Q31) | **8–9 (`29,6%–33,3%`)** — Q15, Q19, Q21, Q23, Q28, Q29, Q32, Q34, Q35 | 2 + 2 disc. (`Q14` sigla DST; `Q27` Manchester sem laranja; D3 COFEN 358/2009; D4 "dengue hemorrágica") |

**Evolução temática e de elaboração observada:**
- **2023** concentra casos clínicos mais densos (exames laboratoriais, gasometria, gráficos antropométricos, segurança do paciente, urgência, obstetrícia e APS/SUS) e quase abandonou a asserção-razão (`6,9%`).
- **2019** tem peso maior em gestão, políticas do SUS, saúde do trabalhador e asserção-razão (`18,5%`), além de sofrer com **22,2% de exclusões estatísticas pelo próprio Inep** (veja §4).
- **2016** reflete fortemente a conjuntura da época (Zika/microcefalia em Q14, NASF em Q30, HPV em meninas 9–13 anos em Q25, segurança do paciente e CAPS AD) com menos casos clínicos longos (`33,3%`).
- **2013** mistura forte obsolescência normativa (~1/3 das questões objetivas) com **defeitos de elaboração já presentes à época**: a `Q27` descreve a classificação de Manchester com apenas quatro cores (omitindo a categoria laranja), e a `Q29` fundamenta o enunciado na `Lei nº 10.507/2002`, que já havia sido revogada sete anos antes pela `Lei nº 11.350/2006`.

### 3.2. Mapa das normas e referências alteradas depois de cada edição

| Edição | Questão | Norma / protocolo / dado cobrado na prova | Ato oficial ou referência posterior |
| --- | :---: | --- | --- |
| **2023** | `Q10` | `Resolução COFEN nº 429/2012` (registro de enfermagem) | **Revogada** pela `Resolução COFEN nº 754, de 16/05/2024` (DOU `29/05/2024`). |
| **2023** | `Q27` | RAPS: item I (gabarito D) inclui eMAESM/ambulatórios especializados (`Portaria GM/MS nº 3.588/2017`); item III cita **NASF** | `Portaria GM/MS nº 757, de 21/06/2023` revogou a 3.588/2017 e vedou novas habilitações de eMAESM; `Portaria GM/MS nº 635, de 22/05/2023` substituiu o NASF pelas equipes **eMulti**. |
| **2023** | `Q35` | Gabarito C (e opções B/D/E) prevê encaminhamento ao **NASF** | Substituído pelas equipes **eMulti** pela `Portaria GM/MS nº 635, de 22/05/2023`. |
| **2023** | `Q18` *(obs.)* | Diretrizes `AHA 2020` para RCP em adultos | Sucedidas pelas `AHA 2025 Guidelines for CPR and ECC` (out/2025; relação 30:2, profundidade ≥ 5 cm e 100–120/min foram mantidas). |
| **2019** | `Q10` | `e-SUS Atenção Básica (e-SUS AB)` | Renomeado/reestruturado para **e-SUS APS** após criação da SAPS e programas de cofinanciamento (`Portaria GM/MS nº 2.979/2019` e `Portaria GM/MS nº 3.493/2024`). |
| **2019** | `Q13` | `SAE` e 1ª etapa do Processo de Enfermagem chamada *"histórico"* (`Resolução COFEN nº 358/2009`) | **Revogada** pela `Resolução COFEN nº 736, de 17/01/2024`, que renomeou a 1ª etapa para *"Avaliação de Enfermagem"* e dissociou Processo de Enfermagem de SAE. |
| **2019** | `Q21` | `NR 17` (ergonomia) pré-revisão *(também excluída pelo Inep por PB `< 0,20`)* | Nova redação integral dada pela `Portaria MTP nº 423, de 07/10/2021` (DOU `08/10/2021`), com atualizações até a `Portaria MTE nº 2.141, de 02–03/12/2026`. |
| **2019** | `Q24` | Caso construído em torno da atuação do **NASF** na USF | Substituído pelas equipes **eMulti** (`Portaria GM/MS nº 635, de 22/05/2023`). |
| **2019** | `Q26` | Contexto epidemiológico de perda da certificação do sarampo (2018–2019) | O Brasil recuperou a certificação OPAS/OMS de país livre do sarampo em `12/11/2024` (mantida em nov/2026). |
| **2016** | `Q18` | Cita expressamente `diretrizes de 2015 da AHA` para PCR | Sucedidas pelas diretrizes AHA `2020` e `2025` (o núcleo cobrado sobre retorno completo do tórax não mudou). |
| **2016** | `Q20` | Prontuário Eletrônico do Paciente (PEP): asserção II discute ausência de amparo legal | Marco legal consolidado depois pela `Lei nº 13.787, de 27/12/2018`, e `Resolução COFEN nº 754/2024`. |
| **2016** | `Q25` | Imunização contra HPV em meninas (em 2016 o PNI previa 9–13 anos em **2 doses**) | `Nota Técnica nº 41/2024-CGICI/DPNI/SVSA/MS` (`01/04/2024`) adotou **dose única** para 9–14 anos de ambos os sexos (com estratégia de resgate até 19 anos). |
| **2016** | `Q30` | Questão integralmente dedicada ao modelo e atribuições do **NASF** | Substituído pelas equipes **eMulti** (`Portaria GM/MS nº 635, de 22/05/2023`). |
| **2013** | `Q15` | Calendário vacinal de 2013 para caminhoneiro de 35 anos (febre amarela, hepatite B, influenza) | Febre amarela passou a **dose única** (`Nota Informativa nº 94/2017/CGPNI/DEVIT/SVS/MS`) e cobertura nacional (2020); hepatite B foi universalizada em 2016; caminhoneiros entraram como grupo prioritário de Influenza em 2020. |
| **2013** | `Q19` | `VI Diretrizes Brasileiras de Hipertensão (SBC, 2010)` | Substituídas pelas Diretrizes SBC `2016`, `2020` e pela `Diretriz Brasileira de Hipertensão Arterial – 2025 (SBC)`. |
| **2013** | `Q21` (+ D3) | Cita expressamente `Resolução COFEN nº 358/2009` | **Revogada** pela `Resolução COFEN nº 736, de 17/01/2024`. |
| **2013** | `Q23` | Cita expressamente `diretrizes de 2010 da AHA` em PCR pediátrica | Sucedidas pelas diretrizes AHA `2015`, `2020` e `2025`. |
| **2013** | `Q28` | `Portaria GM/MS nº 3.088/2011` (RAPS) | Consolidada na `PRC nº 3/2017` e alterada pela `Portaria GM/MS nº 3.588/2017`, posteriormente revogada pela `Portaria GM/MS nº 757, de 21/06/2023`. |
| **2013** | `Q29` | Cita `Lei nº 10.507/2002` (ACS) e escolaridade pré-2018 | A `Lei nº 10.507/2002` já havia sido revogada pela `Lei nº 11.350, de 05/10/2006`; a `Lei nº 13.595, de 05/01/2018` passou a exigir ensino médio completo para ACS. |
| **2013** | `Q32` | `Resolução CNS nº 466/2012` (pesquisa com seres humanos) | Novo marco legal federal instituído pela `Lei nº 14.874, de 28/05/2024`, regulamentada pelo `Decreto nº 12.651/2025`. |
| **2013** | `Q34` | `Portaria GM/MS nº 1.580/2012`, `Resolução CIT nº 4/2012` (ciclo 2013–2015) e **Rede Cegonha** | Ciclo de planejamento encerrado; a Rede Cegonha foi reestruturada na **Rede Alyne** pela `Portaria GM/MS nº 5.350, de 12/09/2024`. |
| **2013** | `Q35` | Gerenciamento de RSS sob normas da Anvisa (à época `RDC nº 306/2004`) | `RDC nº 306/2004` foi **revogada** pela `RDC Anvisa nº 222, de 28/03/2018` (a tese da alternativa A sobre responsabilidade do gerador permaneceu). |

**Conclusão operacional de Q3:** mesmo recortando apenas **2023 e 2019**, o risco normativo não é zero (~10% em 2023 e ~19% em 2019). Logo, toda questão de Saúde precisa exibir com clareza o **ano da edição** e um aviso discreto de que normas e protocolos podem ter sido atualizados após aquela prova — e **2013** (~30–33% datadas + erros de formulação) só deve entrar se houver demanda comprovada e revisão editorial de bandeiras de norma.

---

## 4. Microdados oficiais do Inep como diferencial

Todos os números abaixo foram gerados sem armazenamento nem emissão de registros individuais de estudantes pelo script reproduzível [`scripts/analysis/enade_microdados_2027.py`](../../scripts/analysis/enade_microdados_2027.py) (apenas biblioteca padrão Python 3).

### 4.1. Arquivos oficiais corretos (verificados ao vivo em `20/12/2026` no portal `gov.br/inep/.../microdados/enade`, atualizado em `14/12/2026`)

| Edição | URL oficial do Inep (HTTP 200) | Tamanho | Observação técnica crítica |
| :---: | --- | ---: | --- |
| **2018** | `https://download.inep.gov.br/microdados/microdados_enade_2018_LGPD.zip` | 83,97 MB | Sufixo `_LGPD.zip`; contém `arq1` + `arq3` com os 6 vetores (`Z`/`X`). |
| **2019** | `https://download.inep.gov.br/microdados/microdados_enade_2019_LGPD.zip` | 63,20 MB | Sufixo `_LGPD.zip` — **explica o 404 do Claude** em `microdados_enade_2019.zip`. |
| **2021** | `https://download.inep.gov.br/microdados/microdados_enade_2021.zip` | 72,53 MB | Contém `arq1` + `arq3` com os 6 vetores (`Z`/`X`). |
| **2022** | `https://download.inep.gov.br/microdados/microdados_enade_2022_LGPD.rar` | 72,22 MB | **Formato `.rar` (não `.zip`)** e **bug de mascaramento** (veja §4.2). |
| **2023** | `https://download.inep.gov.br/microdados/microdados_enade_2023.zip` | 44,16 MB | Trocou códigos de exclusão no gabarito final de `Z`/`X` para **`8`/`9`**. |
| **2025** | `https://download.inep.gov.br/microdados/microdados_enade_bacharelado_CST_2025.zip` | 48,92 MB | Modelo novo (`DS_VT_GAB_OBJ` / `ESC` / `ACE`, 45 itens, `CO_CADERNO`, 4 opções). |

### 4.2. Verificação dos vetores e dois achados de schema que quebram importadores ingênuos

1. **Todos os 5 anos do recorte (2018–2023) trazem os vetores por questão** em `microdadosAAAA_arq3.txt` (`DS_VT_GAB_OFG_FIN`, `DS_VT_GAB_OCE_FIN`, `DS_VT_ESC_OFG`, `DS_VT_ESC_OCE`, `DS_VT_ACE_OFG`, `DS_VT_ACE_OCE`) e o mapeamento `CO_CURSO → CO_GRUPO` em `microdadosAAAA_arq1.txt`.
2. **Mudança de convenção entre 2022 e 2023:** de 2018 a 2022, `DS_VT_GAB_*_FIN` marca anulação como **`Z`** e exclusão por ponto-bisserial `< 0,20` como **`X`**; em 2023, passou a marcar **`8`** e **`9`**.
3. **Anomalia descoberta em 2022 (`microdados2022_arq3.txt`):** nos três cursos do recorte avaliados em 2022 — **Gastronomia (88)**, **Serviço Social (38)** e **Turismo (29)** — o Inep **manteve as letras `A–E` em `DS_VT_GAB_OCE_FIN`**, mesmo tendo gravado **`9` (excluída por ponto-bisserial `< 0,20`)** em `DS_VT_ACE_OCE` para **12 itens**:
   - Gastronomia 2022: `Q15`, `Q24`, `Q25` (3 itens);
   - Serviço Social 2022: `Q16`, `Q24`, `Q25` (3 itens);
   - Turismo 2022: `Q09`, `Q18`, `Q19`, `Q21`, `Q25`, `Q31` (6 itens).
   - **Regra obrigatória de ingestão:** o parser nunca deve confiar apenas em `DS_VT_GAB_*_FIN`; precisa cruzar `DS_VT_GAB_*_FIN` com os códigos `'8'` e `'9'` em `DS_VT_ACE_*` (já implementado em `classify_item_status()` de `scripts/analysis/enade_microdados_2027.py`).

### 4.3. Enfermagem 2023 (correção do cálculo do Claude) e espelho em Enfermagem 2019

- **Enfermagem 2023 (`CO_GRUPO = 23`):**
  - Há `47.188` linhas com `TP_PR_OB_CE = 555`, porém **7 têm vetores/notas vazios** → **`47.181` participantes com vetores válidos** (+ 14 em branco `TP_PR_OB_CE = 333` + 7 vazios = `47.202`, exatamente igual à Sinopse Estatística do Enade 2023).
  - **Correção aritmética:** a média oficial válida do CE em Enfermagem 2023 é **`51,07%`** (média dos 28 itens válidos), **e não `49%`**. O valor `49%` (`49,30%`) obtido pelo Claude veio de dividir a soma de acertos por `29`, tratando a **`Q17`** (código `9`, excluída pelo Inep por PB `< 0,20`) como erro de todos os `47.181` presentes.
  - Itens citados pelo Claude **confirmados** com precisão: `Q10` (`87,57%` acerto, mais fácil), `Q11` (`30,89%` acerto, mais difícil; `50,56%` marcaram `B`), `Q17` (PDF `D`, microdado `9`, `69,85%` marcaram `E` e apenas `10,15%` marcaram `D`).
- **Enfermagem 2019 (`CO_GRUPO = 23`):**
  - `N_555 = 38.250` presentes com vetores válidos (`N_333 = 16`, total de `41.131` inscritos); média oficial válida no CE = **`39,08%`** (12,0 p.p. abaixo de 2023).
  - **6 de 27 itens do CE (`22,2%`) foram excluídos pelo Inep**: `1` anulada (`Q32`, código `Z`, `41,41%` marcaram `B`) e **`5` desconsideradas por ponto-bisserial `< 0,20`** (`X`):
    - `Q09` (PDF `B`: `26,69%`; mais marcada `A`: `31,07%`);
    - `Q17` (PDF `E`: `23,76%`; mais marcada `B`: `39,21%`);
    - `Q21` (PDF `D`: `26,57%`; mais marcada `B`: `39,67%`);
    - `Q22` (PDF `B`: apenas **`9,71%`**; mais marcada `A`: **`58,24%`**);
    - `Q23` (PDF `C`: apenas **`4,95%`**; mais marcada `A`: **`58,48%`**).
  - Extremos entre as 21 válidas: mais difícil `Q11` (`21,19%` acerto; `50,06%` em `D`); mais fácil `Q24` (`73,47%` acerto).

### 4.4. Dimensionamento completo nas 34 provas do recorte (17 cursos × 2 edições)

| Curso | Ano | `CO_GRUPO` | `N (555)` | Média CE válida | CE total | CE anuladas | CE PB `< 0,20` | CE excluídas (%) | FG anuladas |
| --- | :---: | :---: | ---: | ---: | :---: | :---: | :---: | ---: | :---: |
| Agronomia | 2023 | 17 | 15.681 | 51,62% | 29 | 0 | 4 | 4 (`13,8%`) | 0 |
| Agronomia | 2019 | 17 | 13.631 | 56,07% | 27 | 3 | 2 | 5 (`18,5%`) | 1 |
| Biomedicina | 2023 | 55 | 16.179 | 38,24% | 29 | 0 | 7 | 7 (`24,1%`) | 0 |
| Biomedicina | 2019 | 55 | 10.375 | 47,92% | 27 | 2 | 3 | 5 (`18,5%`) | 1 |
| Educação Física (Bach.) | 2021 | 3501 | 28.543 | 41,77% | 27 | 2 | 6 | 8 (`29,6%`) | 0 |
| Educação Física (Bach.) | 2019 | 3501 | 31.688 | 51,98% | 27 | 1 | 2 | 3 (`11,1%`) | 1 |
| Enfermagem | 2023 | 23 | 47.181 | 51,07% | 29 | 0 | 1 | 1 (`3,4%`) | 0 |
| Enfermagem | 2019 | 23 | 38.250 | 39,08% | 27 | 1 | 5 | 6 (`22,2%`) | 1 |
| Engenharia Florestal | 2023 | 6405 | 1.461 | 43,98% | 29 | 1 | 2 | 3 (`10,3%`) | 0 |
| Engenharia Florestal | 2019 | 6405 | 1.857 | 44,21% | 27 | 0 | 3 | 3 (`11,1%`) | 1 |
| Estética e Cosmética (CST) | 2023 | 95 | 7.329 | 47,57% | 29 | 0 | 6 | 6 (`20,7%`) | 0 |
| Estética e Cosmética (CST) | 2019 | 95 | 5.283 | 53,80% | 27 | 0 | 2 | 2 (`7,4%`) | 1 |
| Farmácia | 2023 | 19 | 23.327 | 42,82% | 29 | 0 | 2 | 2 (`6,9%`) | 0 |
| Farmácia | 2019 | 19 | 16.619 | 49,95% | 27 | 2 | 3 | 5 (`18,5%`) | 1 |
| Fisioterapia | 2023 | 36 | 22.949 | 54,92% | 29 | 0 | 3 | 3 (`10,3%`) | 0 |
| Fisioterapia | 2019 | 36 | 21.512 | 37,93% | 27 | 1 | 7 | 8 (`29,6%`) | 1 |
| Fonoaudiologia | 2023 | 27 | 2.367 | 45,85% | 29 | 0 | 4 | 4 (`13,8%`) | 0 |
| Fonoaudiologia | 2019 | 27 | 2.425 | 56,31% | 27 | 2 | 3 | 5 (`18,5%`) | 1 |
| Gastronomia (CST) | 2022 | 88 | 3.607 | 48,64% | 27 | 0 | 3* | 3 (`11,1%`) | 0 |
| Gastronomia (CST) | 2018 | 88 | 4.582 | 52,98% | 27 | 1 | 4 | 5 (`18,5%`) | 0 |
| Medicina Veterinária | 2023 | 5 | 18.083 | 48,60% | 29 | 0 | 8 | 8 (`27,6%`) | 0 |
| Medicina Veterinária | 2019 | 5 | 13.734 | 52,11% | 27 | 1 | 1 | 2 (`7,4%`) | 1 |
| Nutrição | 2023 | 28 | 19.941 | 51,12% | 29 | 0 | 6 | 6 (`20,7%`) | 0 |
| Nutrição | 2019 | 28 | 20.410 | 48,59% | 27 | 0 | 3 | 3 (`11,1%`) | 1 |
| Odontologia | 2023 | 6 | 23.272 | 49,06% | 29 | 1 | 4 | 5 (`17,2%`) | 0 |
| Odontologia | 2019 | 6 | 17.039 | 60,06% | 27 | 1 | 4 | 5 (`18,5%`) | 1 |
| Radiologia (CST) | 2023 | 69 | 2.326 | 45,63% | 29 | 0 | 4 | 4 (`13,8%`) | 0 |
| Radiologia (CST) | 2019 | 69 | 2.587 | 46,60% | 27 | 0 | 7 | 7 (`25,9%`) | 1 |
| Serviço Social | 2022 | 38 | 16.030 | 42,91% | 27 | 0 | 3* | 3 (`11,1%`) | 0 |
| Serviço Social | 2018 | 38 | 21.332 | 43,31% | 27 | 0 | 0 | 0 (`0,0%`) | 0 |
| Turismo | 2022 | 29 | 1.919 | 52,70% | 27 | 0 | 6* | 6 (`22,2%`) | 0 |
| Turismo | 2018 | 29 | 2.696 | 53,21% | 27 | 0 | 5 | 5 (`18,5%`) | 0 |
| Zootecnia | 2023 | 51 | 3.112 | 52,07% | 29 | 1 | 9 | 10 (`34,5%`) | 0 |
| Zootecnia | 2019 | 51 | 2.650 | 44,21% | 27 | 0 | 7 | 7 (`25,9%`) | 1 |
| **TOTAL (34 provas)** | — | — | **253.307** *(últ. ed.)* | — | **944** | **20** | **139** | **159 (`16,84%`)** | **14 pos. (1 única: FG 2019 Q1)** |

*\* Em 2022, os 12 itens assinalados mantêm letra `A–E` em `DS_VT_GAB_OCE_FIN`, mas trazem código `'9'` em `DS_VT_ACE_OCE`.*

**Dimensionamento exato de itens e avisos:**
- **Itens no recorte de 34 provas (correção de "cerca de 1.300 itens"):** são **`944` objetivas únicas de CE** (`13×29 + 21×27`) + **`285` posições de FG** (`13×9 + 21×8`, que deduplicam em **`41` objetivas únicas de FG** nos 5 anos) = **`1.229` posições objetivas brutas** (**`985` objetivas únicas**), mais **`131` posições discursivas** (`13×2 + 21×5`, que deduplicam em **`76` CE + `9` FG = `85` discursivas únicas**) = **`1.360` posições brutas** ou **`1.070` itens únicos**.
- **Peso dos avisos:** **quase 1 em cada 6 questões de CE (`16,84%` = `159/944`)** não contou na nota oficial do Inep — e **87,4% dessas exclusões (`139/159`) são invisíveis para quem só lê o PDF do gabarito definitivo** porque vieram do filtro de ponto-bisserial `< 0,20`. Em Zootecnia 2023 chega a **34,5%** (10 de 29 itens); em Educação Física 2021 e Fisioterapia 2019, **29,6%** (8 de 27). Isso comprova que os microdados não são mero enfeite visual: protegem o estudante contra 139 itens estatisticamente defeituosos.

**Como reproduzir:**

```bash
python3 scripts/analysis/enade_microdados_2027.py \
  --microdados-dir /caminho/local/dos/microdados \
  --include-2025-fg
```

*(Baixar os 6 arquivos das URLs em §4.1 e extrair `microdados_enade_2022_LGPD.rar` em `extracted_2022/` com `unar` ou `7z`; nenhum dado de estudante é gravado.)*

---

## 5. Concorrência (recaptura independente em `20/12/2026`)

Nenhum número abaixo foi reaproveitado da análise anterior do Gemini sem re-checagem direta na data de hoje (`20/12/2026`).

| Concorrente / Portal | O que oferece de ENADE Saúde/Agrárias (`20/12/2026`) | Formato e anos | Acesso | Mostra dificuldade ou desempenho real por questão? |
| --- | --- | --- | --- | --- |
| **Gran Questões** (`questoes.grancursosonline.com.br/provas?orgaos=17677`) | `74` provas do ENADE catalogadas, incluindo 2023 completo de Saúde/Agrárias (Agronomia, Biomedicina, Enfermagem, Eng. Florestal, Estética e Cosmética, Farmácia, Fisioterapia, Fonoaudiologia, Med. Veterinária, Nutrição, Odontologia, Radiologia, Zootecnia), 2022 (Gastronomia, Serviço Social, Turismo) e 2021 (Ed. Física). | Interativo + download de PDF; 2021–2023 e edições anteriores. | Paywall (Assinatura Ilimitada) para recursos completos. | **Não** mostra microdados oficiais do Inep nem exclusões por PB `< 0,20`. |
| **TEC Concursos** (`tecconcursos.com.br/orgaos/enade`) | `10.818` questões em `504` provas do ENADE cobrindo cursos de Saúde e Agrárias (ex.: Nutrição 2023, Fisioterapia 2019, Agronomia/Zootecnia/Serviço Social 2004, até 2025). Apenas **`354` questões comentadas (`3,27%`)**. | Banco interativo por prova/assunto; 2004–2025. | Paywall por assinatura. | Exibe apenas *"Compare-se com a comunidade"* (estatística dos próprios usuários do TEC). **Não** exibe microdados do Inep nem PB `< 0,20`. |
| **QConcursos** (`qconcursos.com/questoes-de-concursos/bancas/inep`) | Indexa banca INEP (incluindo ENADE 2025/2026 e ENAMED 2026). *Limitação: contagem exata de provas de ENADE Saúde não foi acessível via fetch público por paginação/proteção anti-bot.* | Banco interativo + comentários de comunidade/professores. | Freemium (limite de 10 questões/dia no plano gratuito). | Estatísticas de acerto são calculadas sobre **usuários do próprio QConcursos** (verificado em captura de referência `18/12/2026`), não dos microdados do Inep. |
| **PlayEnade** (`playenade.com.br`) | Plataforma preparatória voltada a gestores/IES com questões inéditas comentadas, gamificação e relatórios institucionais. | App/web institucional (questões próprias). | **Fechado B2B** (demo exige e-mail corporativo). | **Não** — foco em questões inéditas e métricas internas da IES, não microdados do Inep por item oficial. |
| **STUD** (`stud.com.br/simulado/concurso/enade-...`) | Páginas SEO programáticas listando `73` "cargos" do ENADE. **Achado crítico:** ao abrir o simulado *Farmácia/ENADE* (captura `14/12/2026`, rechecada `20/12/2026`), entrega questões aleatórias de concursos públicos (FGV, FUNDATEC, IDECAN, VUNESP, IBADE, IBFC, FCC) — **não são questões oficiais do ENADE**. | Simulado genérico reciclado. | Grátis sem cadastro (10 q/dia). | **Não.** |
| **Qstione** (`qstione.com.br`) | Software de gestão de provas e bancos de itens para IES (ex.: Afya, UniFOA). | Gestão institucional de avaliações. | **Fechado B2B.** | **Não** é banco aberto ao estudante. |
| **Estratégia MED / SanarMed / Sanar Saúde** | Foco comercial em **ENAMED (Medicina)**, residências e concursos públicos de Saúde. | Bancos e cursos pagos / app Sanar Saúde para concursos. | Pago (ENAMED/Med) ou freemium focado em concursos. | **Não** cobrem ENADE 2027 aberto com microdados do Inep. |
| **Estuda.com** (`estuda.com/enade/`) | Apenas página editorial/guia informativo sobre o ENADE; produto real é focado em ENEM e vestibulares. | Conteúdo editorial. | — | **Não.** |
| **OK Passei** (`okpassei.com`) | Homepage capturada em `20/12/2026` (`OK, passei! · Estudos para concursos e provas`), sem referência a ENADE Saúde/Agrárias no HTML inicial. *Limitação: páginas internas bloqueadas ao fetch automatizado.* | Não verificável internamente nesta sessão. | Não verificável internamente. | Sem evidência de uso de microdados do Inep. |

**Conclusão competitiva:** em `20/12/2026`, **nenhum concorrente verificado exibe `% de acerto` oficial no Brasil, distribuição real por alternativa nem o aviso das 139 questões desconsideradas por ponto-bisserial `< 0,20` a partir dos microdados do Inep.** Para o estudante e para coordenações de curso, esse é o diferencial mais concreto e defensável do Caderno frente a Gran, TEC e QConcursos.

---

## 6. Recomendação para janeiro de 2027 e métrica de expansão

### 6.1. O que manter, o que cortar e o que fazer em outra ordem

O recorte de **2 edições recentes por curso** é o teto certo de profundidade histórica para o lançamento — **mas não deve ser executado como um bloco único de 34 provas sem resolver três pré-requisitos e sem dividir em duas ondas.**

**Pré-requisitos técnicos antes de escalar a importação:**
1. **Elevar o teto de `10 MiB` para `50 MiB`** em `migrations/005_official_sources.sql:10`, `scripts/lib/source-download.mjs:4` e `scripts/lib/derived-question-text.mjs:88,124` — hoje **6 das 34 provas** falham no download/validação (`Agronomia 2023` = 39,47 MiB; `Gastronomia 2022` = 12,17 MiB; `Turismo 2022` = 12,11 MiB; `Engenharia Florestal 2023` = 11,87 MiB; `Serviço Social 2022` = 11,77 MiB; `Turismo 2018` = 10,32 MiB).
2. **Corrigir `ANULADA` → `ANULAD[AO]`** em `scripts/lib/extraction-classification.mjs:47` (necessário não só em 2013, mas também em gabaritos definitivos recentes como `2025_admin_gb1.pdf`, que traz `19 ANULADO`).
3. **Cadastrar o blueprint da Era 2 (2023: 38 objetivas, 5 alternativas, FG 1–9 / CE 10–38)** e o armazenamento de agregados dos microdados com leitura cruzada de `DS_VT_GAB_*_FIN` + `DS_VT_ACE_*` (por causa dos 12 itens não mascarados de 2022).

**Ordem recomendada de publicação:**

1. **Onda 1 (janeiro/2027 — 10 cursos que concentram `91,27%` da demanda = `231.166 / 253.307` concluintes válidos):**
   - *Sublote 1A (8 cursos sem nenhum PDF `> 10 MiB`, podem começar extração imediatamente = `78,75%` da demanda):* **Enfermagem** (47.181), **Educação Física** (28.543), **Farmácia** (23.327), **Odontologia** (23.272), **Fisioterapia** (22.949), **Nutrição** (19.941), **Medicina Veterinária** (18.083) e **Biomedicina** (16.179).
   - *Sublote 1B (assim que o limite de 10 MiB subir = fecha `91,27%`):* **Serviço Social** (16.030) e **Agronomia** (15.681).
2. **Onda 2 (fechamento da meta dos 17 cursos — `8,73%` restantes = `22.141` concluintes):** Estética e Cosmética CST (7.329), Gastronomia CST (3.607), Zootecnia (3.112), Fonoaudiologia (2.367), Radiologia CST (2.326), Turismo (1.919) e Engenharia Florestal (1.461).
3. **Formação Geral do modelo novo (ajustada aos fatos de §1.3):**
   - **FG 2025 (definitiva + microdados):** publicar as **15 questões de Bacharelado** nos 14 bacharelados e as **15 questões de CST** nos 3 tecnólogos (Estética e Cosmética, Gastronomia, Radiologia) — nunca misturar nem omitir a segunda prova.
   - **FG 2026 (unificada, 15 questões):** publicar **somente com selo visível de `"Gabarito preliminar Inep — sujeito a alteração até 30/04/2027"`** e tarefa agendada para atualizar o gabarito final em maio/2027 e os microdados após `30/08/2027`.
4. **Microdados e sinalização normativa no dia 1:**
   - Exibir `% de acerto oficial no Brasil` e `alternativa mais marcada` nas questões válidas de 2018–2023 e FG 2025.
   - Diferenciar visualmente os dois avisos de exclusão (`Anulada pelo Inep` vs. `Desconsiderada na nota oficial por baixo poder discriminatório — ponto-bisserial < 0,20`), omitindo `% de acerto` nas 159 excluídas e mostrando a distribuição real das escolhas.
   - Exibir carimbo editorial discreto nas provas de Saúde (`"Edição AAAA — verifique normas e protocolos vigentes"`).
5. **O que cortar ou adiar:**
   - **Cortar 2010** do plano (baixo valor prático, texto cifrado, numeração corrida, gabarito sem "definitivo", alta obsolescência normativa).
   - **Adiar a Premissa 4** (classificação por matriz 2027 e simulados no tamanho do modelo novo) para **abril–maio/2027**, após a publicação oficial das 17 portarias de diretrizes pelo Inep. Até lá, oferecer estudo por edição e por componente (FG/CE), sem inventar taxonomia de 2027 nem disfarçar questões de 5 alternativas como se fossem do formato de 4 alternativas.
   - **Manter bloqueio de explicação comentada em Saúde sem revisor habilitado** (coerente com D25): lançar com Camada 1 oficial completa (recorte + transcrição conferida + gabarito + padrão de resposta discursivo + microdados).

### 6.2. Métrica agregada e sem dado pessoal para decidir se `2016` e `2013` entram depois

Para respeitar integralmente D28 (sem exigir conta, mínimo de dados, LGPD) e evitar decisões no achismo, a entrada de `2016` e `2013` deve ser decidida **por curso**, nunca para os 17 de uma vez, usando **apenas contadores agregados por `(course_slug, mes)` sem IP, sem ID de usuário e sem cookie de rastreio**:

1. **Indicador 1 — Esgotamento real do banco de 2 edições (`bank_exhaustion_70pct`):** o navegador já guarda o progresso de estudo localmente (`localStorage`); quando a pessoa atingir `≥ 70%` das questões válidas do CE das 2 edições de um curso (~35 a 40 questões), dispara **um único ping anônimo por curso/dispositivo** (guardando apenas a flag booleana local `sent=true` para não contar duas vezes) que incrementa `+1` em um contador mensal no banco: `(course_slug, year_month, exhaustion_70_count)`.
2. **Indicador 2 — Conclusões mensais do CE do curso (`ce_sessions_completed`):** contador agregado no servidor de sessões/cadernos do CE concluídos naquele curso e mês (sem associar a conta ou IP).
3. **Indicador 3 — Pedido explícito de acervo histórico (`want_older_editions_count`):** botão discreto no fim da lista de edições do curso (*"Precisa de mais provas antigas deste curso?"*) que incrementa `+1` no contador agregado mensal com rate-limit em memória.

**Regra de decisão (gatilhos objetivos em janela móvel de 60 dias):**
- **Liberar `2016` no curso** quando o curso atingir simultaneamente: **(a)** `≥ 150` eventos de esgotamento (`bank_exhaustion_70pct`) **OU** `≥ 300` sessões de CE concluídas, **E (b)** `≥ 30` cliques em *"Precisa de mais provas antigas"*.
- **Liberar `2013` no curso** somente se, após 60 dias com `2016` publicada, o curso repetir o gatilho de esgotamento (`≥ 70%` do CE de 3 edições) **E** houver revisão de bandeiras de norma desatualizada (visto que em Enfermagem 2013 ~30–33% dos itens têm norma alterada).

*(Governança — D34 / `COLLABORATION.md §6`: a introdução de qualquer contador agregado novo no servidor constitui regra de produto/telemetria e depende de autorização explícita de Gabriel antes da implementação.)*

---

## 7. Verificação ponto a ponto: premissas e medições do Claude

| Premissa / Medição do Claude | Veredito | Evidência primária verificada (`20/12/2026`) |
| --- | :---: | --- |
| **Premissa 1:** Publicar em janeiro só as 2 edições mais recentes de cada curso: 34 provas, cerca de 1.300 itens. | **Corrige** | O recorte histórico de 2 edições é adequado, mas (a) são **985 objetivas únicas** (`944` CE + `41` FG) e **85 discursivas únicas** (**`1.070` itens únicos**; `1.229` posições objetivas brutas e `1.360` com discursivas); (b) **6 das 34 provas** superam o limite rígido de `10 MiB` (`Agronomia 2023` = 39,47 MiB; `Gastronomia 2022`; `Turismo 2022/2018`; `Eng. Florestal 2023`; `Serviço Social 2022`), bloqueando o lote completo sem migration/ajuste prévio; (c) os 10 maiores cursos concentram **91,3%** dos `253.307` presentes válidos, justificando entrega em duas ondas. |
| **Premissa 2:** Pôr nos 17 cursos a Formação Geral do modelo novo: 15 questões de 2026 e 15 de 2025. | **Corrige** | Dois erros factuais: (a) em **2025** houve **duas provas de FG distintas** (`Portaria Inep nº 339/2025` para Bacharelados, `CADBCABCABADACB`, e `Portaria nº 340/2025` para CSTs, `CBAACDCDDBBDCDA`), já definitivas e com microdados (`14/12/2026`); os 17 cursos têm 14 Bacharelados + 3 CSTs; (b) em **2026**, o gabarito oficial (`2026_cc_gb1.pdf`, `2026_ads_gb1.pdf`) ainda é **`GABARITO PRELIMINAR`** até **`30/04/2027`** (`Edital nº 61/2026`, item 1.3 XXIV). |
| **Premissa 3:** Mostrar `% acerto` e alternativa mais marcada dos microdados do Inep; avisar quando o Inep anulou ou desconsiderou a questão. | **Confirma com ressalva técnica** | **Confirmado como diferencial único** — nenhum concorrente verificado em `20/12/2026` oferece isso, e **159/944 itens de CE (`16,84%`)** foram excluídos (20 anulados + 139 por PB `< 0,20`). **Ressalva crítica:** em `2022`, o Inep manteve letras `A–E` em `DS_VT_GAB_OCE_FIN` em **12 itens excluídos** (`DS_VT_ACE_OCE = '9'`), exigindo leitura cruzada dos dois vetores; e `2022` é distribuído em `.rar`. |
| **Premissa 4:** Quando o Inep publicar a matriz de referência de 2027, classificar as questões antigas por ela e montar simulados no tamanho do modelo novo. | **Corrige (prazo e método)** | As 17 matrizes de 2027 não existem; pelo calendário de 2026 (`Portarias nº 155–172`, `14/04/2026`), devem sair só em **abril/2027**. Além disso, montar simulados "no tamanho do modelo novo" misturando questões históricas de **5 alternativas** sem sinalizar a diferença para o padrão de **4 alternativas** (2025/2026) induz erro de expectativa. Deve ficar para a fase pós-portarias (abril–maio/2027). |
| **Premissa 5:** Deixar 2016 e 2013 para depois, condicionados ao uso, e tirar 2010 do plano. | **Confirma** | Em Enfermagem, 2013 já tem **~30–33%** de itens com norma/protocolo alterado + defeitos de elaboração (`Q27` Manchester sem laranja; `Q29` cita `Lei 10.507/2002` já revogada em 2006); 2010 soma texto cifrado, numeração corrida 1–40 e gabarito sem "definitivo". Condicionar 2016/2013 a métrica agregada por curso (§6.2) evita desperdício editorial. |
| **Premissa 6:** Não publicar explicação comentada em Saúde sem revisor habilitado. | **Confirma** | Coerente com D25 e reforçado pela taxa de alteração normativa encontrada até em 2023 (`~10%`) e 2019 (`~19%`), onde comentários gerados por IA tendem a justificar gabaritos sobre normas já revogadas (`COFEN 429/2012`, `COFEN 358/2009`, `NASF`, `eMAESM`). |
| **Medição — Portaria Inep nº 359/2025 define o modelo novo (15 FG + 30 CE + 1 disc).** | **Refuta** | A `Portaria Inep nº 359/2025` (DOU `30/05/2025`, Seção 1, pp. 87–94), em seu **Art. 38**, delega estrutura e tempo ao edital específico. Quem definiu 15 FG + 30 CE + 1 disc foram as `Portarias Inep nº 339/340/2025` (e portarias de área 2025), a `Portaria Inep nº 154/2026` (DOU `16/04/2026`) e o `Edital nº 61/2026`. Além disso, **4 alternativas já existiam em 2025** (não apenas em 2026). |
| **Medição — Enfermagem 2023 nos microdados (`47.188`, média `49%`, Q10 `88%`, Q11 `31%`/`51% B`, Q17 código `9`/`70% E`).** | **Corrige** | Confirma `Q10` (`87,57%`), `Q11` (`30,89%` / `50,56% B`) e `Q17` (código `9` / `69,85% E`). **Corrige dois números:** `47.188` inclui **7 linhas `555` com vetores vazios** (`47.181` válidos), e a **média oficial válida é `51,07%`**, não `49%` (`49,30%` contou a `Q17` excluída como erro). |
| **Medição — `microdados_enade_2019.zip` deu 404.** | **Confirma e resolve** | O endereço oficial correto no portal do Inep é `microdados_enade_2019_LGPD.zip` (`63,20 MB`, HTTP 200), assim como `2018_LGPD.zip` e `2022_LGPD.rar`. |
| **Medição — Extrator em Enfermagem (2023/2019 sem mudar código; 2013 `"ANULADO"`; 2016 rodapé; 2010 cifrado/corrido/sem definitivo).** | **Confirma parcialmente** | **Confirmados diretamente nos PDFs e no código:** 2013 `Q31` escreve `ANULADO` e `scripts/lib/extraction-classification.mjs:47` só casa `ANULADA`; 2010 tem numeração `1–40`, itálico cifrado e cabeçalho sem `DEFINITIVO`; em 2016 o cabeçalho/rodapé aparece em `y = 38–70` e `766–786`. **Limitação:** `extract-questions.mjs` não foi re-executado nesta análise sobre os 4 cadernos de Enfermagem nem sobre as outras 30 provas (e 6 das 34 travam antes da extração no limite de `10 MiB`). |

---

## 8. Riscos e o que ficou sem resposta

### Riscos abertos
1. **Incerteza normativa de 2027:** até `20/12/2026` não há Portaria MEC nem Edital do Enade 2027 nem as 17 matrizes do CE. Embora a Portaria 154/2026 fixe a Formação Geral (15 objetivas, 4h), qualquer mudança no CE ou na lista de alternativas (4 vs. 5) exigirá ajuste quando o edital sair.
2. **Gabarito preliminar do ENADE 2026:** até `30/04/2027`, questões da FG 2026 podem ter gabarito alterado ou anulado; publicar sem selo de preliminar e sem agenda de atualização em maio/2027 cria risco de erro factual na plataforma.
3. **Normas revogadas mesmo nas edições recentes de Saúde:** em Enfermagem 2023 (`10,3%`) e 2019 (`18,5%`) já existem questões sobre normas substituídas (`COFEN 429/2012`, `COFEN 358/2009`, `NASF`, `eMAESM`). Sem o selo permanente de ano da edição, estudantes podem tomar uma regra de 2019/2023 como vigente em 2027.
4. **Bug de 2022 nos microdados do Inep:** qualquer pipeline futuro que importe `2022` olhando apenas `DS_VT_GAB_OCE_FIN` omitirá os **12 itens excluídos** de Gastronomia, Serviço Social e Turismo (`DS_VT_ACE_OCE = '9'`).
5. **Conflito de marca e domínio (`cadernocc.com.br`):** conforme já apontado em [`ENADE-2027-EXPANSION.md`](../ENADE-2027-EXPANSION.md#7-marca-e-domínio-ao-sair-de-computação), o sufixo `CC` gera atrito ao levar 17 cursos de Saúde, Agrárias e Sociais Aplicadas a estudantes e coordenações; a decisão de marca/domínio guarda-chuva segue em aberto (D27).
6. **Limitação técnica de ingestão (`10 MiB`):** 6 provas do recorte de 34 (incluindo Agronomia 2023 e Serviço Social 2022, ambos no top 10 de demanda) não passam pelo downloader nem pelo banco atuais sem elevar o teto para `50 MiB`.

### O que ficou sem resposta (e não foi inventado)
- **Obsolescência normativa dos outros 16 cursos:** a auditoria questão a questão foi executada integralmente nas 110 questões de CE de **Enfermagem** (conforme pedido em Q3). Cursos com forte carga regulatória — como **Farmácia** (RDCs da Anvisa), **Serviço Social** (legislação socioassistencial), **Nutrição** (guias/RDCs) e **Medicina Veterinária** (normas do MAPA) — podem ter taxas de atualização normativa iguais ou superiores às de Enfermagem, ainda não medidas individualmente.
- **Execução real do extrator nas 34 provas:** o script `extract-questions.mjs` não foi executado sobre os cadernos de 2018–2023 das 17 áreas (esta tarefa é estritamente documental); podem surgir layouts específicos de tabela, imagem ou rodapé em outros cursos além de Enfermagem.
- **Contagem exata de provas de ENADE Saúde no QConcursos e páginas internas do OK Passei:** o fetch automatizado encontrou paginação/proteção anti-bot no QConcursos e bloqueio nas páginas internas do OK Passei em `20/12/2026`; os dados foram registrados como não verificáveis internamente em vez de estimados.
- **Uso real medido em campo (entrevistas com coordenações/estudantes):** por regra desta análise, nenhuma IES, docente ou empresa foi contatada; o diagnóstico de Q2 baseia-se exclusivamente em documentos e páginas públicas capturadas em `20/12/2026`.
