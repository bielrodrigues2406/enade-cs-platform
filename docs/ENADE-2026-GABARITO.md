# Gabarito extraoficial do ENADE 2026 (GAB-26)

Pedido de Gabriel em 30/11/2026, dia seguinte à prova. Página pública `/gabarito-2026`, sem conta.

## Cadernos disponíveis

- Os cadernos 3101, 3103, 3104 e 3105 de Ciência da Computação foram conferidos nas pastas `enade3101`, `enade 2026`, `enade3104` e `enade3105` do Drive de Gabriel. A conferência usa o texto impresso da prova e ignora as marcações manuscritas.
- Os quatro cadernos usam o mesmo acervo de 75 objetivas, com 45 por caderno e a mesma ordem de alternativas em cada questão. A discursiva é comum aos quatro.

  | Caderno | Formação Geral (01–15) | Específico (16–45) |
  | --- | --- | --- |
  | 3101 | 3104 11–15 + 3105 11–15 + 3103 01–05 | 3104 36–45 + 3105 36–45 + 3103 16–25 |
  | 3103 | 3103 01–15 | 3103 16–45 |
  | 3104 | 3103 06–15 + 5 questões dos blocos adicionais | 3103 26–45 + 10 questões dos blocos adicionais |
  | 3105 | 3103 11–15 + 3104 11–15 + 5 questões dos blocos adicionais | 3103 36–45 + 3104 36–45 + 10 questões dos blocos adicionais |

  As questões ficam em `answer-key-2026.{general,specific}.ts` (3103) e `answer-key-2026.extra-*.ts` (blocos adicionais). A ordem de cada caderno fica em `answer-key-2026.booklets.ts`.
- **Figuras:** mapas das questões 10 e 11 recortados das fotos, com perspectiva corrigida e papel branqueado (`apps/web/public/enade-2026/*.webp`); árvore da questão 39 (`arvore-busca.svg`), autômato de detecção de ataques (`automato-ataques.svg`, usado em 3101 Q17, 3104 Q37 e 3105 Q27) e grafo da discursiva (`discursiva-grafo.svg`) redesenhados em SVG.
- **Respostas e comentários:** resolução nossa, escrita com IA, sem revisão de professor. Rotulados na tela. Ressalvas: no 3103, 10, 14, 28 e 45; nas novas, bets, kⁿ sequências e OSI × TCP/IP.
- **Página:** masthead editorial sobre papel com abas dos quatro cadernos (`3101`, `3103`, `3104`, `3105`) e link direto (`?caderno=` e `?q=`); mesa única de conferência no topo alternando entre **Folha de gabarito** (formato Inep Item | Gabarito, discursiva clicável em `***`, pronta para `@media print`) e **Marcar minha prova** (cartão-resposta óptico em 3 colunas com desmarcação individual e placar estável no `localStorage`), ambas abrindo um painel rápido (`<dialog>` lateral no desktop / gaveta inferior no celular) sem deslocar a rolagem; caderno comentado paginado uma folha por vez (46 folhas na ordem da prova), com índice lateral fixo no desktop, gaveta `<dialog>` no celular, modo "Duas páginas" (`≥ 1180 px`), navegação `←`/`→`, modo "Ocultar gabarito", busca e filtros; contagem clicável por área com percentual/status e colofão "Como fizemos". Chamada na página pública e no painel, e uma novidade com destino `gabarito`.
- **Código:** dados em `answer-key-2026*.ts` (tipos, questões, contas puras), componentes de apresentação `answer-key-*.component.*` (folha, painel rápido `peek`, caderno paginado, cartão óptico, questão, discursiva, bloco de conteúdo, trecho com itálico/código, chamada). Carregados sob demanda; o pacote inicial só ganha a chamada (~7 kB).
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

## Pendências

2. **Poses do Dudu:** feitas (30/11). `gabarito` na capa, `cadernos` nas abas sem fotos, `grafico` nas áreas, `carimbo` na chamada e `prova-entregue` no painel até 14 dias depois da prova.
3. **Gabarito oficial:** conferido em 03/12/2026 no portal do Inep ([Provas e Gabaritos](https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enade/provas-e-gabaritos) — última aba publicada ainda é `2025` — e [Notícias do Enade](https://www.gov.br/inep/pt-br/assuntos/noticias/enade)) e no Anexo IV (Bacharelados e Cursos Superiores de Tecnologia) da [Republicação do Edital nº 49/2026](https://download.inep.gov.br/enamed/republicacao_do_Edital_n_49_de_2026.pdf): **ainda não publicado**. Pelo cronograma do Edital nº 49/2026, a divulgação dos cadernos de prova e dos **gabaritos preliminares** das objetivas está prevista **até 11/12/2026** (item XVI) e a dos **gabaritos finais** e expectativas discursivas **até 30/04/2027** (item XXVI). Assim que sair o preliminar, comparar questão a questão com `/gabarito-2026`, corrigir e mostrar as divergências (ideia abaixo).
4. **Revisão humana** das respostas e comentários por um professor.

## Ideia registrada: folha de gabarito no formato do Inep

Gabriel enviou, em 30/11, a imagem do *Gabarito definitivo* de 2021 publicado pelo Inep: uma tabela de duas colunas, **Item | Gabarito**, na ordem do caderno, com as discursivas intercaladas (gabarito `***`) e questões **ANULADAS** escritas por extenso. Pediu para lembrar dessa ideia.

Aproveitamento proposto, sem copiar logotipos nem a identidade visual do Inep:

- **Feito:** a vista "folha de gabarito" por caderno, no formato Item | Gabarito, com a discursiva em `***` depois da questão 15 e impressão limpa via "Imprimir folha" (`@media print`). **Falta:** exportar como imagem compartilhável.
- O tipo de resposta passa a aceitar os estados do Inep: letra, **anulada** e discursiva (`***`), além de **preliminar** e **definitivo**.
- Quando o Inep publicar o gabarito preliminar e depois o definitivo, a página mostra lado a lado o nosso e o oficial, marca as divergências e as anuladas. Questão anulada conta como acerto para todos na conferência, como na correção oficial.
- O mesmo formato serve para as edições anteriores já no banco (`data/answer-key-finality.json`).
