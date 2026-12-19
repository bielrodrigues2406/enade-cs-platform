# Gabarito do ENADE 2026 (GAB-26)

Pedido de Gabriel em 30/11/2026, dia seguinte à prova. Página pública `/gabarito-2026`, sem conta. Até 19/12/2026 a página mostrava a resolução própria como gabarito extraoficial. Desde então, com autorização de Gabriel, as letras são as do gabarito preliminar oficial, na [conferência com o Inep](#conferência-com-o-gabarito-preliminar-do-inep-15122026).

## Cadernos disponíveis

- Os cadernos 3101, 3103, 3104 e 3105 de Ciência da Computação foram conferidos nas pastas `enade3101`, `enade 2026`, `enade3104` e `enade3105` do Drive de Gabriel. A conferência usa o texto impresso da prova e ignora as marcações manuscritas.
- O caderno 3102 não foi fotografado. A ordem dele foi conferida pelo texto do PDF oficial da Prova 2.
- Os cinco cadernos usam o mesmo acervo de 75 objetivas, com 45 por caderno e a mesma ordem de alternativas em cada questão. A discursiva é comum a todos.

  | Caderno | Formação Geral (01–15) | Específico (16–45) |
  | --- | --- | --- |
  | 3101 | 3104 11–15 + 3105 11–15 + 3103 01–05 | 3104 36–45 + 3105 36–45 + 3103 16–25 |
  | 3102 | 3105 11–15 + 3103 01–10 | 3105 36–45 + 3103 16–35 |
  | 3103 | 3103 01–15 | 3103 16–45 |
  | 3104 | 3103 06–15 + 5 questões dos blocos adicionais | 3103 26–45 + 10 questões dos blocos adicionais |
  | 3105 | 3103 11–15 + 3104 11–15 + 5 questões dos blocos adicionais | 3103 36–45 + 3104 36–45 + 10 questões dos blocos adicionais |

  As questões ficam em `answer-key-2026.{general,specific}.ts` (3103) e `answer-key-2026.extra-*.ts` (blocos adicionais). A ordem de cada caderno fica em `answer-key-2026.booklets.ts`.
- **Figuras:** mapas das questões 10 e 11 recortados das fotos, com perspectiva corrigida e papel branqueado (`apps/web/public/enade-2026/*.webp`); árvore da questão 39 (`arvore-busca.svg`), autômato de detecção de ataques (`automato-ataques.svg`, usado em 3101 Q17, 3104 Q37 e 3105 Q27) e grafo da discursiva (`discursiva-grafo.svg`) redesenhados em SVG.
- **Respostas e comentários:** as letras são do gabarito preliminar do Inep. Os comentários são resolução nossa, escrita com IA, sem revisão de professor. Rotulados na tela. O filtro de ressalvas inclui as divergências com o Inep. No 3103 aparecem 10, 14, 28, 37 e 45. Entre as questões adicionais há ressalvas sobre bets, kⁿ sequências e OSI × TCP/IP.
- **Página:** masthead editorial sobre papel com abas dos cinco cadernos (`3101` a `3105`) e link direto (`?caderno=` e `?q=`); mesa única de conferência no topo alternando entre **Folha de gabarito** (formato Inep Item | Gabarito, discursiva clicável em `***`, pronta para `@media print`) e **Marcar minha prova** (cartão-resposta óptico em 3 colunas com desmarcação individual e placar estável no `localStorage`), ambas abrindo um painel rápido (`<dialog>` lateral no desktop / gaveta inferior no celular) sem deslocar a rolagem; caderno comentado paginado uma folha por vez (46 folhas na ordem da prova), com índice lateral fixo no desktop, gaveta `<dialog>` no celular, modo "Duas páginas" (`≥ 1180 px`), navegação `←`/`→`, modo "Ocultar gabarito", busca e filtros; contagem clicável por área com percentual/status e colofão "Como fizemos". Chamada na página pública e no painel, e uma novidade com destino `gabarito`.
- **Código:** dados em `answer-key-2026*.ts` (tipos, questões, contas puras), componentes de apresentação `answer-key-*.component.*` (folha, painel rápido `peek`, caderno paginado, cartão óptico, questão, discursiva, bloco de conteúdo, trecho com itálico/código, chamada). Carregados sob demanda; o pacote inicial só ganha a chamada (~7 kB).
- A folha indica a posição na sequência visível. Clicar na alternativa marca ou limpa a resposta. Arrastar permite copiar. Quando as letras divergem, a comparação mostra ambas e a contagem segue o Inep. Ocultar o gabarito esconde ambas até marcar ou revelar.
- **Testes:** `tests/answer-key-2026.test.ts` (dados e contas) e `tests/browser/answer-key.spec.ts` (fluxo público, folha e painel rápido sem deslocar rolagem, salto ao caderno, paginação e teclado, modo sem spoiler e duas páginas, conferência sem deslocamento e desmarcação, busca, abas e 320 px).

## Conferência editorial do 3101 (01/12/2026)

Nas 43 fotos, foram conferidos o número, o enunciado e a posição das alternativas A–D das 45 objetivas, além da tabela e dos três itens da discursiva. Toda a composição foi reaproveitada a partir da entrega do Claude no [PR #71](https://github.com/bielrodrigues2406/enade-cs-platform/pull/71). A resolução independente confirmou as letras abaixo. A aba abre diretamente com `/gabarito-2026?caderno=3101` e guarda as marcações por caderno.

| Questões | Letras extraoficiais, na ordem |
| --- | --- |
| 01–15 | `CAABADDCABBABBC` |
| 16–25 | `DDDDBADAAC` |
| 26–35 | `AADBCACADB` |
| 36–45 | `BCDACBABDC` |

- As ressalvas do 3101 estão nas questões 05 (liberdade de escolha implícita no texto sobre apostas), 21 (tempo de cópia e espaço têm a mesma ordem, Θ(n · kⁿ)) e 23 (nomenclatura da camada de enlace no TCP/IP).
- Cálculos conferidos: o autômato da 17 aceita 850 de 1.000 sessões. O grafo de conflitos da 18 precisa de três cores. Na 34, a média dos preços é 63,75 e a consulta da alternativa D retorna *Dom Casmurro* e *SQL e Teoria Relacional*. Na 44, o teste t produz p ≈ 0,82265, acima de 0,05.
- Os comentários compartilhados foram ajustados para explicitar as condições do enunciado e evitar generalizações sobre população, arquitetura de processadores, Scrum, Huffman, redes, SQL, GPUs, memória virtual e classificação. No roteiro da discursiva, a tabela determina um grafo ponderado e há diferença entre os graus de entrada e saída de S0. A busca gulosa por maior recompensa imediata entra em um laço em S2. O único caminho até G passa por S1 e soma 10.

## Conferência com o gabarito preliminar do Inep (15/12/2026)

O Inep publicou as provas e os gabaritos preliminares de 2026 na aba `2026` de [Provas e Gabaritos](https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enade/provas-e-gabaritos). A Prova N do Inep corresponde ao caderno 310N. Nenhuma questão foi anulada. O gabarito definitivo sai até 30/04/2027 (Edital nº 49/2026, item XXVI).

**Reconferência em 19/12/2026, antes da publicação.** Os cinco PDFs foram baixados de novo e têm o mesmo SHA-256 da tabela abaixo. A aba 2026 ainda lista os mesmos arquivos, não há versão `_v3` nem `_v2` para 3101 e 3105, e não há aviso de anulação.

| Caderno | Gabarito | Data no PDF | SHA-256 |
| --- | --- | --- | --- |
| 3101 | [GB_1](https://download.inep.gov.br/enade/provas_e_gabaritos/2026_ciencia_da_computacao_GB_1.pdf) | 19/11/2026 | `91171128780485a69356bd81a5673555a92c4aa2efe448083dad075d6abaf27d` |
| 3102 | [GB_2_v2](https://download.inep.gov.br/enade/provas_e_gabaritos/2026_ciencia_da_computacao_GB_2_v2.pdf) | 07/12/2026 | `a558f83f940906da6835c5df2e65133b0c1ad3e02858909eb610e975ad0a45c0` |
| 3103 | [GB_3_v2](https://download.inep.gov.br/enade/provas_e_gabaritos/2026_ciencia_da_computacao_GB_3_v2.pdf) | 07/12/2026 | `512ad1055ebd30273b33efaf59bf0b5f0d7ac86821acbf52d26eba1b84c39016` |
| 3104 | [GB_4_v2](https://download.inep.gov.br/enade/provas_e_gabaritos/2026_ciencia_da_computacao_GB_4_v2.pdf) | 07/12/2026 | `fc5375f5caebe7899062036b9855b3faf66014c1ef84cf7d1fade3d85dced294` |
| 3105 | [GB_5](https://download.inep.gov.br/enade/provas_e_gabaritos/2026_ciencia_da_computacao_GB_5.pdf) | 03/12/2026 | `7f889b4a6513ebca29f73088c90d7e6d08083427fbe67e2fbc4bb26979358872` |

As versões sem `_v2` dos cadernos 3102 a 3104 respondem 404. Os cadernos de prova também foram baixados (`..._PV_1.pdf` a `..._PV_5.pdf`). O servidor `download.inep.gov.br` envia só o certificado final; o download usou a cadeia intermediária da RNP, como no ADR-020, sem desligar a verificação TLS.

**Letras.** As 45 letras de cada caderno estão em `apps/web/src/answer-key-2026.official.ts` e fixadas em `tests/answer-key-2026.test.ts`. 73 das 75 questões do acervo batem com a nossa resolução. As duas divergências aparecem em vários cadernos:

| Questão do acervo | Inep | Caderno | Números nos cadernos | Leitura |
| --- | --- | --- | --- | --- |
| 3103-28 (computabilidade de x, y, z, w reais) | A | B | 3102 Q38 · 3103 Q28 · 3104 Q18 | Como os reais não são enumeráveis, o programa da estudante A não percorre todas as possibilidades, e a proposta do estudante B depende desse programa. Nossa resolução tinha considerado só o problema da parada. A leitura do Inep é defensável. |
| 3103-37 (regressão t = 140 + 3,5x) | B | D | 3103 Q37 · 3104 Q27 · 3105 Q17 | Na p. 36 do PDF oficial, β₁ = 3,5 é positivo, então t aumenta com x; a alternativa B diz que diminui. O texto impresso não sustenta a letra preliminar. Fica registrada como divergência até o definitivo. |

A página usa a letra do Inep nas duas, marca a questão com ressalva e mostra a letra da nossa resolução. O comentário explica a diferença. O tipo `ObjectiveQuestion` ganhou `ownAnswer`, preenchido só quando a resolução diverge. A contagem da conferência na página vem de `divergentQuestionIds`.

**Texto.** Os enunciados e as alternativas dos cadernos 3101, 3103, 3104 e 3105 foram comparados ao texto extraído dos PDFs oficiais, com espaços e pontuação normalizados. Três transcrições foram corrigidas:

- `fg-bets`: "As transações com apostas superaram o atual".
- `ce-automato`: estados `Q = {I, N, S, A, B}`, entradas `Σ = {NOR, INC, ATK, FP, BLK}` e estados finais `F = {N, B}`.
- `ce-semaforo`: o enunciado remete à figura "Cruzamento ruas A e B". Uma nota nossa diz que os semáforos 1 controlam a rua A e os semáforos 2 a rua B, conforme a p. 28 do PDF.

As outras diferenças são as descrições próprias dos gráficos das questões de FG (IBGE e Anthropic) e as fórmulas lógicas da 3103-34, que o extrator de texto não lê. Elas foram conferidas visualmente.

**Fora do escopo desta conferência.** A aba 2026 também traz provas e gabaritos de Engenharia de Computação, Sistemas de Informação, ADS, Gestão da TI e Redes de Computadores, além das versões ledor e ampliada. Esses cursos ficam para uma entrega própria.

## Pendências

2. **Poses do Dudu:** feitas (30/11). `gabarito` na capa, `cadernos` nas abas sem fotos, `grafico` nas áreas, `carimbo` na chamada e `prova-entregue` no painel até 14 dias depois da prova.
3. **Gabarito oficial:** preliminar conferido em 15/12/2026 ([seção acima](#conferência-com-o-gabarito-preliminar-do-inep-15122026)). Falta repetir a conferência com o gabarito definitivo, previsto até 30/04/2027, e acompanhar se o Inep mantém B na 3103-37. A discursiva só terá padrão de resposta com o definitivo.
4. **Revisão humana** das respostas e comentários por um professor.

## Ideia registrada: folha de gabarito no formato do Inep

Gabriel enviou, em 30/11, a imagem do *Gabarito definitivo* de 2021 publicado pelo Inep: uma tabela de duas colunas, **Item | Gabarito**, na ordem do caderno, com as discursivas intercaladas (gabarito `***`) e questões **ANULADAS** escritas por extenso. Pediu para lembrar dessa ideia.

Aproveitamento proposto, sem copiar logotipos nem a identidade visual do Inep:

- **Feito:** a vista "folha de gabarito" por caderno, no formato Item | Gabarito, com a discursiva em `***` depois da questão 15 e impressão limpa via "Imprimir folha" (`@media print`). **Falta:** exportar como imagem compartilhável.
- O tipo de resposta passa a aceitar os estados do Inep: letra, **anulada** e discursiva (`***`), além de **preliminar** e **definitivo**.
- **Feito com o preliminar:** a página usa a letra do Inep e, quando a nossa resolução diverge, mostra a letra própria na questão. **Falta:** marcar anuladas quando houver e trocar o status para definitivo. Questão anulada conta como acerto para todos na conferência, como na correção oficial.
- O mesmo formato serve para as edições anteriores já no banco (`data/answer-key-finality.json`).
