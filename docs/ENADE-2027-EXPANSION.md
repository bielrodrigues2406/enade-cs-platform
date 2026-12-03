# Expansão ENADE 2027 — Dossiê de Inventário, Demanda e Arquitetura (`PAN-ENADE1`)

Data da auditoria: 02/12/2026 · Escopo: preparação de expansão multiexame sem alterar API, migrations ou interface em andamento.

> [!NOTE]
> Este dossiê responde à tarefa `PAN-ENADE1` do panorama de expansão com evidência primária coletada diretamente nas páginas oficiais do Inep (`gov.br/inep`), nas **Sinopses Estatísticas do Enade 2023 e 2022** e na inspeção local de cadernos e gabaritos oficiais (`.pdf`). Nenhum número de inscritos, link de prova ou diretriz foi estimado ou inventado; onde o dado oficial não estava publicado no portal de Sinopses (Educação Física Bacharelado 2021), a lacuna é declarada explicitamente.

---

## 1. Por que olhar para o ENADE 2027 agora (e como se encaixa na sequência do produto)

A prova do **ENADE 2026** (Computação, Engenharias e afins — Portaria MEC nº 276/2026) ocorreu em **29/11/2026**. O próximo ciclo desse bloco de bacharelados/CST de Computação só volta em **2029**. Já o **ENADE 2027** acontece em cerca de **11 meses** e mobiliza um universo de concluintes **mais de 12× maior** que Ciência da Computação.

A sequência de produto mantém rigor de foco sem perder a ambição nacional:

1. **Curto prazo imediato (Computação 100% fechada):** concluir o piloto **POSCOMP 2022–2026** (e depois histórico 2002–2019), completar a trilha **PND Computação** e incorporar os cursos irmãos de TI no ENADE (Sistemas de Informação, Engenharia de Computação, ADS, Redes de Computadores e Gestão de TI) — tudo dentro do domínio técnico já dominado e da marca `cadernocc.com.br`.
2. **Próxima grande onda nacional (ENADE 2027 — foco deste dossiê):** entrar com antecedência de meses antes da prova nos cursos de maior volume do ciclo 2027, estreando a arquitetura de múltiplos cursos (`exam_course` / `exam_track` / `question_area`, `ADR-018`) com acervo oficial verificado desde o dia 1.
3. **Ondas seguintes (2028+ e verticais paralelas):** ENADE 2028 (Direito: 136 mil inscritos; Administração: 119 mil; Ciências Contábeis: 67 mil; Psicologia: 44 mil — dados da Sinopse 2022), **Concursos de TI / gerais** e, mediante governança clínica própria, **ENAMED (Medicina)**.

---

## 2. As 17 áreas oficiais do ENADE 2027 e demanda medida pelo Inep

O **Edital Inep nº 160, de 19 de outubro de 2026** (chamada pública para o Banco Nacional de Itens — BNI-ES) confirmou as **17 áreas de avaliação** do Enade 2027 (14 bacharelados e 3 cursos superiores de tecnologia). **Medicina não integra mais o ciclo trienal comum do Enade**: passou a ser avaliada anualmente pelo **ENAMED** (unificado à nota objetiva do ENARE, 100 questões clínicas em 5 h), que exige trilha, formato e curadoria próprios (`PAN-MED1`).

Os números de **IES, Cursos, Concluintes Inscritos e Participantes** abaixo foram extraídos diretamente da **Tabela 1.1** da *Sinopse Estatística do Enade 2023* (`enade_2023.zip`) e da *Sinopse Estatística do Enade 2022* (`enade_2022.zip`, para Serviço Social, Gastronomia e Turismo, que migraram de ciclo em 2027). O inventário completo de URLs está em [`data/enade-2027-sources.json`](../data/enade-2027-sources.json).

