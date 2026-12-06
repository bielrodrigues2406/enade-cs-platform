# Inventário de documentos de Computação

Inventário consultado em 23/10/2026; situação de conteúdo atualizada em 02/11/2026. O catálogo completo, com URLs oficiais, cópias, SHA-256, páginas e situação de cada arquivo está em [data/official-sources.json](../data/official-sources.json).

## Cobertura encontrada

| Edição | Escopo do documento | PDFs obtidos | Links ainda sem PDF |
| --- | --- | ---: | ---: |
| 2005 | Computação, caderno compartilhado entre bacharelados | 3 | 0 |
| 2008 | Computação, caderno compartilhado entre bacharelados | 3 | 0 |
| 2011 | Computação, com blocos comuns e específicos de cursos | 3 | 0 |
| 2014 | Ciência da Computação: Bacharelado e Licenciatura separados | 6 | 0 |
| 2017 | Ciência da Computação: Bacharelado e Licenciatura separados | 6 | 0 |
| 2021 | Ciência da Computação: Bacharelado e Licenciatura separados | 6 | 0 |
| 2024 | ENADE das Licenciaturas: cadernos 1–10, ledor, mapa e gabarito | 0 | 13 |
| 2025 | PND: Computação, cadernos e gabaritos tipos 1–5 | 1 | 9 |
| 2026 | PND: Computação, tipos 1–5 e gabarito NVDA listados no portal | 0 | 11 |
| **Total** | **Famílias e modalidades identificadas separadamente** | **28** | **33** |

Os 27 arquivos históricos incluem prova, gabarito e padrão de resposta. O 28º arquivo é o caderno PND 2025 tipo 4, localizado em cópia com nome incorreto; a identidade foi conferida pela capa e registrada no catálogo. Veja a [auditoria recente](reviews/recent-pdf-audit.md). A aquisição inicialmente os registrou como **IMPORTED**, sem aprovação automática. Depois, a curadoria assistida separou os componentes de Ciência da Computação, conferiu recortes/gabaritos e preparou os lotes de publicação. O inventário de PDFs não é a contagem de questões.

Foram consultadas todas as páginas anuais expostas no [índice tradicional do Inep](https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enade/provas-e-gabaritos), de 2004 a 2025. As seis edições históricas de Computação encontradas foram 2005, 2008, 2011, 2014, 2017 e 2021. Anos sem documento de Ciência da Computação listado não foram preenchidos com arquivos de Engenharia ou de outros cursos. As páginas e seus hashes também constam no catálogo.

A série recente usa outras páginas: [ENADE das Licenciaturas 2024](https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enade-das-licenciaturas/provas-e-gabaritos/2024), [PND 2025](https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/prova-nacional-docente/provas-e-gabaritos/2025-1) e [PND 2026](https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/prova-nacional-docente/provas-e-gabaritos/2026). A existência do link no portal não comprova disponibilidade do PDF; 33 arquivos continuam sem PDF obtido (um dos 34 recentes já foi localizado). PND/Licenciatura não são provas de Bacharelado de 2025/2026. O conteúdo de Bacharelado de 2026 não foi inventado nem antecipado.

## Conteúdo revisado e utilidade dos arquivos pendentes (02/11/2026)

Os lotes históricos ativos contêm **246 objetivas, todas com explicação conferida**, e
**39 discursivas** com enunciado e padrão oficial em imagens. Conferência de agente,
sem revisão humana. Validação real em banco isolado: bootstrap repetido duas vezes,
com as mesmas versões e contagens. Isso é conteúdo pronto para carregar, não um deploy.
[Registro da revisão e validação](reviews/2026-11-02-content-completion.md).

| Edição | Objetivas aprovadas | Discursivas aprovadas | Pendência histórica |
| --- | ---: | ---: | --- |
| 2005 comum, blocos de CC | 34 | 1 | Q60 objetiva ilegível; Q70 discursiva anulada; faltam padrões FG Q8–Q10 |
| 2008 comum, blocos de CC | 35 | 3 | faltam padrões FG Q9–Q10 |
| 2011 comum, blocos de CC | 34 | 5 | anulações e componentes de outros cursos excluídos |
| 2014 Bacharelado + exclusivas Licenciatura | 52 | 10 | discursivas comuns conservam procedência por prova |
| 2017 Bacharelado + exclusivas Licenciatura | 49 | 10 | idem |
| 2021 Bacharelado + exclusivas Licenciatura | 42 | 10 | objetivas Q29/Q33 Bacharelado anuladas |

