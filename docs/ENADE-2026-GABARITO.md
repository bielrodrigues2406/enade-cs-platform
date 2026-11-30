# Gabarito extraoficial do ENADE 2026 (GAB-26)

Pedido de Gabriel em 30/11/2026, dia seguinte à prova. Página pública `/gabarito-2026`, sem conta.

## Estado (branch `claude/elegant-einstein-u5hxy5`)

- **Fonte:** fotos do caderno 3103 (Ciência da Computação) no Drive de Gabriel, pasta "enade 2026". Enunciados transcritos para `apps/web/src/answer-key-2026.{general,specific,discursive}.ts`; os rabiscos a lápis não foram transcritos.
- **Figuras:** mapas das questões 10 e 11 recortados das fotos, com perspectiva corrigida e papel branqueado (`apps/web/public/enade-2026/*.webp`); árvore da questão 39 e grafo da discursiva redesenhados em SVG.
- **Respostas e comentários:** resolução nossa, escrita com IA, sem revisão de professor. Rotulados na tela. Quatro com ressalva (10, 14, 28 e 45).
- **Página:** aviso de extraoficial, capa com abas por caderno, folha de gabarito no formato do Inep (Item | Gabarito, discursiva com `***`), contagem por área, cartão para conferir a própria prova (marcações só no `localStorage`), 45 folhas comentadas com busca e filtros, discursiva com roteiro por item, "Como fizemos". Chamada na página pública e no painel, e uma novidade com destino `gabarito`.
- **Código:** dados em `answer-key-2026*.ts` (tipos, questões, contas puras), componentes de apresentação `answer-key-*.component.*` (folha, cartão, questão, discursiva, trecho com itálico/código, chamada). Carregados sob demanda; o pacote inicial só ganha a chamada (~7 kB).
- **Testes:** `tests/answer-key-2026.test.ts` (dados e contas) e `tests/browser/answer-key.spec.ts` (fluxo público, folha, conferência, busca, abas e 320 px).

## Pendências

1. **Outros cadernos:** as abas do 3105 e do terceiro caderno já existem (`BOOKLETS` em `answer-key-2026.ts`, `ready: false`). Com as fotos, transcrever ou mapear a numeração de cada caderno para a do 3103 e marcar `ready: true`.
2. **Poses do Dudu:** feitas (30/11). `gabarito` na capa, `cadernos` nas abas sem fotos, `grafico` nas áreas, `carimbo` na chamada e `prova-entregue` no painel até 14 dias depois da prova.
3. **Gabarito oficial:** quando o Inep publicar o preliminar e o definitivo, comparar, corrigir e mostrar as divergências (ideia abaixo).
4. **Revisão humana** das respostas e comentários por um professor.

## Ideia registrada: folha de gabarito no formato do Inep

Gabriel enviou, em 30/11, a imagem do *Gabarito definitivo* de 2021 publicado pelo Inep: uma tabela de duas colunas, **Item | Gabarito**, na ordem do caderno, com as discursivas intercaladas (gabarito `***`) e questões **ANULADAS** escritas por extenso. Pediu para lembrar dessa ideia.

Aproveitamento proposto, sem copiar logotipos nem a identidade visual do Inep:

- **Feito:** a vista "folha de gabarito" por caderno, no formato Item | Gabarito, com a discursiva em `***` depois da questão 15. **Falta:** imprimir e compartilhar como imagem ou PDF.
- O tipo de resposta passa a aceitar os estados do Inep: letra, **anulada** e discursiva (`***`), além de **preliminar** e **definitivo**.
- Quando o Inep publicar o gabarito preliminar e depois o definitivo, a página mostra lado a lado o nosso e o oficial, marca as divergências e as anuladas. Questão anulada conta como acerto para todos na conferência, como na correção oficial.
- O mesmo formato serve para as edições anteriores já no banco (`data/answer-key-finality.json`).