| # | Curso (slug `exam_course`) | Modalidade | Grande área | Ref. Inep | IES | Cursos | Inscritos | Participantes (%) | Edições 2010–2023 no Inep | Docs HTTP 200 |
| --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: | --- | ---: |
| 1 | **Enfermagem** (`enfermagem`) | Bacharelado | Saúde | 2023 | 816 | 976 | **53.056** | 47.202 (89,0%) | 2023, 2019, 2016, 2013, 2010 (+07/04) | 15 |
| 2 | **Farmácia** (`farmacia`) | Bacharelado | Saúde | 2023 | 490 | 590 | **26.024** | 23.332 (89,7%) | 2023, 2019, 2016, 2013, 2010 (+07/04) | 15 |
| 3 | **Fisioterapia** (`fisioterapia`) | Bacharelado | Saúde | 2023 | 579 | 711 | **25.631** | 22.957 (89,6%) | 2023, 2019, 2016, 2013, 2010 (+07/04) | 15 |
| 4 | **Odontologia** (`odontologia`) | Bacharelado | Saúde | 2023 | 415 | 452 | **24.522** | 23.278 (94,9%) | 2023, 2019, 2016, 2013, 2010 (+07/04) | 15 |
| 5 | **Nutrição** (`nutricao`) | Bacharelado | Saúde | 2023 | 480 | 621 | **23.513** | 19.958 (84,9%) | 2023, 2019, 2016, 2013, 2010 (+07/04) | 15 |
| 6 | **Serviço Social** (`servico-social`) | Bacharelado | Sociais Aplicadas | 2022 | 259 | 310 | **22.441** | 16.044 (71,5%) | 2022, 2018, 2016, 2013, 2010 (+07/04) | 15 |
| 7 | **Medicina Veterinária** (`medicina-veterinaria`) | Bacharelado | Agrárias | 2023 | 326 | 362 | **19.950** | 18.088 (90,7%) | 2023, 2019, 2016, 2013, 2010 (+07/04) | 15 |
| 8 | **Biomedicina** (`biomedicina`) | Bacharelado | Saúde | 2023 | 381 | 503 | **19.262** | 16.193 (84,1%) | 2023, 2019, 2016, 2013, 2010 (+07) | 15 |
| 9 | **Agronomia** (`agronomia`) | Bacharelado | Agrárias | 2023 | 299 | 414 | **17.670** | 15.688 (88,8%) | 2023, 2019, 2016, 2013, 2010 (+07/04) | 15 |
| 10 | **Educação Física** (`educacao-fisica`) | Bacharelado | Saúde | 2021 | n/d* | n/d* | n/d* | n/d* | 2021, 2019, 2016, 2013, 2010 (+07/04) | 14 |
| 11 | **Estética e Cosmética** (`estetica-e-cosmetica`) | CST | Saúde | 2023 | 242 | 311 | **10.256** | 7.348 (71,6%) | 2023, 2019, 2016 | 9 |
| 12 | **Gastronomia** (`gastronomia`) | CST | Sociais Aplicadas | 2022 | 171 | 208 | **5.967** | 3.617 (60,6%) | 2022, 2018, 2015 | 9 |
| 13 | **Radiologia** (`radiologia`) | CST | Saúde | 2023 | 98 | 120 | **3.646** | 2.336 (64,1%) | 2023, 2019, 2016, 2013, 2010 (+07) | 15 |
| 14 | **Zootecnia** (`zootecnia`) | Bacharelado | Agrárias | 2023 | 88 | 111 | **3.558** | 3.113 (87,5%) | 2023, 2019, 2016, 2013, 2010 (+07/04) | 15 |
| 15 | **Turismo** (`turismo`) | Bacharelado | Sociais Aplicadas | 2022 | 68 | 83 | **2.707** | 1.922 (71,0%) | 2022, 2018, 2015, 2012 | 12 |
| 16 | **Fonoaudiologia** (`fonoaudiologia`) | Bacharelado | Saúde | 2023 | 73 | 74 | **2.516** | 2.368 (94,1%) | 2023, 2019, 2016, 2013, 2010 (+04) | 15 |
| 17 | **Engenharia Florestal** (`engenharia-florestal`) | Bacharelado | Agrárias | 2023 | 54 | 60 | **1.713** | 1.461 (85,3%) | 2023, 2019, 2017*, 2014 | 11 |