As 39 discursivas são registros por prova: as comuns entre Bacharelado/Licenciatura
não representam necessariamente 39 enunciados distintos. A tabela não chama de completa
uma edição que ainda tem bloqueio de fonte ou padrão ausente.

Os 33 PDFs recentes são uma **ampliação**: hoje não há questões deles no acervo publicado.
Incluem cadernos alternativos, mapas e gabaritos, que ajudam a importar/conferir, mas não
somam 33 provas com questões inéditas. São Licenciatura/PND; nem todo item é pertinente
ao Bacharelado. Não impedem treinos, provas históricas nem o simulado autoral no formato
de 2026 com fontes anteriores. A tentativa de download de 02/11 retornou HTTP 503 nos
34 endereços tentados; nenhum arquivo existente foi substituído. A ausência dos cinco
padrões antigos de Formação Geral é outra pendência, não deve ser escondida nessa lista.

## Como as cópias foram obtidas

Os PDFs históricos vieram do [acervo geacc/enade, fixado no commit a657632](https://github.com/geacc/enade/tree/a657632b72b97468c8a5eb3b433d1abb4a5511c5). Cada arquivo foi recebido por HTTPS com TLS verificado, comparado ao tamanho e blob Git desse commit, analisado com `pdfinfo` e identificado por SHA-256. Total: 39.570.434 bytes antes da compactação. Isso comprova integridade em relação à cópia catalogada, não equivalência byte a byte com o servidor do Inep, que não pôde ser consultado.

A referência oficial de cada PDF foi cruzada com a respectiva página do Inep. Endereços históricos publicados como HTTP foram preservados em `listedOfficialUrl`; o endereço usado para transporte/referência segura usa HTTPS no mesmo host/caminho. O registro guarda separadamente URL oficial e URL de obtenção da cópia. Essas informações e o arquivo não podem ser trocados após importar.

O acesso direto a `download.inep.gov.br` continuou retornando HTTP 503 com `CERTIFICATE_VERIFY_FAILED` no proxy, inclusive em uma tentativa de PDF da PND 2025. A validação TLS foi mantida. Nova tentativa em 26/10/2026 retornou HTTP 503 com falha de conexão remota, sem PDF válido. Também foram pesquisados outros repositórios, buscadores e uma captura específica no Wayback. Uma compilação de 185 páginas com material de 2024/2021/2017/2014 foi encontrada no repositório ClaraFontenele/ENADE; não foi usada como se fosse um PDF original individual nem incluída na contagem de PDFs individuais. Dois trechos dessa compilação são mantidos em catálogo auxiliar separado, com procedência e bloqueio editorial explícitos.

## Baixar todos os anos no PC

O download não depende de banco nem de `npm install`. Precisa de Node 24 e `curl` (incluído em Windows 10/11; disponível em macOS/Linux). Na raiz do projeto:

```sh
node scripts/download-sources.mjs
```

Por padrão tenta os **61 documentos** de todas as edições/famílias catalogadas. Organiza `enade-pdfs/<ano>` e grava `download-report.json`. Não apaga nem substitui arquivos existentes. Reexecutar retoma os downloads usando os hashes conhecidos ou o recibo anterior. Uma nova falha preserva o último recibo válido e fica registrada em `lastAttempt`; o processo retorna código 1, sem anunciar conclusão integral. Diretórios, PDFs e recibos definidos por symlink dentro da pasta de saída são rejeitados; o recibo é gravado com temporário exclusivo e substituição atômica.

```sh
node scripts/download-sources.mjs --source mirror --years 2005,2008,2011,2014,2017,2021 --output enade-pdfs
```

Esse segundo comando usa somente as 27 cópias históricas catalogadas. Para os recentes, há cópia individual confirmada do caderno PND 2025 tipo 4; os outros 33 documentos continuam pendentes. Divergência do hash esperado vai para `quarantine`, sem substituir a versão catalogada nem ajustar seu checksum. Arquivos sem hash anterior recebem hash calculado e continuam não revisados. O downloader confere assinatura/tamanho; `pdfinfo` é exigido posteriormente na importação.

Para transportar: compacte as pastas por ano junto ao recibo. Divida arquivos maiores que 32 MiB em pacotes menores. Após receber e extrair com conferência dos caminhos, um administrador pode importar os arquivos locais:

```sh
npm run import:sources -- --directory enade-pdfs
```

O comando usa os metadados do catálogo, inclusive a família e o curso de cada documento, revalida PDF/páginas/hash e importa como LOCAL. Caminhos que escapam da pasta, inclusive por symlink, são rejeitados. Arquivos ausentes ou divergentes são reportados; o processo não marca a fila como completa. `--years` permite selecionar edições explicitamente; a omissão inclui todas. Importações idênticas preservam o registro e sua forma de obtenção original.

**Família e curso (ADR-017, ADR-018).** Cada documento do catálogo declara `family` (`ENADE`, `ENADE_LICENCIATURAS` ou `PND`) e `course` (hoje `computacao`). Para importar um PDF avulso, informe os dois na linha de comando:

```sh
npm run import:source -- --family PND --course computacao \
  --url https://download.inep.gov.br/pnd/provas_e_gabaritos/2025_computacao_PV_1.pdf --kind EXAM --year 2025 \
  --area Computação --modality LICENCIATURA --title "PND 2025 · Computação · Prova tipo 1" --file CAMINHO.pdf
```

Sem `--family` e `--course`, valem ENADE e `computacao`. O curso precisa estar cadastrado; um curso novo entra por migration, com suas áreas e trilhas ([ADR-018, como abrir um curso](ADR-018-tracks-courses-areas.md#como-abrir-um-curso)). Reimportar os mesmos bytes com outra família ou outro curso responde conflito: a fonte não muda de trilha. A publicação assistida também confere a família e o curso do catálogo com os da fonte importada.

### POSCOMP (SBC)

O catálogo do POSCOMP é [`data/poscomp-sources.json`](../data/poscomp-sources.json), montado no inventário [POS-INV1](POSCOMP-INVENTORY.md). Os mesmos comandos o usam com `--catalog poscomp`:

```sh
node scripts/download-sources.mjs --catalog poscomp --years 2022,2023,2024 --output poscomp-pdfs
node scripts/download-sources.mjs --catalog poscomp --source mirror --years 2025,2026 --output poscomp-pdfs
npm run import:sources -- --catalog poscomp --directory poscomp-pdfs --years 2024
npm run extract:questions -- --id poscomp-2024-exam --directory poscomp-pdfs --crops .local/question-crops
```

- Do host da SBC, o downloader só aceita uploads em `https://www.sbc.org.br/wp-content/uploads/AAAA/MM/arquivo.pdf` (ou sem `www`). Outros caminhos do site, HTTP ou query string são recusados.
- Documento sem URL oficial no catálogo (gabarito de 2023, 2025 e 2026 até a SBC publicar) pode ser baixado do espelho para conferência e extração, mas não vira fonte: `import:sources` o recusa ("Sem URL oficial no catálogo") e a API não o reconhece.
- O gabarito de 2022 do espelho difere do oficial e vai para `quarantine`; use `--source official` de uma rede que alcance `sbc.org.br`.
- O extrator usa o formato da migration 037 (5 alternativas até 2025, A–D a partir de 2026; blocos Matemática, Fundamentos da Computação e Tecnologia de Computação) e os três formatos de gabarito da Fundatec. Gabarito só em imagem (2025) não gera respostas: as questões saem sem gabarito definitivo. Resultado por edição em [POSCOMP-INVENTORY §5.1](POSCOMP-INVENTORY.md#51-validação-nos-cadernos-reais-pos-src1-0312).
- O POSCOMP segue desligado em produção (`EXAM_FAMILIES=ENADE,PND`) até as salvaguardas do [ADR-017](ADR-017-multi-exam-architecture.md).

### Capas das provas

A estante da página inicial mostra a página 1 de cada caderno oficial publicado. `npm run render:covers` gera essas capas para as provas com conferência no nível de cima de `data/agent-reviews/`, a mesma regra do `bootstrap:content` (`scripts/lib/published-reviews.mjs`). Prova só extraída, ou com a conferência em `held/`, fica sem capa. **Quem publica uma prova gera a capa no mesmo commit**; o `npm test` reprova prova publicada sem capa:

```sh
npm run render:covers -- --sources .local/sources
```

- O PDF é procurado pelo SHA-256 do inventário (`<sha256>.pdf`, como a importação guarda as fontes) e conferido antes de ser lido. Sem o PDF, a prova fica sem capa e o comando diz quais faltaram.
- Cada capa sai em WebP de 300 e 600 px de largura (150 dpi, qualidade 80) em `data/exam-covers/`, com `manifest.json` (prova, SHA-256 do PDF e de cada imagem, ferramentas usadas). As imagens vão para o Git, como os recortes das questões.
- Quando a página 1 já é a questão 1 (POSCOMP 2026), a lista `PAGE_ONE_IS_QUESTION` do script marca `titlePage: false`. Confira cada capa nova antes de commitar.
- A API só serve a capa de edição com página pública ([API.md](API.md), `GET /exam-covers`).

## Análise do conteúdo obtido (26/10/2026)

Os 27 PDFs históricos foram baixados de novo com `download-sources.mjs --source mirror` e todos conferiram com o SHA-256 do catálogo. Análise automática com `pdftotext`/`pdfimages`; serve para planejar a transcrição, não substitui a conferência humana.

- **Todos os documentos têm camada de texto** (são PDFs digitais, não digitalizações), mas isso não garante texto utilizável: em 2014/2017 há mapeamentos de fonte incorretos que exigem OCR ou transcrição manual. A conferência deve usar a página renderizada.
- **Imagens em bitmap são poucas**: 3 a 6 por prova recente. Diagramas vetoriais podem existir e só aparecem na revisão.
- **Gabaritos**: 2014, 2017 e 2021 se declaram *definitivos*; 2005, 2008 e 2011 não trazem essa palavra e exigem confirmação antes de uso como gabarito definitivo.

| Edição | Gabarito | Objetivas no gabarito | Anuladas |
| --- | --- | ---: | --- |
| 2005 (comum) | sem "definitivo" | 77 itens de vários cursos | — |
| 2008 (comum) | sem "definitivo" | 71, com 9 discursivas na numeração | — |
| 2011 (comum) | sem "definitivo" | 50 | 13, 44 |
| 2014 Bacharelado | definitivo | 35 | nenhuma |
| 2017 Bacharelado | definitivo | 35 | nenhuma |
| 2021 Bacharelado | definitivo | 35 | 29, 33 |

Estrutura das provas recentes: 8 objetivas e 2 discursivas de Formação Geral, 27 objetivas e 3 discursivas do componente específico. Para Bacharelado, 2014, 2017 e 2021 somam **103 objetivas utilizáveis** (105 menos 2 anuladas) e 15 discursivas; os cadernos de 2005–2011 acrescentam os blocos de Computação após separar os de outros cursos.

### Bacharelado × Licenciatura

A Formação Geral é a mesma para todos os cursos da edição. No componente específico, a comparação de trechos de texto mostrou que boa parte das questões é idêntica: em 2021, as objetivas 9 a 26 e as discursivas 3 e 4 aparecem nas duas provas; só as objetivas 27 a 35 e a discursiva 5 são exclusivas do Bacharelado. As exclusivas da Licenciatura tratam de tecnologia na educação, EaD, AVA e objetos de aprendizagem. Em 2014 e 2017 a extração por colunas foi menos limpa, mas também mostrou itens comuns.

Consequências: as provas de Licenciatura não devem ser contadas integralmente como novas questões de Bacharelado. Os itens comuns podem servir como segunda procedência, sem duplicar a questão, e os exclusivos precisam de avaliação de pertinência. ENADE das Licenciaturas 2024 e PND 2025/2026 são provas docentes, identificadas separadamente. Dos 34 PDFs recentes, **33 continuam pendentes de aquisição**; o pedido de obter todos os anos permanece no escopo. A separação por modalidade permanece necessária mesmo com o pedido de cobrir todos os anos.

## Extração assistida (CNT-0, etapa 1)

`npm run extract:questions -- --id enade-2021-bacharelado-exam --directory enade-pdfs` lê PDFs já baixados, confere o SHA-256 com o catálogo e grava em `.local/question-drafts/` um JSON e um relatório por prova. **Não grava no banco nem publica.** Cada questão recebe uma situação:

| Situação | Significado |
| --- | --- |
| `rascunho` | Objetiva com enunciado e cinco alternativas não vazios, A–E reconhecidas, gabarito definitivo, sem nenhum alerta. Ainda exige conferência com a página original |
| `revisao-manual` | Objetiva com algum alerta; transcrever a partir do PDF |
| `discursiva` | Fila própria; publicação por recortes e padrão conferido conforme ADR-013 |
| `anulada` | Não vira questão de estudo |
| `sem-gabarito-definitivo` | Gabarito ausente ou não declarado definitivo |

Alertas e por que existem:

- `figura`: tinta fora das caixas de texto na página renderizada (desenhos vetoriais, tabelas com borda, imagens). Contar só imagens bitmap não basta: a maioria das figuras das provas é vetorial.
- `mencao-a-figura`: o texto cita figura, gráfico, tabela, diagrama, mapa, charge etc.
- `fonte-de-simbolos` e `caracteres-suspeitos`: símbolos lógicos e matemáticos saem trocados em silêncio (→ vira `®`, ∧ vira `Ù`, ¬ vira `Ø`).
- `texto-ilegivel`: o PDF entrega números de glifo no lugar de letras ("ĂƉĞŶĂƐ" = "apenas").
- `enunciado-ausente` e `alternativa-vazia`: marcadores A–E não bastam quando parte do texto não foi extraída.
- `codigo`, `tabela`, `alternativas`, `versalete`, `referencia-versalete`, `hifenizacao`, `numero-repetido`, `prova-incompleta`.
- `marcador-fonte-pdf`, `revisao-colunas-pdf` e `alternativas-reconstruidas-layout`: nas extrações nativas de 2005/2008/2011, os marcadores são confrontados com as fontes e coordenadas do XML do próprio PDF. Grades e alternativas horizontais exigem todas as letras explícitas e distribuição geométrica não ambígua; continuam sujeitas à conferência visual.

Respostas diferentes para o mesmo número no gabarito interrompem a extração desse documento, em vez de selecionar silenciosamente a primeira. A detecção de figuras é heurística; a ausência de alertas não representa aprovação editorial.

Gabarito só em imagem: quando o PDF do gabarito não tem camada de texto, o extrator procura uma transcrição visual versionada em `data/answer-key-transcriptions/<id do gabarito>.json` (`scripts/lib/answer-key-transcription.mjs`). A transcrição fica presa ao SHA-256 do catálogo e guarda cada leitura independente à parte, no texto que a página mostra. Cada leitura passa pelo mesmo leitor do gabarito em texto, e o extrator exige ao menos duas leituras concordantes, de harnesses diferentes. A procedência (arquivo, SHA-256 e leitores) vai para `extraction.answerKey` do relatório e para o pacote de conferência, que continua confrontando cada letra com a imagem. Se o PDF tiver texto, o texto prevalece e uma transcrição registrada para ele é erro. Único caso até agora: o gabarito do POSCOMP 2025 ([POSCOMP-INVENTORY §5.2](POSCOMP-INVENTORY.md#52-fontes-da-sbc-e-dupla-leitura-do-gabarito-2025-0312)).

Ligaduras (fi, fl, ti) extraídas como palavras separadas ("afi rma") são juntadas e listadas em `ligatureJoins` para conferência. A extração termina no questionário de percepção e confere a numeração contra o gabarito: prova incompleta não gera rascunho.

Resultado em 26/10/2026:

| Prova | Itens | Rascunho | Revisão manual | Discursivas | Anuladas | Observação |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| 2021 Bacharelado | 40 | 13 | 20 | 5 | 2 | Texto limpo |
| 2021 Licenciatura | 40 | 18 | 17 | 5 | 0 | Itens comuns ao Bacharelado repetidos |
| 2017 Bacharelado/Licenciatura | 30 de 40 | 0 | 27 | 3 | 0 | Cabeçalhos de 8 questões e quase todo o texto ilegíveis |
| 2014 Bacharelado/Licenciatura | 40 | 0 | 35 | 5 | 0 | Texto ilegível |
| 2005–2011 | — | — | — | — | — | Cadernos de vários cursos: recusados, transcrição manual |

Para 2014 e 2017, o caminho seguinte é OCR da página renderizada, com revisão humana. Na revisão Codex de 26/10/2026, o ambiente tinha Tesseract 5.5.0 com `eng`/`osd`. Um ensaio da página 4 de 2014 Bacharelado, renderizada a 180 DPI, recuperou texto legível com o modelo português [`tesseract-ocr/tessdata_fast`, commit `87416418657359cb625c412a48b6e1d6d41c29bd`](https://github.com/tesseract-ocr/tessdata_fast/tree/87416418657359cb625c412a48b6e1d6d41c29bd), licença Apache-2.0; SHA-256 de `por.traineddata`: `c4932b937207a9514b7514d518b931a99938c02a28a5a5a553f8599ed58b7deb`. O ensaio ainda trocou marcadores romanos e espaçamento. O OCR agora está integrado como opção explícita (`--ocr --tessdata-dir PASTA`), com hash do modelo e versão registrados. Marcadores de alternativas só são recuperados da camada PDF quando suas coordenadas e letras estão disponíveis; não se inferem respostas pela posição. Todos os itens OCR conservam alertas e exigem confronto com o PDF.

## Texto de 2014 e 2017 recuperado pela fonte (28/10/2026)

Nessas provas a Calibri está embutida como fonte CID sem `/ToUnicode`, e a extração devolvia números de glifo ("ĂƉĞŶĂƐ" = "apenas"). Os PDFs de 2021 trazem a mesma Calibri com mapa correto e a mesma numeração de glifos (258 = "a", 393 = "p", sem conflito entre regular, negrito e itálico). `scripts/repair-calibri-text.py` monta o mapa (`data/calibri-cid-unicode.json`, 116 glifos, com os SHA-256 das quatro fontes de 2021) e grava uma **cópia derivada** de cada prova com o mapa nas fontes sem `/ToUnicode`, mais um recibo JSON. O original não é alterado; a cópia serve só para texto.

Resultado medido com o extrator da `main@3d215eb` sobre as cópias de Bacharelado:

Resultados históricos do protótipo anterior a CNT-T1; o caminho atual mantém os itens para conferência, sem promover rascunhos automaticamente.

| Prova | Antes | Depois |
| --- | --- | --- |
| 2014 | 44.909 caracteres ilegíveis; 0 rascunhos | 57 ilegíveis (quebras de página, código em fonte própria, símbolos); 40 itens, 11 rascunhos, 24 revisão, 5 discursivas |
| 2017 | 30 de 40 itens (cabeçalhos ilegíveis); 0 rascunhos | 40 de 40 itens, 9 rascunhos, 26 revisão, 5 discursivas |

Restam ilegíveis: comentários de código numa fonte com letras deslocadas ("HQTXDQWR" = "enquanto") e símbolos lógicos/de conjuntos (`ĺ` = →, `ŀ` = ∪). O extrator já manda essas questões para revisão; elas dependem da imagem da questão (ADR-010). CNT-T1 agora gera a cópia internamente com `--repair-calibri [--python EXEC]`, valida mapa/ferramenta/hashes e mantém os itens em conferência. O antigo `--text-copy PASTA` foi substituído; não se aceita um recibo externo como prova de derivação.

## Gabaritos de 2005, 2008 e 2011 (28/10/2026)

Busca pedida por Gabriel antes de aplicar D10. Conferido no próprio arquivo arquivado (SHA-256 do catálogo); as páginas do Inep não puderam ser abertas daqui porque o ambiente bloqueia `www.gov.br`, e a busca na web não encontrou outra versão.

| Edição | Evidência | Tratamento |
| --- | --- | --- |
| 2011 | URL oficial `.../gabaritos/2011/Enade2011_Gab_Def_Computacao.pdf`, título interno `Enade2011_Gab_Def_Planilhas Separadas.xls`, itens 13 e 44 marcados como ANULADA | Definitivo |
| 2008 | Documento único "Gabarito das questões de múltipla escolha", gerado em 09/04/2009, cinco meses após a prova; sem menção a preliminar ou definitivo | Entra com aviso (D10) |
| 2005 | Planilha consolidada de todas as áreas, gerada em 12/12/2006, treze meses após a prova; sem menção a preliminar ou definitivo | Entra com aviso (D10) |

Aviso exibido na questão: "Gabarito publicado pelo Inep, sem indicação de definitivo". Se um gabarito definitivo for encontrado, ele substitui este registro por nova versão, preservando o histórico.

## Revisão editorial ainda necessária

Os cadernos antigos são compartilhados: em 2005/2008 incluem blocos de Ciência da Computação, Engenharia e Sistemas de Informação; 2011 também inclui Licenciatura. O rótulo COMUM preserva esse fato. Não transcrever automaticamente todos os blocos como questões de Ciência da Computação.

Nos documentos recentes, conferir tipo de caderno, mapa de prova e gabarito correspondente. Mapa de prova não é gabarito. Variantes e sua deduplicação ainda exigem conferência editorial; o fluxo não resolve essa equivalência automaticamente. Imagens, anulações e discursivas continuam fora da publicação implementada. A meta de 20 questões oficiais revisadas permanece pendente; os três itens do seed continuam autorais demonstrativos.

## Entrada no banco e revisão assistida (28/10/2026)

Foram carregadas **605 ocorrências** em `question_intake` neste ambiente: 460 nos nove cadernos históricos, 81 na PND 2025 tipo 4 e 64 no caderno 0401 de 2024 derivado de compilação. Não são 605 questões únicas ou aprovadas. Todos os relatórios identificam a numeração esperada sem lacunas; isso não garante fidelidade integral do texto. A reextração de 2005/2008/2011 atualizou os mesmos 220 registros, recuperando 115 grupos de alternativas e preservando os IDs, a evidência original, as páginas, o escopo e os gabaritos. Repetir os três relatórios retornou 220 inalterados; veja a [validação histórica](reviews/legacy-options-validation.md).

| Edição | Ocorrências na fila | Limite principal |
| --- | ---: | --- |
| 2005 | 85 | Caderno compartilhado; 77 das 77 objetivas com alternativas estruturadas |
| 2008 | 80 | Caderno compartilhado; 70 das 71 objetivas estruturadas; Q8 tem alternativas visuais |
| 2011 | 55 | Caderno compartilhado; 50 das 50 objetivas com alternativas estruturadas |
| 2014 | 80 | Texto Unicode derivado do original; conferir código, fórmulas e notas do próprio PDF |
| 2017 | 80 | Texto Unicode derivado; alternativas AVL de Q9 precisam das imagens |
| 2021 | 80 | Análise assistida por item, incluindo 30 pares compartilhados |
| 2024 | 64 | Trechos auxiliares derivados; não substituem os originais |
| 2025 | 81 | Somente tipo 4, sem gabarito; discursiva sem número usa D1 técnico |

A fila contém 551 objetivas e 54 discursivas, incluindo anuladas e blocos de outros cursos. São 582 itens em HOLD e 23 para conferência. Nenhuma fonte foi automaticamente conferida, nenhuma revisão humana foi atribuída e nenhuma questão oficial foi publicada. O banco de produção não é preenchido automaticamente por esta entrega.

Agora 548 das 551 objetivas possuem grupos de alternativas. Essa contagem inclui quatro itens com algum texto de alternativa vazio: Q26/Q59 de 2005 e Q38/Q55 de 2008. Texto não vazio também pode estar corrompido, como nas fórmulas de Q27/2014. Os alertas `alternativa-vazia` permanecem. Há ainda figuras, símbolos, código, cabeçalhos intrusos e gabaritos pendentes; nenhuma edição está integralmente pronta para publicação.

A [análise de 2008](reviews/2008-question-review.md) registra 80 entradas, com análise conceitual concentrada nas 40 pertinentes ao percurso de CC: 13 sem nova pendência e 27 com revisão manual necessária. Os outros 40 itens permanecem identificados como blocos de Engenharia/Sistemas de Informação, sem aprovação conceitual. A [análise de 2021](reviews/2021-question-review.md) registra os 80 itens, com 23 sem nova pendência conceitual e 57 exigindo revisão manual. A continuidade [CNT-T1/CNT-V1](reviews/derived-text-quality.md) rechecou 16 itens: oito de 2014/2017 e Q1–Q8 de 2021 Bacharelado. Os pareceres de 2014 foram ampliados para cinco entradas e os de 2017 têm quatro; a revisão de Q2/2014 baseada no OCR anterior foi preservada como histórica e ainda precisa de novo confronto. As respostas oficiais permanecem preservadas.

### Reproduzir a extração e a importação

Com os PDFs individuais organizados por ano/ID conforme o catálogo:

```sh
npm run extract:questions -- --id enade-2005-comum-exam,enade-2008-comum-exam,enade-2011-comum-exam,enade-2021-bacharelado-exam,enade-2021-licenciatura-exam --directory enade-pdfs --output .local/import-review/historical
npm run extract:questions -- --id enade-2014-bacharelado-exam,enade-2014-licenciatura-exam,enade-2017-bacharelado-exam,enade-2017-licenciatura-exam --directory enade-pdfs --output .local/import-review/historical --repair-calibri --python .local/venv/bin/python
npm run extract:questions -- --id pnd-2025-computacao-pv-4 --directory enade-pdfs --output .local/import-review/recent
npm run import:questions -- --file .local/import-review/historical/enade-2008-comum-exam.questions.json --review data/question-reviews/2008-review.json
npm run import:questions -- --file .local/import-review/historical/enade-2021-bacharelado-exam.questions.json --review data/question-reviews/2021-review.json
```

O extrator usa Poppler (`pdftotext`, `pdftohtml`, `pdffonts`, `pdftoppm` e `pdfimages`, do pacote `poppler-utils`). Em 2005/2008/2011 sem OCR, a prova das letras exige fonte exclusiva A–E, ocorrências repetidas e correspondência de coordenadas; nomes de fontes e ordem das respostas não bastam. Ambiguidades conservam o texto bruto e os alertas. O OCR usa `por.traineddata` com hash e origem descritos acima; o modelo precisa existir localmente. Cada relatório é importado individualmente. Fontes precisam estar previamente cadastradas e íntegras. A ausência de gabarito, conteúdo ou imagem produz pendências; não é preenchida por suposição.

O script `node scripts/prepare-2024-auxiliary.mjs --file COMPILACAO.pdf --output .local/import-review/auxiliary` aceita somente a compilação identificada pelo SHA-256 fixado, prepara os trechos conhecidos e registra suas ferramentas e páginas em `data/auxiliary-sources.json`. A normalização do identificador do trailer permite repetir os bytes com as mesmas versões de Poppler registradas; não promete hashes idênticos entre versões diferentes. O original é somente lido. Os derivados são cadastrados como LOCAL, com títulos explícitos, e importados para HOLD; criação manual, promoção e publicação oficiais também rejeitam seus hashes enquanto forem fontes auxiliares.

### Cópia Unicode integrada (CNT-T1)

Para as quatro provas de 2014/2017, preparar Python isolado com `python3 -m venv .local/venv` e `.local/venv/bin/pip install --require-hashes -r scripts/requirements-pdf.txt` (pypdf 6.10.0, BSD-3-Clause). A API não executa Python. `--repair-calibri` usa somente arquivos originais do catálogo e o mapa fixado; `--ocr` é um modo separado, incompatível com essa opção. Adicionar `--crops PASTA` produz recortes do original e manifesto com geometria de todas as páginas; não da cópia de texto.

Os mesmos 160 itens foram atualizados, junto com oito pareceres de 2021; repetir os cinco relatórios retornou 200 inalterados. Os 605 IDs e evidências iniciais foram preservados, sem publicação nesta passagem. A conferência visual de recortes 2021 Q1–Q8 aprovou Q1/Q2/Q3/Q4/Q6/Q7 e bloqueou Q5/Q8; o [arquivo](../data/agent-reviews/enade-2021-bacharelado-exam.json) está ligado ao manifesto exato. Alterar os bytes exige nova conferência.

Em 29/10, o [lote Q9–Q16](reviews/2021-crop-batch-2.md) aprovou Q9/Q10/Q11/Q15/Q16 e reteve Q12/Q13/Q14. O [arquivo separado](../data/agent-reviews/enade-2021-bacharelado-exam-q9-q16.json) preserva a identidade real do novo conferente e usa os mesmos recortes/manifesto. Entre Q1–Q16 há 11 APPROVED e cinco BLOCKED; nenhum item foi publicado nesta etapa. Somente oito pareceres do Bacharelado foram atualizados, com 40 inalterados na repetição da importação.
