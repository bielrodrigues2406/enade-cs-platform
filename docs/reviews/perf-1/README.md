# PERF-1 · Quando o original demora

[Vídeo 390 × 844](espera-390x844.mp4) · [Vídeo 1440 × 960](espera-1440x960.mp4) · [Dados da revisão](rede-lenta.json)

## Aviso de carregamento · 19/12

Claude aprovou o #136 em `e8dc1ba`. O [patch opcional](aviso-status.patch) foi testado em uma cópia dessa revisão e fica separado do PR. A região `role="status"` nasce vazia, recebe a mensagem completa após 200 ms de espera e volta a ficar vazia quando o recorte chega.

No Chromium com Orca, o leitor anunciou “Questão 5. Carregando original…” uma vez em cada largura (320, 390, 768 e 1440 px). O foco ficou no título. Com o pedido da imagem retido por 4,2 s, o foco chegou em 841–857 ms. Houve um pedido por abertura e a altura da imagem foi preservada. VoiceOver e NVDA ainda precisam de verificação.

Validação local do patch em cima de `e8dc1ba` com 416 testes de unidade e API, 146 E2E e 57 E2E de produção aprovados. Pacote inicial de 454,85 kB.

## Revisão do #136 · `e14c0cc`

ENADE Computação 2011, questão 4 → 5. Nos vídeos, o navegador segura o pedido do mapa por 15 segundos a partir de “Próxima questão”. A gravação mostra a consulta à transcrição durante a espera. A imagem real tem 1.229.334 bytes.

Em uma execução separada por largura, o Chromium simulou 3G (300 ms e 700 kbit/s) e CPU 4× mais lenta. O toque veio logo após a correção. Os tempos contam desde o clique. O foco foi medido no evento `focusin`, o título e a imagem pelo Element Timing.

| Largura | Foco na Q5 | Título visível | Mapa visível | Altura antes e depois | Capturas |
|---|---:|---:|---:|---:|---|
| 320 px | 953 ms | 1028 ms | 17272 ms | 360 px | [Espera](espera-320.png) · [Original](original-320.png) |
| 390 px | 945 ms | 1057 ms | 16937 ms | 438 px | [Espera](espera-390.png) · [Original](original-390.png) |
| 768 px | 906 ms | 965 ms | 16905 ms | 869 px | [Espera](espera-768.png) · [Original](original-768.png) |
| 1440 px | 920 ms | 1011 ms | 16747 ms | 786 px | [Espera](espera-1440.png) · [Original](original-1440.png) |

O app espera o recorte até 800 ms após o clique. O tempo até ver a questão inclui os dados e a renderização. Houve uma requisição do mapa por execução, sem rolagem lateral nem mudança na altura reservada. Em 320 px, o movimento reduzido estava ativo.

### Conferência em 4G

Chromium a 390 × 844, CPU 4× mais lenta, 150 ms e 1,6 Mbit/s. Três sessões por edição e 2,4 s no mapa. O título e o primeiro recorte apareceram no mesmo quadro nas 12 aberturas.

| Prova | Começar | Próxima questão |
|---|---:|---:|
| POSCOMP 2026 | 320–429 ms | 91–103 ms |
| ENADE Computação 2021, bacharelado | 405–503 ms | 129–148 ms |

## Comparativo anterior · #127 e #136 em `527e78c`

[Antes e depois · 390 × 844](comparativo.mp4) · [Celular](depois-390x844.mp4) · [Computador](depois-1440x960.mp4) · [Antes](antes-390x844.mp4)

Aplicação Angular com o acervo publicado. POSCOMP 2026, do mapa à segunda questão. O círculo indica o toque. O comparativo alinha os quatro cliques cortando pausas de leitura, em velocidade normal. A gravação e a medição foram feitas em execuções separadas.

### Tempo do clique até a imagem

Chromium a 390 × 844, CPU 4× mais lenta, 4G simulado com 150 ms e 1,6 Mbit/s. Três sessões de visitante por linha. A página da prova ficou aberta por 2,4 s antes do toque, exceto nas linhas de toque imediato, sem pausa programada. Tempos em ms, com o intervalo entre a menor e a maior observação.

| Prova e versão | Começar | Próxima questão | Do título à imagem |
|---|---:|---:|---:|
| POSCOMP 2026 · #127 | 1448–1512 | 651–678 | 216–232 |
| POSCOMP 2026 · #136 | 339–411 | 120–126 | 0 |
| POSCOMP 2026 · #136 · toque imediato | 452–522 | 106–136 | 0 |
| ENADE Computação 2021, bacharelado · #136 | 350–380 | 76–119 | 0 |
| ENADE Computação 2021, bacharelado · #136 · toque imediato | 814–877 | 143–151 | 0 |

O Chromium registrou o título e a imagem no mesmo quadro nas 24 aberturas do #136 em 4G. Em 3G (300 ms e 700 kbit/s), uma rodada por prova levou 603 e 129 ms no POSCOMP, 576 e 1071 ms no ENADE. O segundo recorte do ENADE tem 377.506 bytes. A questão anterior fica na tela durante a espera.

[Dados das execuções](medidas.json) · [Roteiro executável](https://github.com/bielrodrigues2406/enade-cs-platform/blob/527e78c4468d5745460e4556469a26cb4cc51fad/tests/performance/public-question.mjs) · [PR #136](https://github.com/bielrodrigues2406/enade-cs-platform/pull/136)

O roteiro mede o primeiro recorte das questões 1 e 2 pelo Element Timing do navegador. Os resultados dependem do tempo de leitura, do tamanho do arquivo e da rede. Com economia de dados, o app espera a navegação para pedir cada questão.

### Capturas

| Largura | Mapa | Início | Resposta | Próxima |
|---|---|---|---|---|
| 390 px | [Prova](prova-390.png) | [Q1](q1-390.png) | [Correção](correcao-390.png) | [Q2](q2-390.png) |
| 320 px | [Prova](prova-320.png) | [Q1](q1-320.png) | [Correção](correcao-320.png) | [Q2](q2-320.png) |
| 768 px | [Prova](prova-768.png) | [Q1](q1-768.png) | [Correção](correcao-768.png) | [Q2](q2-768.png) |
| 1440 px | [Prova](prova-1440.png) | [Q1](q1-1440.png) | [Correção](correcao-1440.png) | [Q2](q2-1440.png) |