\* Notas de auditoria:
- **Educação Física (Bacharelado):** a última aplicação foi em 2021 (o portal de Sinopses Estatísticas do Inep publica ZIPs somente para 2022 e 2023; o Relatório Síntese 2021 existe em PDF separado de 35,3 MB e precisa ser conferido quando o curso for priorizado). Na página de 2013 falta o Padrão de Resposta discursivo.
- **Engenharia Florestal:** migrou do ciclo de Engenharias (`2014`, `2017`) para Agrárias (`2019`, `2023`); na página oficial de 2017 do Inep constam apenas gabarito e padrão de resposta, sem o PDF do caderno de prova.
- **Volume consolidado:** somente as 16 áreas com Sinopse publicada somam **262.432 concluintes inscritos** por edição (passando de ~290 mil com Educação Física Bacharelado). Os **5 maiores cursos de Saúde** (**Enfermagem, Farmácia, Fisioterapia, Odontologia e Nutrição**) concentram **152.746 inscritos (58,2% do ciclo)** com taxa de presença entre 84,9% e 94,9%.

---

## 3. Descobertas técnicas críticas na auditoria dos 235 PDFs oficiais

A inspeção direta das páginas do Inep (`2010`–`2023`), de `HEAD` nos **235 documentos canônicos** (`78` provas, `79` gabaritos definitivos, `78` padrões de resposta discursiva — excluídos cadernos `Ledor`, `Ampliada` e `Super Ampliada`) e de 4 pares reais baixados localmente (`Enfermagem 2023`, `Fisioterapia 2023`, `Farmácia 2023`, `Serviço Social 2022`) revelou **quatro achados que mudam diretamente o planejamento de banco e importador**:

### 3.1. Três eras distintas de `exam_blueprint` no ENADE (achado inédito sobre 2023)
O banco hoje assume o formato antigo de 35 objetivas + 5 discursivas (2010–2022) e o formato novo de 2026 (45 objetivas + 1 discursiva, 4 alternativas). A leitura direta de `2023_GB_enfermagem.pdf`, `2023_GB_fisioterapia.pdf`, `2023_GB_farmacia.pdf` e das Portarias Inep nº 275, 286 e 287/2023 comprovou uma **era intermediária em 2023**:

| Era do ENADE | Edições no acervo 2027 | Formação Geral | Componente Específico | Total | Alternativas | Duração |
| --- | --- | --- | --- | --- | :---: | :---: |
| **Era 1 (Clássica)** | 2010, 2012, 2013, 2015, 2016, 2018, 2019, 2021, 2022 | 8 obj (`Q1–Q8`) + 2 disc (`D1–D2`) | 27 obj (`Q9–Q35`) + 3 disc (`D3–D5`) | 35 obj + 5 disc (40) | 5 (`A–E`) | 4 h |
| **Era 2 (Transição 2023)** | **2023** | **9 obj (`Q1–Q9`) + 1 disc (`D1`)** | **29 obj (`Q10–Q38`) + 1 disc (`D2`)** | **38 obj + 2 disc (40)** | **5 (`A–E`)** | **4 h** |
| **Era 3 (Reforma 2026+)** | 2026 (confirmado); **2027 a confirmar na Portaria** | 15 obj (`Q1–Q15`) + 0 disc | 30 obj (`Q16–Q45`) + 1 disc (`D1`) | 45 obj + 1 disc (46) | **4 (`A–D`)** | 4 h |

**Impacto arquitetural:** quando qualquer curso avaliado em 2023 for cadastrado em `exam_blueprint`, o ano `2023` exige blueprint próprio (`question_count = 38`, `option_count = 5`, blocos `Formação Geral: 1..9` e `Componente específico: 10..38`), distinto tanto de `2010–2022` quanto de `2026+`.

### 3.2. Limite de `10 MiB` em `source_document.byte_size` bloqueia 8 provas oficiais
O `HEAD` ao vivo dos 235 PDFs confirmou **235/235 retornando HTTP 200 OK**, mas **8 cadernos de prova excedem o limite atual de `10 MiB` (`10.485.760` bytes)** imposto por `migrations/005_official_sources.sql` e `source-store.ts`:

| Curso | Ano | Tipo | Tamanho real | URL oficial |
| --- | :---: | --- | ---: | --- |
| Agronomia | 2023 | `EXAM` | **39,47 MiB** | `.../2023_PV_agronomia.pdf` |
| Odontologia | 2016 | `EXAM` | **14,20 MiB** | `.../provas/2016/odontologia.pdf` |
| Gastronomia | 2022 | `EXAM` | **12,17 MiB** | `.../2022_PV_tecnologia_gastronomia.pdf` |
| Turismo | 2022 | `EXAM` | **12,11 MiB** | `.../2022_PV_turismo.pdf` |
| Engenharia Florestal | 2023 | `EXAM` | **11,87 MiB** | `.../2023_PV_engenharia_florestal.pdf` |
| Serviço Social | 2022 | `EXAM` | **11,77 MiB** | `.../2022_PV_servico_social.pdf` |
| Educação Física | 2016 | `EXAM` | **11,00 MiB** | `.../provas/2016/educacao_fisica.pdf` |
| Turismo | 2018 | `EXAM` | **10,32 MiB** | `.../provas/2018/turismo.pdf` |

