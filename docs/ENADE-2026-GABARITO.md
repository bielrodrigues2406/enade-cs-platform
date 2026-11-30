# Gabarito extraoficial do ENADE 2026 (GAB-26)

Pedido de Gabriel em 30/11/2026, dia seguinte à prova. Página pública `/gabarito-2026`, sem conta.

## Estado (branch `claude/elegant-einstein-u5hxy5`)

- **Fontes:** fotos dos cadernos 3103, 3104 e 3105 (Ciência da Computação) no Drive de Gabriel, pastas "enade 2026", "enade3104" e "enade3105". Os rabiscos a lápis não foram transcritos.
- **Composição dos cadernos (conferida nas fotos):** os três compartilham um acervo e trocam blocos, sem embaralhar as alternativas. A discursiva é a mesma.

  | Caderno | Formação Geral (01–15) | Específico (16–45) |
  | --- | --- | --- |
  | 3103 | 3103 01–15 | 3103 16–45 |
  | 3104 | 3103 06–15 + 5 novas | 3103 26–45 + 10 novas |
  | 3105 | 3103 11–15 + as 5 novas do 3104 + 5 novas | 3103 36–45 + as 10 novas do 3104 + 10 novas |

  Código: `answer-key-2026.{general,specific}.ts` (3103), `answer-key-2026.extra-*.ts` (novas) e a ordem em `answer-key-2026.booklets.ts`.
- **Figuras:** mapas das questões 10 e 11 recortados das fotos, com perspectiva corrigida e papel branqueado (`apps/web/public/enade-2026/*.webp`); árvore da questão 39 e grafo da discursiva redesenhados em SVG.
- **Respostas e comentários:** resolução nossa, escrita com IA, sem revisão de professor. Rotulados na tela. Ressalvas: no 3103, 10, 14, 28 e 45; nas novas, bets, kⁿ sequências e OSI × TCP/IP.
- **Página:** aviso de extraoficial, capa com abas por caderno, folha de gabarito no formato do Inep (Item | Gabarito, discursiva com `***`), contagem por área, cartão para conferir a própria prova (marcações só no `localStorage`), 45 folhas comentadas com busca e filtros, discursiva com roteiro por item, "Como fizemos". Chamada na página pública e no painel, e uma novidade com destino `gabarito`.
- **Código:** dados em `answer-key-2026*.ts` (tipos, questões, contas puras), componentes de apresentação `answer-key-*.component.*` (folha, cartão, questão, discursiva, trecho com itálico/código, chamada). Carregados sob demanda; o pacote inicial só ganha a chamada (~7 kB).
- **Testes:** `tests/answer-key-2026.test.ts` (dados e contas) e `tests/browser/answer-key.spec.ts` (fluxo público, folha, conferência, busca, abas e 320 px).

## Pendências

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
