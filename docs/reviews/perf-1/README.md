# PERF-1 · A imagem chega com o título

[Antes e depois · 390 × 844](comparativo.mp4) · [Celular](depois-390x844.mp4) · [Computador](depois-1440x960.mp4) · [Antes](antes-390x844.mp4)

Aplicação Angular com o acervo publicado. POSCOMP 2026, do mapa à segunda questão. O círculo indica o toque. O comparativo alinha os quatro cliques cortando pausas de leitura, em velocidade normal. A gravação e a medição foram feitas em execuções separadas.

## Tempo do clique até a imagem

Chromium a 390 × 844, CPU 4× mais lenta, 4G simulado com 150 ms e 1,6 Mbit/s. Três sessões de visitante por linha. A página da prova ficou aberta por 2,4 s antes do toque. Tempos em ms, com o intervalo entre a menor e a maior observação.

| Prova e versão | Começar | Próxima questão | Do título à imagem |
|---|---:|---:|---:|
| POSCOMP 2026 · #127 | 1448–1512 | 651–678 | 216–232 |
| POSCOMP 2026 · #136 | 392–502 | 93–148 | 0 |
| ENADE Computação 2021, bacharelado · #136 | 381–416 | 86–182 | 0 |

O Chromium registrou o título e a imagem no mesmo quadro nas 12 aberturas do #136 em 4G. Uma rodada adicional em 3G (300 ms e 700 kbit/s) levou 551 e 131 ms no POSCOMP, 793 e 928 ms no ENADE. O segundo recorte do ENADE tem 377.506 bytes. A questão anterior fica na tela durante a espera.

[Dados das execuções](medidas.json) · [Roteiro executável](https://github.com/bielrodrigues2406/enade-cs-platform/blob/10898e6ddd29b126027590240179ce531a25310c/tests/performance/public-question.mjs) · [PR #136](https://github.com/bielrodrigues2406/enade-cs-platform/pull/136)

O roteiro mede o primeiro recorte das questões 1 e 2 pelo Element Timing do navegador. Os resultados dependem do tempo de leitura, do tamanho do arquivo e da rede. Com economia de dados, o app espera a navegação para pedir cada questão.

## Capturas

| Largura | Mapa | Início | Resposta | Próxima |
|---|---|---|---|---|
| 390 px | [Prova](prova-390.png) | [Q1](q1-390.png) | [Correção](correcao-390.png) | [Q2](q2-390.png) |
| 320 px | [Prova](prova-320.png) | [Q1](q1-320.png) | [Correção](correcao-320.png) | [Q2](q2-320.png) |
| 768 px | [Prova](prova-768.png) | [Q1](q1-768.png) | [Correção](correcao-768.png) | [Q2](q2-768.png) |
| 1440 px | [Prova](prova-1440.png) | [Q1](q1-1440.png) | [Correção](correcao-1440.png) | [Q2](q2-1440.png) |