Mesmo cursos abaixo do teto em 2023 estão no limite (`Farmácia 2023`: 9,31 MiB; `Enfermagem 2023`: 8,69 MiB; `Odontologia 2023`: 8,60 MiB; `Nutrição 2023`: 8,54 MiB; `Fisioterapia 2023`: 8,52 MiB). **Recomendação objetiva:** antes de importar cursos do ENADE 2027, elevar `source_document.byte_size` e a validação do importador de `10 MiB` para **`50 MiB`** em migration dedicada.

### 3.3. Qualidade textual excelente em 2022–2023 e peculiaridades de rede
- **Texto limpo:** os 4 cadernos inspecionados com `pdftotext` (`Enfermagem`, `Fisioterapia`, `Farmácia` 2023 e `Serviço Social` 2022) têm 40 páginas e ~79k–104k caracteres Unicode íntegros, sem a corrupção de tabela Calibri/CID vista em 2014/2017 de Computação.
- **Formação Geral compartilhada:** todas as provas do mesmo ano do ENADE compartilham as mesmas questões de Formação Geral (`Q1–Q9` + `D1` em 2023; `Q1–Q8` + `D1–D2` em 2010–2022). Uma vez conferida a Formação Geral de um ano (ex.: 2023), ela pode ser reaproveitada em todas as trilhas daquele ano pela área de família (`exam_family_id = 'ENADE'`, `scope = 'FAMILY'`) da migration `036`, reduzindo ~24% do trabalho de conferência a partir do 2º curso!
- **Comportamento TLS de `download.inep.gov.br`:** em ambientes Windows com `fetch` (Node/undici), conexões diretas podem sofrer `ECONNRESET`; o downloader oficial deve manter retry/fallback HTTP/1.1 (ou testar compatibilidade no contêiner Linux de produção).

---

## 4. Seleção dos cursos-piloto recomendados para o ENADE 2027

Critérios objetivos (sem achismo): **(1) volume de inscritos**, **(2) taxa de participação/engajamento**, **(3) integridade dos PDFs 2010–2023 (todos `< 10 MiB` em 2023)**, **(4) clareza das diretrizes oficiais** e **(5) aproveitamento de Formação Geral + bases comuns de Saúde (SUS, Epidemiologia, Bioética)**.

### Ranking recomendado de entrada (Lote Piloto 2027)

1. **Piloto #1 — Enfermagem (`/enade/enfermagem`)**
   - **Demanda:** **53.056 inscritos** em 976 cursos (816 IES) — é, de longe, o maior curso de todo o ciclo 2027 (mais que o dobro do 2º colocado e ~4,5× o tamanho de Ciência da Computação).
   - **Acervo:** 5 edições completas `2010–2023` (15 PDFs HTTP 200, todos `< 10 MiB`), ~178 objetivas + 22 discursivas oficiais com padrão de resposta.
   - **Sinergia extra:** questões de SUS, Saúde Pública, Urgência e Ética têm altíssima aderência também para concursos de Enfermagem e residências multiprofissionais.
2. **Piloto #2 — Farmácia (`/enade/farmacia`)** e **Piloto #3 — Fisioterapia (`/enade/fisioterapia`)**
   - **Demanda combinada:** **51.655 inscritos** (26.024 Farmácia + 25.631 Fisioterapia) em 1.301 cursos, presença ~89,6%.
   - **Acervo:** 5 edições completas `2010–2023` cada (15 PDFs HTTP 200, todos `< 10 MiB`), reutilizando 100% da Formação Geral já conferida em Enfermagem.
