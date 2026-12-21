# ADR 020 — ENEM e PND de todas as licenciaturas

Status: **aceita** (05/12/2026).
- Proposta do Claude.
- Gabriel decidiu as quatro questões em aberto: D25 a D28 no [quadro](WORKBOARD.md#tomadas).
- O modelo de dados do ENEM ainda não tem migration. Ele sai como contrato (`ENEM-MOD1`) antes do código, com número reservado no quadro.

Complementa a [ADR-017](ADR-017-multi-exam-architecture.md) (famílias de provas), a [ADR-018](ADR-018-tracks-courses-areas.md) (trilhas) e a [ADR-019](ADR-019-public-question-pages.md) (página pública por questão).

## Contexto

Pedido de Gabriel em 05/12/2026: "vamos ser ambiciosos: adicionar o ENEM. Pense em mais provas."

### Público e concorrência

Fontes no fim.

- **ENEM 2025:** 4.811.338 inscrições confirmadas.
- **PND 2025**, primeira edição: 1.086.914 inscritos, 51,58% em Pedagogia. A família PND já existe no banco, mas só com Computação.
- **Encceja 2025:** 744.164 inscritos (fonte secundária).
- **Acervo do ENEM:** cerca de 3,8 mil questões nas aplicações regulares, sem contar reaplicações. A conta é 11 × 63 de 1998 a 2008, mais 17 × 185 de 2009 a 2025.
- **Concorrente:** o Todas do ENEM anuncia 3.833 itens de 1998 a 2025. Na [consulta registrada](COMPUTING-PLATFORM-VISION.md), o acesso grátis se limitava aos itens de 2025.

### O que o motor já resolve e o que falta

O motor já tem família, formato da edição, trilha, página pública por questão e crédito da fonte.

Para o ENEM, faltam:

1. **Cadernos coloridos.** A mesma questão aparece em posição diferente em cada cor.
   - A ADR-017 previu a ocorrência da questão por caderno (`exam_occurrence`), mas a adiou para a Fase 2.
   - A regra 2 da ADR-019 nega página pública a edições em variantes até existir uma variante canônica.
2. **Língua estrangeira.** As questões 1 a 5 de Linguagens existem em inglês e em espanhol.
3. **Itens anulados e cadernos adaptados.** O arquivo de itens marca a anulação e os itens adaptados, e um dos cadernos é o de leitor de tela.
4. **Nota pela TRI.** A nota oficial não pode ser reproduzida. Os parâmetros permitem só uma estimativa.
5. **Redação.** Tem contrato próprio e fica fora do primeiro lote, como a `PAN-ENEM1` já previa.

### Microdados conferidos em 05/12/2026

Os zips oficiais de `download.inep.gov.br` foram lidos por requisições parciais (HTTP Range). Foram lidos só o índice, os cabeçalhos e o arquivo de itens inteiro, que tem cerca de 0,1 MB. Nenhum zip foi baixado inteiro e nenhum dado de participante foi impresso ou guardado.

| Ano | Itens distintos | Provas (cor × dia × aplicação) | Com parâmetros da TRI | Com habilidade | Respostas por participante |
| --- | --- | --- | --- | --- | --- |
| 2009 | 360 | 32 | 98% | 25% | sim |
| 2010 | 370 | 32 | 94% | 50% | sim |
| 2011 | 370 | 20 | 98% | 100% | sim |
| 2012 | 460 | 22 | 100% | 100% | sim |
| 2013 | 393 | 24 | 100% | 71% | sim |
| 2014 | 566 | 36 | 99% | 55% | sim |
| 2015 | 392 | 60 | 100% | 33% | sim |
| 2016 | 393 | 56 | 99% | 100% | sim |
| 2017 | 553 | 40 | 100% | 100% | sim |
| 2018 | 383 | 40 | 99% | 100% | sim |
| 2019 | 373 | 42 | 98% | 100% | sim |
| 2020 | 582 | 92 | 99% | 100% | sim |
| 2021 | 400 | 116 | 99% | 100% | sim |
| 2022 | 381 | 116 | 98% | 100% | sim |
| 2023 | 381 | 120 | 100% | 100% | sim |
| 2024 | 381 | 120 | 99% | 100% | sim, no arquivo `RESULTADOS` |
| 2025 | 565 | 132 | 99% | 100% | sim, no arquivo `RESULTADOS` |

As porcentagens contam linhas do arquivo de itens (item × prova). Uma aplicação regular tem 185 itens; o arquivo de cada ano reúne mais de uma aplicação, e separar a regular das demais fica para o dossiê.

**O que isso permite:**

- **Mapa dos cadernos.** De 2009 a 2025, `ITENS_PROVA_<ano>.csv` liga cada item (`CO_ITEM`) à prova (`CO_PROVA`), à cor (`TX_COR`) e à posição no caderno (`CO_POSICAO`). Traz também gabarito, área, habilidade, anulação (`IN_ITEM_ABAN`, `TX_MOTIVO_ABAN`) e os parâmetros da TRI (`NU_PARAM_A/B/C`). Esse mapa resolve a permutação dos cadernos coloridos sem depender só da leitura dos PDFs.
- **As cores trocam só a ordem das questões, não a das alternativas.** Em 2019, 2024 e 2025, nenhum item tem gabarito diferente entre as cores. Em 2009, um item tem, e precisa ser conferido no PDF.
- **Percentual nacional por alternativa.** De 2009 a 2025, cada participante tem a prova que fez (`CO_PROVA_<área>`) e o vetor de respostas (`TX_RESPOSTAS_<área>`, 45 posições). Com o mapa dos cadernos, dá para contar, em cada item, quantos participantes marcaram cada alternativa.

**Limites:**

- **1998 a 2008:** não há arquivo de itens. Em 2008, o participante tem um vetor único de 63 respostas (`TX_RESPOSTAS_OBJETIVA`). Os anos de 1998 a 2007 não foram conferidos.
- **Habilidade** incompleta em 2009, 2010 e de 2013 a 2015.
- **Volume.** Os zips têm de 370 MB a 1 GB, e o arquivo de participantes chega a 5 GB descompactado. O processamento precisa ser em fluxo, sem carregar o arquivo inteiro na memória.
- **Compressão.** `RESULTADOS_2025.csv` usa Deflate64, que o `zipfile` do Python não lê. A leitura usou o pacote `inflate64`.
- **Certificado.** `download.inep.gov.br` envia só o certificado final, sem o intermediário "RNP ICPEdu GR46 OV TLS CA 2025". Esse intermediário é público, emitido pela raiz GlobalSign R46, e está em `secure.globalsign.com/cacert/rnpicpedugr46ovtlsca2025.crt`. Clientes que verificam a cadeia, como Python e curl, falham sem ele. O downloader deve acrescentá-lo ao conjunto de autoridades, **sem desligar a verificação**. Desde 21/12/2026 o downloader de provas (`scripts/lib/source-download.mjs`) faz isso: para esse host, passa ao curl as autoridades do sistema mais `data/tls/rnp-icpedu-gr46-ov-tls-ca-2025.pem`, cuja impressão SHA-256 o teste `tests/source-download.test.ts` fixa. O certificado vale até 19/11/2030. Se o Inep trocar de cadeia antes disso, o download volta a falhar com erro de TLS e o arquivo precisa ser substituído pelo novo intermediário publicado pela autoridade emissora.

### Listagem oficial de provas e gabaritos, conferida em 05/12/2026

A página "Provas e gabaritos" do ENEM no portal do Inep tem uma página por ano, de 1998 a 2026.

- **29 edições.** A de 2026 já tem cadernos e gabaritos publicados. Os microdados de 2026 não foram conferidos, e o primeiro lote continua de 2009 a 2025 (D25).
- **1998 a 2008:** cada ano traz só a prova (`<ano>_amarela.pdf`), sem link de gabarito na listagem.
- **Cores estáveis de 2009 a 2026:** no 1º dia, o caderno 1 é o azul; no 2º, o 7 é o azul e o 5, o amarelo.
- **A divisão das áreas por dia mudou em 2017.**
  - De 2009 a 2016, o 1º dia tinha Ciências Humanas e Ciências da Natureza; o 2º, Redação, Linguagens e Matemática. Em 2009, a capa do 1º dia põe Ciências da Natureza antes de Ciências Humanas.
  - Desde 2017, o 1º dia tem Linguagens, Redação e Ciências Humanas; o 2º, Ciências da Natureza e Matemática.
  - A capa do 1º dia de 2020 não tem as áreas como texto, e elas foram lidas nos títulos de seção do miolo.
- **Exemplo das cores (ENEM 2025, 1º dia).** As provas da aplicação regular foram reconhecidas por baterem item a item com o gabarito oficial de cada caderno: azul, Linguagens 1459 e Ciências Humanas 1447; amarelo, 1460 e 1448.
  - Das 85 questões fora da língua estrangeira (6 a 90), nenhuma tem o mesmo número nos dois cadernos.
  - A questão 70 do azul é a 85 do amarelo, com o mesmo texto no PDF e gabarito B nos dois.

O laboratório usa essa listagem em `design/lab/tools/build_enem.py` (`ENEM-DES1`). A ferramenta tira a capa da página 1 de cada caderno, lê as áreas na capa e recorta o par do exemplo das cores. Antes de recortar, confere que a questão começa pela frase esperada.

## Decisão

1. **D25 — Ordem.**
   1. ENEM objetivo de 2009 a 2025 e PND de todas as licenciaturas, em paralelo.
   2. Depois, ENEM de 1998 a 2008 e Encceja.
   3. Medicina (ENAMED, Revalida) só com revisão de especialista real.
   4. Bancas privadas (CNU, OAB) só depois de parecer jurídico, com salvaguardas como as do POSCOMP.

   As provas do Inep vêm primeiro porque têm a mesma base de fonte e de uso do ENADE já publicado. Nada disso é lançamento simultâneo: cada frente abre por lote conferido, como em D18.
2. **D26 — ENEM estreia sem explicação.**
   - A questão entra com enunciado, recorte original, gabarito oficial e fonte, sem explicação gerada por IA.
   - As explicações são liberadas área por área (Linguagens, Humanas, Natureza e Matemática), quando todas as da área passarem pela conferência da [ADR-010](ADR-010-agent-review-and-question-images.md) e de D15: quem explica não confere.
   - Isso aplica D11 (questão oficial pode sair sem explicação) e define a unidade de liberação no ENEM: a área.
3. **D27 — Domínio.** `cadernocc.com.br` continua por enquanto, com a marca Caderno. Trocar o domínio é decisão futura de Gabriel.
4. **D28 — Menores de idade.**
   - Estudar continua sem conta: questão, gabarito, busca e estatística abrem sem login.
   - A conta é opcional e pede o mínimo de dados.
   - Base: LGPD, art. 14 (dados de crianças e adolescentes tratados no melhor interesse deles).
   - Nenhuma função nova do ENEM pode exigir conta para o que hoje é aberto.

## Proposta técnica a detalhar no contrato (`ENEM-MOD1`)

Ainda não decidida. Registrada aqui para o dossiê (`PAN-ENEM1`) e a extração conferirem antes da migration.

1. **Família e trilha.** A família `ENEM` (Inep) tem a trilha `/enem`, e as quatro áreas de conhecimento são as áreas dela. O contrato escolhe entre um curso próprio e áreas de família (ADR-018, decisão 3).
2. **Questão é o item.**
   - A questão do ENEM corresponde ao item do Inep (`CO_ITEM`).
   - Cada caderno em que o item aparece é uma ocorrência, com prova, cor, dia e posição. Isso implementa a `exam_occurrence` da ADR-017.
   - O mapa vem do arquivo de itens. O publicador confere esse mapa contra o PDF e o gabarito oficial e recusa o lote se número, posição ou gabarito divergirem.
3. **Número canônico.** A página pública usa a numeração de um caderno de referência por dia, a ser escolhido no dossiê. A regra 2 da ADR-019 passa a aceitar a variante canônica declarada. As outras cores redirecionam para ela.
4. **Língua estrangeira.** O item em inglês e o item em espanhol da mesma posição são questões distintas, ligadas pela posição e pela língua (`TP_LINGUA`).
5. **Percentual por alternativa.**
   - É calculado fora do servidor, a partir dos microdados, e só o agregado por item entra no banco: total de respostas e quantidade por alternativa.
   - Nenhuma linha de participante é guardada.
   - A tela mostra o total e a fonte ("Microdados do ENEM 2023, Inep") e não apresenta o número como nota nem como previsão.
   - Cadernos adaptados entram no total do item, para não expor grupos pequenos.
6. **TRI.** Fica fora do primeiro lote. Se entrar, é como estimativa rotulada, a partir dos parâmetros oficiais, e nunca como "sua nota no ENEM".

## Divisão do trabalho

| Tarefa | Dono | Entrega |
| --- | --- | --- |
| `PAN-ENEM1` | Codex | Dossiê: matriz, cadernos por cor e dia, línguas, adaptados, reaplicações e PPL, caderno de referência por dia e condições de uso dos PDFs e microdados |
| `ENEM-INV1` | Antigravity | Inventário dos PDFs de 2009 a 2025 (provas por cor e dia, gabaritos, retificações), com hash e URL oficial. A extração vem em seguida, por ano |
| `ENEM-MOD1` | Claude | Contrato e migration do ENEM, depois do dossiê e do inventário |
| `ENEM-DATA1` | Claude | Leitura em fluxo dos microdados e agregados por item, com testes; inclui a cadeia de certificados do Inep no downloader |
| `ENEM-DES1` | Claude | "Todas as provas" e página do ENEM no laboratório, depois no Angular |
| `PND-LIC1` | a definir | Inventário da PND 2025 e 2026 por licenciatura e regra da variante canônica (ADR-019, regra 2) |

## Consequências

- O acervo deixa de ser só de Computação. A página inicial passa a perguntar qual prova a pessoa vai fazer, e o sumário vira "Todas as provas", agrupado por exame.
- A ADR-019 ganha a regra da variante canônica, usada também pela PND e pelo ENADE das Licenciaturas 2024.
- A escala muda: cerca de 3,8 mil questões do ENEM, mais a PND. A extração e a conferência precisam rodar por lote, sem misturar provas.
- O público passa a incluir menores de idade. Toda tela nova é revisada com D28.
- O risco de erro em explicação cresce com o público. D26 limita esse risco na estreia.

## Fontes

- [ENEM 2025: 4,8 milhões de inscritos (CNN Brasil)](https://www.cnnbrasil.com.br/educacao/enem-2025-inep-confirma-mais-de-48-milhoes-de-inscritos/)
- [PND: mais de 1 milhão de inscritos (Agência Gov)](https://agenciagov.ebc.com.br/noticias/202510/mais-de-um-milhao-inscritos-prova-nacional-docente)
- [PND por área de licenciatura (Diário do Nordeste)](https://diariodonordeste.verdesmares.com.br/papo-carreira/pnd-2025-veja-as-areas-de-licenciatura-com-mais-inscritos-1.3700188)
- [Encceja 2025 (Quero Bolsa, citando o Inep)](https://querobolsa.com.br/revista/encceja-2025-tem-reducao-no-numero-de-inscritos-em-comparacao-a-2024)
- [Microdados do ENEM (Inep)](https://www.gov.br/inep/pt-br/acesso-a-informacao/dados-abertos/microdados/enem)
- [CMRI: decisão sobre os parâmetros da TRI](https://www.gov.br/casacivil/pt-br/assuntos/colegiados/comissao-mista-de-reavaliacao-de-informacoes-cmri/decisoes-de-recurso-de-4a-instancia/2022/decisao-113-2022-nup-23546-022178-2022-63.pdf)
- [LGPD, art. 14](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm)
