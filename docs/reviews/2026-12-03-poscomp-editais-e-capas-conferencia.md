# Conferência direta dos Editais POSCOMP (`001/2023`–`001/2026`) e das capas dos cadernos (`2022`–`2026`)

Data: **03/12/2026** · Executor: **Antigravity** · Escopo: fechar a verificação pendente de fontes primárias exigida no [ADR-017](../ADR-017-multi-exam-architecture.md#uso-das-provas-do-poscomp-decisão-de-gabriel-02122026) antes da primeira publicação pública do POSCOMP.

> [!NOTE]
> Esta conferência verifica o texto literal dos editais oficiais da SBC e das capas dos cadernos locais. Como já registrado no ADR-017, **ausência de cláusula de proibição não equivale a licença aberta**: todas as salvaguardas obrigatórias do ADR-017 continuam válidas antes de habilitar `POSCOMP` em produção.

---

## 1. Editais oficiais lidos diretamente de `www.sbc.org.br` (`HTTP 200`)

Todos os quatro PDFs foram baixados diretamente de `https://www.sbc.org.br/wp-content/uploads/...`, tiveram o SHA-256 calculado em disco e o texto integral inspecionado via `pdftotext` para todas as ocorrências de `reproduç`, `autoral`, `copyright`, `propriedade`, `licenç`, `proibid`, `vedad`, `divulgaç`, `capa`, `13.709`, `lgpd`, `cnpj`, `1.1.1`, `1.1.2`, `8.4` e `8.8`:

| Edital | URL oficial (`www.sbc.org.br`) | Páginas | Bytes | SHA-256 completo | Cláusula de direito autoral / vedação de reprodução de questões? |
| --- | --- | ---: | ---: | --- | --- |
| **SBC nº 001/2023** | `https://www.sbc.org.br/wp-content/uploads/2024/07/edital_POSCOMP2023.pdf` | 25 | 677.815 | `f7d9c9b7d71aab24dcb0e16010210c8b3eb02453fbe3a3f12a52091b10b032b2` | **Não** (`0` ocorrências) |
| **SBC nº 001/2024** (`Rev 02`) | `https://www.sbc.org.br/wp-content/uploads/2024/07/905-Edital-de-Abertura-POSCOMP-Vers-o-Final-1.pdf` | 19 | 614.443 | `bd29cfc66a4c8ade135e0d806fc44ab042692418ec759e65e3b079ecb6ee25e2` | **Não** (`0` ocorrências) |
| **SBC nº 001/2025** (`Rev 05`) | `https://www.sbc.org.br/wp-content/uploads/2025/05/972-Edital-de-Abertura-POSCOMP-2025.pdf` | 21 | 539.833 | `9896f4df3fa26cc722d9d0d4e4ffd9d2cd01aa72ac15f17b2d72da4960663e8e` | **Não** (`0` ocorrências) |
| **SBC nº 001/2026** (`Rev 03`) | `https://www.sbc.org.br/wp-content/uploads/2026/04/edital_abertura_POSCOMP_2026.pdf` | 21 | 593.708 | `e87b127e40a1f4fe780d65bec991b9fc6541687d2838165a6183136d5826e60f` | **Não** (`0` ocorrências) |

### Confronto literal com o resumo anterior do ADR-017

| Ponto citado no ADR-017 | Verificação nos PDFs | Trecho literal confirmado |
| --- | --- | --- |
| Preâmbulo e CNPJ da SBC | **Confirma com ajuste terminológico** | Todos os quatro editais qualificam a SBC como *"Instituição de Direito Privado"*, `CNPJ nº 29.532.264/0001-78` (não empregam o termo *"associação civil"* no preâmbulo). |
| Itens `1.1.1` e `1.1.2` | **Confirma literalmente** (`2023–2026`) | `1.1.1`: *"Compete à Sociedade Brasileira de Computação a supervisão e a coordenação das atividades inerentes ao Exame POSCOMP..."*; `1.1.2`: *"Compete à FUNDATEC a realização de todas as atividades necessárias à inscrição, elaboração, distribuição e correção das provas."* |
| Item `8.4` (integração das capas) | **Confirma literalmente** (`2023–2026`) | `8.4`: *"As disposições e instruções contidas na página da internet, nas capas dos cadernos de provas, nos Editais e avisos oficiais divulgados pela FUNDATEC no site (www.fundatec.org.br), ou em qualquer outro veículo de comunicação, constituirão normas que passarão a integrar o presente Edital."* |
| Ocorrências de *"reprodução"* | **Correção factual ao resumo anterior** | Em **`001/2023`** e **`001/2024`**, a palavra *"reprodução"* **não aparece no documento** (`8.8.1` traz texto reduzido sobre a Lei nº 13.709/2018). Em **`001/2025`** e **`001/2026`**, *"reprodução"* aparece **uma única vez**, exclusivamente no **item `8.8.1`** (lista de operações de tratamento de dados pessoais da LGPD: *"coleta, produção, recepção, classificação, utilização, acesso, reprodução, transmissão..."*). Não ocorre em `8.8` nem em `8.8.2`. |
| Vedações/proibições nos editais | **Confirma ausência sobre questões** | Todas as ocorrências de *"vedado"* / *"proibido"* tratam de transferência de inscrição/taxa (`2.1.26`/`2.1.29`), uso de celular/acessórios na sala de prova (`5.7.8.4.3`, `5.7.13.3`), nome social (`2.1.29.2`) ou integridade física da grade de respostas (`5.2.35.2` em 2023). |

---

## 2. Capas dos cadernos de prova (`2022`–`2026`)

Leitura integral das páginas iniciais (`p. 1` e `p. 2`) e da página final de cada PDF do piloto local (`poscomp-pdfs/2022–2026/`):

| Edição | Arquivo / SHA-256 (prefixo) | Folha de capa no PDF? | Conteúdo real da capa | Situação da conferência |
| --- | --- | --- | --- | --- |
| **2022** | `poscomp-2022-exam.pdf` (`e445ac0b…`, 20 pp, espelho) | **Sim** (p. 1; p. 2 é rascunho de gabarito) | 9 instruções presenciais de sala (guarda de pertences, 70 questões, 5 alternativas, tempo, 3 últimos candidatos, rascunho no caderno, data do gabarito preliminar). **Zero menção a direito autoral ou reprodução.** | **Conferida** |
| **2023** | `poscomp-2023-exam.pdf` (`f276fae4…`, 20 pp, **SBC direto**) | **Sim** (p. 1) | 5 instruções do ambiente online (70 questões, 5 alternativas A–E, tempo conforme edital, interpretação exclusiva do candidato, data do gabarito preliminar). **Zero menção a direito autoral ou reprodução.** | **Conferida** |
| **2024** | `poscomp-2024-exam.pdf` (`d0f8a4b2…`, 19 pp, **SBC direto**) | **Sim** (p. 1) | 5 instruções idênticas às de 2023 (`V1_25/06/2024 12:04:17`). **Zero menção a direito autoral ou reprodução.** | **Conferida** |
| **2025** | `poscomp-2025-exam.pdf` (`82da1e56…`, 20 pp, espelho) | **Sim** (p. 1) | 5 instruções idênticas às de 2023–2024 (`V1_18/08/2025 10:31:23`). **Zero menção a direito autoral ou reprodução.** | **Conferida** |
| **2026** | `poscomp-2026-exam.pdf` (`2ad9659e…`, 20 pp, espelho) | **Não** — p. 1 começa em `MATEMÁTICA / QUESTÃO 01` e p. 20 termina em `QUESTÃO 70` | **Capa ausente na cópia do espelho.** O portal da Fundatec (`concurso=1091`) retorna HTTP `202` anti-bot e a SBC ainda não publicou o caderno `2026` em `www.sbc.org.br`. | **Pendente de fonte com capa** |

## 3. Implicação prática para `POS-IMP1`

1. A conferência documental de **todos os editais (`001/2023`–`001/2026`)** e das **capas de `2022–2025`** está concluída e documentada com URL oficial e SHA-256 no [ADR-017](../ADR-017-multi-exam-architecture.md).
2. A **capa do caderno `2026`** permanece marcada como não localizada até a SBC publicar o PDF completo em `www.sbc.org.br` (ou até ser conferida por captura/cópia que inclua a folha de rosto). Se `POS-IMP1` publicar o piloto em ondas após o encaminhamento de `direitos@cadernocc.com.br` (salvaguarda 4), `2022–2025` não têm pendência documental de edital nem de capa.