3. **Onda 2 de Saúde (imediatamente após validar os 3 primeiros):** **Odontologia** (24.522 inscritos, 94,9% presença — atenção a `2016` com 14,20 MiB) e **Nutrição** (23.513 inscritos). Só os 5 primeiros cursos cobrem **152.746 concluintes/edição**.
4. **Alternativa de menor risco técnico-clínico (se quiser testar expansão fora de TI antes de Saúde):** **Serviço Social** (22.441 inscritos, foco em legislação social/políticas públicas/CFESS, menor risco de erro clínico-terapêutico — porém exige elevar limite de `10 MiB` para `2022_PV_servico_social.pdf` com 11,77 MiB).

---

## 5. Taxonomias candidatas alinhadas ao contrato da Migration `036` (`ADR-018`)

Pelo contrato de `migrations/036_exam_tracks.sql`:
- `exam_course.slug` e `question_area.slug` seguem `^[a-z][a-z0-9-]{1,39}$`;
- **`question_area.name` é único globalmente entre cursos e famílias** (não repetir um nome que já pertença a outro curso ou à família `ENADE`, como `Formação Geral`). Por isso, eixos comuns em Saúde usam qualificador claro do curso quando necessário (ou nome específico da disciplina) para respeitar a unicidade de `topic` sem ambiguidade!
- Todas as áreas abaixo foram derivadas diretamente das **Portarias Inep nº 275/2023 (Enfermagem), nº 286/2023 (Farmácia) e nº 287/2023 (Fisioterapia)** e devem ser reconfirmadas com as Portarias do Enade 2027 quando publicadas.

### 5.1. Enfermagem (`exam_course.slug = 'enfermagem'`, `exam_track.id = 'enade-enfermagem'`, path `/enade/enfermagem`)
| Pos | `slug` | `name` (proposta de `topic`) | Base na Portaria Inep nº 275/2023 |
| ---: | --- | --- | --- |
| 1 | `processo-enfermagem` | Processo de Enfermagem e SAE | Sistematização da assistência, diagnóstico e raciocínio clínico |
| 2 | `saude-coletiva-enf` | Saúde Coletiva e SUS (Enfermagem) | Políticas públicas, vigilância, epidemiologia, Atenção Primária/ESF |
| 3 | `saude-mulher-obstetricia` | Saúde da Mulher e Obstetrícia | Pré-natal, parto, puerpério, saúde sexual e reprodutiva |
| 4 | `saude-crianca-adolescente` | Saúde da Criança e do Adolescente | Puericultura, imunização, crescimento, agravos pediátricos |
| 5 | `saude-adulto-idoso` | Saúde do Adulto e do Idoso | Doenças crônicas, clínica médica/cirúrgica, gerontologia |
| 6 | `urgencia-terapia-intensiva` | Urgência, Emergência e UTI | Suporte de vida, trauma, paciente crítico |
| 7 | `saude-mental-enf` | Saúde Mental em Enfermagem | RAPS, atenção psicossocial, crise |
| 8 | `gestao-seguranca-enf` | Gestão e Segurança do Paciente | Gerenciamento, dimensionamento, controle de infecção |
| 9 | `etica-legislacao-enf` | Ética e Legislação em Enfermagem | Lei do Exercício Profissional, Código de Ética COFEN, bioética |
| 10 | `fundamentos-pesquisa-enf` | Fundamentos e Pesquisa em Enfermagem | Semiologia, farmacologia aplicada, prática baseada em evidências |

### 5.2. Farmácia (`exam_course.slug = 'farmacia'`, `exam_track.id = 'enade-farmacia'`, path `/enade/farmacia`)
| Pos | `slug` | `name` (proposta de `topic`) | Base na Portaria Inep nº 286/2023 (Art. 6º) e DCN 2017 |
| ---: | --- | --- | --- |
| 1 | `farmacologia-clinica` | Farmacologia e Farmacoterapia | Mecanismos de ação, interações, farmacologia clínica |
| 2 | `cuidado-farmaceutico` | Cuidado Farmacêutico e Assistência | Atenção farmacêutica, seguimento, prescrição, uso racional |
| 3 | `analises-clinicas-tox` | Análises Clínicas e Toxicologia | Bioquímica clínica, hematologia, microbiologia, toxicologia |
| 4 | `tecnologia-farmaceutica` | Tecnologia Farmacêutica e Magistral | Farmacotécnica, manipulação alopática/homeopática, controle de qualidade |
| 5 | `fisiopatologia-bioquimica` | Fisiopatologia e Bioquímica | Processos fisiológicos, patológicos e bioquímicos |
| 6 | `genetica-biotecnologia` | Genética e Biotecnologia Farmacêutica | Biologia molecular, imunobiológicos, biotecnologia |
| 7 | `farmacognosia-fitoterapia` | Farmacognosia e Fitoterapia | Produtos naturais, plantas medicinais, fitoterápicos |
| 8 | `bromatologia-alimentos` | Bromatologia e Tecnologia de Alimentos | Composição, análise e segurança de alimentos |
| 9 | `saude-publica-farm` | Saúde Pública e Assistência no SUS | Política Nacional de Medicamentos, RENAME, vigilância sanitária |
| 10 | `gestao-deontologia-farm` | Gestão e Deontologia Farmacêutica | Legislação sanitária (ANVISA), ética CFF, logística farmacêutica |

