# Gabarito extraoficial do ENADE 2026 (GAB-26)

Pedido de Gabriel em 30/11/2026, dia seguinte à prova. Página pública `/gabarito-2026`, sem conta.

## Estado (commit `b9abb22`, branch `claude/elegant-einstein-u5hxy5`)

- **Fonte:** fotos do caderno 3103 (Ciência da Computação) no Drive de Gabriel, pasta "enade 2026". Enunciados transcritos para `apps/web/src/answer-key-2026.{general,specific,discursive}.ts`; os rabiscos a lápis não foram transcritos.
- **Figuras:** mapas das questões 10 e 11 recortados das fotos, com perspectiva corrigida e papel branqueado (`apps/web/public/enade-2026/*.webp`); árvore da questão 39 e grafo da discursiva redesenhados em SVG.
- **Respostas e comentários:** resolução nossa, escrita com IA, sem revisão de professor. Rotulados na tela. Quatro com ressalva (10, 14, 28 e 45).
- **Página:** aviso de extraoficial, grade das 45 respostas, contagem por área, cartão para conferir a própria prova (marcações só no `localStorage`), 45 folhas comentadas com busca e filtros, discursiva com roteiro por item, "Como fizemos". Chamada na página pública e no painel.

## Pendências

1. **Abas por caderno:** 3103 (pronto), 3105 e um terceiro caderno, ainda sem fotos. As abas mostram "aguardando fotos" até chegarem; com as fotos, mapear a numeração de cada caderno para a do 3103.
2. Conferir a largura de 320/390 px (o ajuste de rolagem horizontal foi feito, falta a captura final), refinar o design e propor novas poses do Dudu em `docs/DUDU-REQUESTS.md`.
3. Novidade em `data/news/news.json` (exige o destino `gabarito` em `NEWS_DESTINATIONS` da API), E2E `tests/browser/answer-key.spec.ts`, entrada no diário do WORKBOARD.

## Ideia registrada: folha de gabarito no formato do Inep

Gabriel enviou, em 30/11, a imagem do *Gabarito definitivo* de 2021 publicado pelo Inep: uma tabela de duas colunas, **Item | Gabarito**, na ordem do caderno, com as discursivas intercaladas (gabarito `***`) e questões **ANULADAS** escritas por extenso. Pediu para lembrar dessa ideia.

Aproveitamento proposto, sem copiar logotipos nem a identidade visual do Inep:

- Uma vista **"folha de gabarito"** por caderno, no mesmo formato de tabela Item | Gabarito, fácil de ler, imprimir e compartilhar como imagem ou PDF.
- O tipo de resposta passa a aceitar os estados do Inep: letra, **anulada** e discursiva (`***`), além de **preliminar** e **definitivo**.
- Quando o Inep publicar o gabarito preliminar e depois o definitivo, a página mostra lado a lado o nosso e o oficial, marca as divergências e as anuladas. Questão anulada conta como acerto para todos na conferência, como na correção oficial.
- O mesmo formato serve para as edições anteriores já no banco (`data/answer-key-finality.json`).
