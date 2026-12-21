# ADR 022 — Questão impressa recomposta na largura do celular

Status: **proposta** (LEIT-2, 21/12/2026). Passa a aceita no merge, depois de revisão independente. Não altera a regra de fonte da [ADR-010](ADR-010-agent-review-and-question-images.md): o recorte oficial continua sendo a questão. Complementa a [ADR-021](ADR-021-structured-question-reading.md).

## Contexto

- A 390 px, a letra impressa fica abaixo de 11 px em 978 dos 1.221 recortes publicados ou prontos (80%), com 7,6 a 8,3 px como valor típico. A exceção são os cadernos em duas colunas, com recortes de cerca de 720 px.
- Hoje a saída é ampliar e arrastar na horizontal a cada linha. A WCAG 2.2 (1.4.10) pede leitura sem rolagem nas duas direções.
- A leitura estruturada (ADR-021) resolve com texto conferido, mas custa extração e conferência por questão. O piloto cobre 32 questões e ainda não foi conferido.

## Decisão

**Mover as palavras impressas, sem lê-las.** O navegador mede as linhas e as palavras do recorte pela tinta e as distribui na largura disponível. Cada palavra na tela é um pedaço do próprio recorte oficial.

- **Sem reconhecimento de texto.** Nenhuma letra é interpretada, transcrita ou corrigida. Por isso não há conferência editorial nova: não existe texto que possa divergir da prova.
- **Quando se aplica:** a letra ficaria abaixo de 80% do texto padrão do estudante na largura disponível. Em tela larga e nos recortes de coluna estreita, nada muda.
- **O que fica inteiro:** figuras, tabelas, fórmulas altas e linhas que o algoritmo não separa com segurança. Tocar nelas amplia o original naquele ponto.
- **Quando desiste:** sem linhas mensuráveis, ou se alguma tinta ficar fora das peças, o original aparece como hoje. São 17 dos 1.221 recortes.
- **Original a um toque:** "Ampliar original" continua igual. "Ajustar questões à tela", nas preferências de leitura, desliga a recomposição.
- **Leitor de tela:** a folha é uma única imagem, com o mesmo nome acessível do recorte.

### Módulos

| Arquivo (`apps/web/src`) | Responsabilidade |
| --- | --- |
| `crop-lines.ts` | Medir linhas, palavras e corpo da letra a partir da luminância. Puro, sem DOM |
| `crop-layout.ts` | Classificar as linhas e agrupar em parágrafos e figuras; conferir que nenhuma tinta sobrou |
| `crop-sheet.ts` | Converter pixels em medidas relativas ao texto (`em`) |
| `crop-layout.service.ts` | Ler os pixels da imagem carregada e guardar as últimas medidas |
| `public-question-loader.service.ts` | Pedir a medida assim que o recorte é decodificado |
| `question-crop.component.*` | Escolher entre folha e original, pela largura e pela preferência |

## Alternativas

| Opção | Por que não |
| --- | --- |
| Só o texto conferido (ADR-021 e LEIT-1c) | Melhor resultado por questão (busca, cópia, leitor de tela), mas cresce com o acervo. Continua valendo: havendo leitura conferida, ela pode substituir a folha |
| Régua que avança faixa a faixa sobre o recorte ampliado | Preserva a página, mas troca a leitura por uma sequência de gestos e não mostra o parágrafo inteiro |
| Recompor no servidor e guardar as medidas | Economiza alguns milissegundos por questão e cria migration, lote e invalidação. Cabe depois, com o mesmo módulo puro, se a medida em aparelho lento justificar |

## Consequências

- Funciona em todo recorte já publicado e nos próximos, sem migration, API ou etapa editorial.
- O navegador posiciona fundos em pixels inteiros, em qualquer densidade de tela. Largura, posição e espaço de cada palavra usam a mesma grade (`round()` no CSS) e a linha de base impressa é preservada. Em navegador sem `round()`, a folha funciona, com espaços menos regulares.
- O tamanho segue o ajuste de texto do estudante e o do navegador, o que a imagem não fazia.
- A imagem é medida no aparelho, antes de a questão aparecer, junto com a espera pelo recorte que o carregador já fazia. A folha entra na primeira pintura, sem deslocar as alternativas (CLS 0). Com CPU 4× mais lenta, em três questões e três cargas cada, o texto apareceu entre 0,02 e 0,45 s depois do recorte de hoje. Falta medir em aparelho real.
- Nas telas que não passam pelo carregador, ou se o recorte demorar mais de 800 ms, a folha reserva a área estimada de texto até a medida.
- A quebra de linha impressa some. A questão que cita "linha 24" traz o número impresso e continua clara; um texto que dependa da quebra sem número precisa do original.

## Limites conhecidos

- Código dentro de moldura e linhas de código com entrelinha muito apertada continuam no tamanho da figura, e uma mesma questão pode misturar os dois tamanhos (ENADE 2021 ADS, Q10).
- O hífen de fim de linha continua impresso quando a palavra volta a ficar inteira ("senti-do"), porque não dá para distingui-lo do hífen da palavra sem ler o texto.
- Itens "(  )" em sequência podem ficar no mesmo parágrafo (POSCOMP 2017, Q33), assim como um item depois de outro que enche a linha, quando os dois marcadores têm larguras diferentes ("I." e "II.", POSCOMP 2009, Q48).
- Palavras com espaço largo no PDF podem quebrar no meio (ENADE 2017 Bacharelado, Q19).