### 5.3. Fisioterapia (`exam_course.slug = 'fisioterapia'`, `exam_track.id = 'enade-fisioterapia'`, path `/enade/fisioterapia`)
| Pos | `slug` | `name` (proposta de `topic`) | Base na Portaria Inep nº 287/2023 (Art. 6º) |
| ---: | --- | --- | --- |
| 1 | `diagnostico-cinetico` | Diagnóstico Cinético-Funcional | Avaliação fisioterapêutica, cinesiologia, biomecânica |
| 2 | `traumato-ortopedia` | Fisioterapia Traumato-Ortopédica | Lesões musculoesqueléticas, reumatologia, esportiva |
| 3 | `neurofuncional` | Fisioterapia Neurofuncional | Reabilitação neurológica adulto e pediátrica |
| 4 | `cardiorrespiratoria-uti` | Fisioterapia Cardiorrespiratória e UTI | Ventilação mecânica, reabilitação cardíaca/pulmonar |
| 5 | `saude-coletiva-fisio` | Saúde Coletiva e Políticas de Saúde (Fisio) | SUS, níveis de atenção, epidemiologia, NASF/eMulti |
| 6 | `saude-mulher-idoso-fisio` | Saúde da Mulher, Criança e Idoso (Fisio) | Uroginecologia, obstetrícia, gerontologia, pediatria |
| 7 | `recursos-terapeuticos` | Recursos Terapêuticos e Tecnologia Assistiva | Eletrotermofototerapia, órteses, próteses, acessibilidade |
| 8 | `gestao-etica-fisio` | Gestão, Ética e Fundamentos da Fisioterapia | História, bioética, COFFITO, gestão de serviços |

*(A área `Formação Geral`, já existente com escopo `FAMILY` em `ENADE`, é herdada automaticamente pelas três trilhas sem duplicação.)*

---

## 6. Risco técnico-clínico e jurídico em Saúde: política editorial obrigatória

Ao sair de Computação para cursos de Saúde, dois erros comuns destroem credibilidade ou criam passivo jurídico — e precisam ser bloqueados por regra de produto desde o primeiro lote:

1. **Nunca copiar comentários ou resoluções de terceiros da internet:** embora as provas e gabaritos do Inep sejam documentos oficiais públicos, os comentários publicados por cursinhos e professores (Estratégia, Sanar, MedQ, Gran, QConcursos, Passei Direto) possuem proteção autoral plena (Lei nº 9.610/98). Copiar ou parafrasear de perto gera risco legal real e é proibido no projeto.
2. **Camada 1 (100% oficial, risco zero):** enunciado original em recorte de imagem do PDF do Inep + transcrição acessível conferida + gabarito definitivo oficial + padrão de resposta oficial nas discursivas + link direto para o PDF oficial do Inep. Só isso já entrega um produto mais limpo, rápido e gratuito do que a maioria dos portais cheios de paywall.
3. **Camada 2 (comentário breve por IA com dupla verificação ancorada em fonte pública):** explicações breves geradas por IA só podem ser publicadas com:
   - **verificação cruzada por segundo modelo** conferindo coerência com o gabarito definitivo do Inep;
   - **ancoragem em referências públicas oficiais** quando aplicável (PCDTs/CONITEC do Ministério da Saúde, Cadernos de Atenção Básica do SUS, Lei 8.080/90, Resoluções ANVISA/COFEN/CFF/COFFITO, DCNs), sem citar normas revogadas como vigentes;
   - **sinalização explícita e permanente na tela:** *"Explicação breve gerada por IA com revisão cruzada — sem validação clínica humana; na dúvida, consulte o gabarito oficial e as diretrizes vigentes"*;
   - **canal de correção pela comunidade** (link/botão "Reportar imprecisão técnica" por questão) e evolução futura para revisão por docentes/residentes parceiros nas áreas de maior tráfego.
