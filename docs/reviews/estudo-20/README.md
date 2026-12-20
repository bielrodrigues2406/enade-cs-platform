# Caderno · 20 de dezembro

| Percurso no app | Celular · 390 × 844 | Computador · 1440 × 960 |
| --- | --- | --- |
| Continuar, buscar entre provas, conferir uma ressalva, entrar | [34 s](caderno-390.mp4) | [31 s](caderno-1440.mp4) |
| Abrir a ficha de Grafos e voltar ao índice | [9 s](biblioteca-390.mp4) | [9 s](biblioteca-1440.mp4) |
| Consultar a correção antes do dia de refazer | [9 s](erros-390.mp4) | [9 s](erros-1440.mp4) |

Angular otimizado, Chromium e API local. O vídeo principal junta quatro percursos independentes. A primeira abertura simula 550 ms de espera pelo mapa. A sessão é de teste. O acervo local tinha 520 questões oficiais. A arte da capa de Entrar reutiliza os [desenhos do projeto e a licença existente](https://github.com/bielrodrigues2406/enade-cs-platform/blob/d9ca228/design/capas/README.md). Não houve publicação.

## O que conferir

| Alteração | Evidência |
| --- | --- |
| [#147 · Entrada](https://github.com/bielrodrigues2406/enade-cs-platform/pull/147) | [Voltar à Q35](retomada-320.webp). A prévia permanece navegável até a troca. [CLS máximo de 0,023 em 24 retornos](medicoes.json). |
| [Banco](https://github.com/bielrodrigues2406/enade-cs-platform/tree/codex/banco-por-assunto) | [Algoritmos](banco-390.webp) encontrou 44 questões do POSCOMP e 32 do ENADE. O filtro não troca a prova em estudo. |
| [Gabarito](https://github.com/bielrodrigues2406/enade-cs-platform/tree/codex/gabarito-selecao) | [Q37 do 3103](gabarito-390.webp). A contagem segue o Inep e a marcação do estudante fica separada. |
| [Caderno de erros](https://github.com/bielrodrigues2406/enade-cs-platform/tree/codex/erros-retomar) | [Agenda da Q34](revisao-768.webp). A correção fica disponível enquanto o treino aguarda. |
| [Biblioteca](https://github.com/bielrodrigues2406/enade-cs-platform/tree/codex/biblioteca-voltar) | [Voltar à ficha lida](biblioteca-390.webp) mantém o foco na lista. |
| [Treino, meta e conta](https://github.com/bielrodrigues2406/enade-cs-platform/tree/codex/escolhas-do-estudo) | [Capa da família](capa-1440.webp) no computador. Em uma coluna, fica o formulário. |
| [Salvas e Discursivas](https://github.com/bielrodrigues2406/enade-cs-platform/tree/codex/saidas-do-estudo) | Sem itens, voltar à busca da tela atual ou à prova aberta. |
| [#146 · Acessibilidade](https://github.com/bielrodrigues2406/enade-cs-platform/pull/146) | [Flashcards e teclado](../lapidacao/README.md). O diálogo de leitura bloqueia as teclas de avaliação. |

## Limites

O vídeo principal usa a composição local de `d3f09e8`, `2b286b4`, `d66bce5`, `6486dd8`, `dec9979`, `922d320`, `bdef78b` e `95e4049`. Depois da gravação, `ae84343` ajustou o aviso falado, `59efdb2` retirou a contagem do treino em lote e `7f19ae2` alinhou os nomes dos controles e a folha compacta.

A composição atualizada ficou em 475,51 kB iniciais. A [varredura de 48 cenários](larguras.tsv) com axe 4.14.1 em movimento reduzido não encontrou transbordamento horizontal nem violações automáticas dos critérios A e AA avaliados. Orca e Chromium anunciaram uma vez cada busca consecutiva, primeiro 76 e depois 25 questões. Falta testar VoiceOver e TalkBack em aparelhos. A leitura estruturada no celular depende da revisão do [#145](https://github.com/bielrodrigues2406/enade-cs-platform/pull/145), da conferência do piloto e de D31.