4. **Atualização normativa:** em Saúde e Direito, uma questão de 2010 ou 2013 pode ter resposta correta à época, mas protocolo clínico/lei alterados hoje (ex.: protocolos do SUS, vacinação, diretrizes de hipertensão). Toda questão antiga de Saúde deve exibir o **ano da edição em destaque** e, quando o protocolo tiver mudado, uma nota curta *"Regra vigente na edição de AAAA"*.

---

## 7. Marca e domínio ao sair de Computação

Enquanto a plataforma tiver apenas **ENADE Computação + POSCOMP + PND Computação + cursos irmãos de TI**, `cadernocc.com.br` continua ideal e coerente (`ADR-017`, D24).

No momento em que entrar o **primeiro curso de Saúde (ex.: Enfermagem `/enade/enfermagem`)**, o sufixo **"CC"** vira atrito direto de confiança e clique no Google ("por que um site chamado CadernoCC tem prova de Enfermagem?").

### Estratégia recomendada (sem quebrar links nem perder SEO)
- **Manter `cadernocc.com.br` redirecionando 301** (ou como vitrine/alias permanente das trilhas de Computação) para o novo domínio guarda-chuva quando o primeiro curso fora de TI for ao ar.
- **Critérios para o nome guarda-chuva:** curto, editorial (coerente com "Caderno Editorial"), pronunciável em português, sem prender a um único exame (para comportar **ENADE + POSCOMP + PND + futuros Concursos/ENAMED**).
- **Famílias candidatas de nome para avaliar disponibilidade de `.com.br` / `.org.br` com Gabriel:**
  1. Linha **Caderno** (evolução direta de `CadernoCC`, preserva a memória de marca): `cadernoaberto.com.br`, `cadernonacional.com.br`, `cadernodeprovas.com.br`, `cadernoenade.com.br` *(este último ótimo para SEO de ENADE, mas mais estreito se concursos/POSCOMP crescerem muito)*.
  2. Linha **Acervo / Fólio / Prova** (tom editorial Stripe Press): `folioprova.com.br`, `acervoprovas.com.br`, `provaberta.com.br`.
- **Nenhuma troca de domínio agora:** a decisão só precisa fechar antes de publicar a primeira trilha fora de Computação.

---

## 8. Pré-requisitos objetivos para executar o Piloto ENADE 2027

Quando Computação (POSCOMP + cursos irmãos de TI) estiver estabilizada e Gabriel autorizar o piloto de ENADE 2027 (recomendação: **Enfermagem** primeiro):

1. **Migration dedicada (próximo número disponível após PR #75):**
   - Elevar `source_document.byte_size` de `10 MiB` para `50 MiB` (e alinhar `source-store.ts`).
   - Inserir `exam_course` (`enfermagem`, e opcionalmente `farmacia` / `fisioterapia`), `exam_track` (`/enade/enfermagem`, ...), `question_area` da seção 5 e `exam_blueprint` da **Era 2 (`2023`: 38 obj, 5 alt, FG 1..9 / CE 10..38)** + **Era 1 (`2010–2022`: 35 obj, 5 alt, FG 1..8 / CE 9..35)**.
2. **Download e conferência em lote:** importar primeiro `2023` e `2019` de Enfermagem (~73 objetivas + 7 discursivas), medir tempo/custo real de conferência e revisão cruzada das explicações, e validar com pelo menos 1 estudante/docente de Enfermagem antes de escalar para 2016–2010 e para Farmácia/Fisioterapia.
3. **Atualização na Portaria do ENADE 2027:** assim que o MEC/Inep publicar a Portaria do Enade 2027 (~1º semestre de 2027), confirmar se o formato `2026` (15 FG + 30 CE + 1 discursiva, 4 alternativas `A–D`) foi mantido para 2027 e registrar o blueprint oficial da edição.
