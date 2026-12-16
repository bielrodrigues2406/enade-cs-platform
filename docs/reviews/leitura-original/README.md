# Resolver sem perder a figura

[Celular · 390 × 844 · 22 s](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/e5a78b784f26d74a9633e8e9a597885c9d25297f/docs/reviews/leitura-original/390.mp4) · [Computador · 1440 × 900 · 20 s](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/e5a78b784f26d74a9633e8e9a597885c9d25297f/docs/reviews/leitura-original/1440.mp4) · [Antes e depois](antes-depois.webp) · [PDF com 11 pranchas](Leitura.pdf) · [Pedido de revisão visual](GEMINI.md)

![ENADE 2021, questão 34. O aluno abre o grafo, marca B, confere C e volta ao grafo com a comparação aberta.](figura.webp)

## O que observar no filme

- **0–5 s** · Tocar o grafo amplia o ponto escolhido. Texto traz a transcrição de apoio, com aviso de revisão. A imagem continua visível. No computador as opções já aparecem ao lado do original, mesmo antes de ampliar.
- **5–13 s** · O aluno seleciona B, fecha e reabre. Nada é enviado até a confirmação. O visor e a página usam a mesma seleção. Fechar devolve o foco ao elemento que abriu o visor. Um novo acesso à ampliação começa só com a imagem.
- **13–20 s** · A correção identifica B e C uma vez. No visor, Resposta traz a comparação junto ao grafo. E e G são diferenças entre os valores impressos. O sistema desconhece o raciocínio que levou à escolha.

[Comparação de 1440 × 900](antes-depois.webp) com a [versão do PR 122](../fechamento/telas/questao-1440.webp). O segundo quadro coloca os cinco controles de resposta acima da dobra. A prova ocupa uma coluna um pouco mais estreita. É uma troca que precisa ser avaliada também em enunciados longos.

## A exceção que engana em vídeo

Só uma das 589 questões objetivas oficiais da base local admite a tabela de valores do filme. A experiência cotidiana depende sobretudo de ler e comparar texto. Nas quatro questões com opções gráficas, a comparação se limita às letras e ao original.

| Família no ambiente local | Valores em tabela | Diferença literal possível | Leitura direta | Só letras | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| ENADE de Computação | 1 | 149 | 92 | 4 | 246 |
| POSCOMP | 0 | 157 | 186 | 0 | 343 |
| Total | 1 | 306 | 278 | 4 | 589 |

Contagem de 16/12/2026 no PostgreSQL local. Somente versões atuais publicadas de origem oficial nessas duas famílias. Para reproduzir, use a ordem de `question_option.position` e as [funções da aplicação](../../../apps/web/src/question-options.ts). Se `hasOptionText` falhar, conte em “Só letras”. Compare cada alternativa diferente do gabarito com a correta. Se qualquer par aceitar `compareValues`, conte em “Valores”. Caso contrário, se algum aceitar `compareWording`, conte em “Diferença literal”. As restantes entram em “Leitura direta”. O destaque depende do par escolhido. Esses números não medem qualidade da explicação, disponibilidade em produção ou acertos de alunos. Todas as 589 versões usam imagem e têm revisão assistida. Dez incluem mais de um recorte. Em 127 a transcrição ultrapassa mil caracteres.

![Diagrama com cinco árvores, questão em duas partes, prosa longa e sistema de equações](variantes.webp)

| Outra situação testada a 390 px | Marcação | Correção ampliada |
| --- | --- | --- |
| ENADE 2017, bacharelado Q9 · alternativas desenhadas | [Árvores](telas/letras-marked.webp) | [Letras](telas/letras-compare.webp) |
| ENADE 2021, bacharelado Q17 · segundo recorte | [Diagrama](telas/duas-marked.webp) | [Duas asserções](telas/duas-compare.webp) |
| ENADE 2021, bacharelado Q1 · parágrafos extensos | [Leitura](telas/texto-marked.webp) | [Dois textos](telas/texto-compare.webp) |
| POSCOMP 2024 Q1 · sistema de equações | [Fórmulas](telas/formula-marked.webp) | [Pares numéricos](telas/formula-compare.webp) |
| POSCOMP 2024 Q19 · base comum com a Q20 | [Dados](telas/partes-marked.webp) | [Porcentagens](telas/partes-compare.webp) |

## Leituras para revisão

| Janela | Prova | Transcrição | Marcação | Correção | Original com resposta |
| --- | --- | --- | --- | --- | --- |
| 320 × 568 | [Questão](telas/questao-320.webp) | [Texto](telas/texto-320.webp) | [Opções](telas/alternativas-320.webp) | [B e C](telas/correcao-320.webp) | [Grafo](telas/resposta-320.webp) |
| 390 × 844 | [Questão](telas/questao-390.webp) | [Texto](telas/texto-390.webp) | [Opções](telas/alternativas-390.webp) | [B e C](telas/correcao-390.webp) | [Grafo](telas/resposta-390.webp) |
| 768 × 1024 | [Questão](telas/questao-768.webp) | [Texto](telas/texto-768.webp) | [Opções](telas/alternativas-768.webp) | [B e C](telas/correcao-768.webp) | [Grafo](telas/resposta-768.webp) |
| 844 × 390 | [Questão](telas/questao-844.webp) | [Texto](telas/texto-844.webp) | [Opções](telas/alternativas-844.webp) | [B e C](telas/correcao-844.webp) | [Grafo](telas/resposta-844.webp) |
| 1440 × 900 | [Questão](telas/questao-1440.webp) | [Texto](telas/texto-1440.webp) | [Opções](telas/alternativas-1440.webp) | [B e C](telas/correcao-1440.webp) | [Grafo](telas/resposta-1440.webp) |

[320 com texto a 200%](telas/letra-maior-320.webp) · [844 na horizontal a 200%](telas/letra-maior-844.webp) · [WebKit móvel emulado](telas/webkit-390.webp)

## Verificações e limites

Build de 454,43 kB iniciais. Passaram localmente 412 testes de unidade e integração, os 146 do Playwright em desenvolvimento e 43 no build de produção. A primeira execução parcial encontrou um deslocamento de 6 px na abertura do painel em 320 px. A transição agora altera a opacidade e mantém a geometria fixa. A suíte completa passou depois da correção.

Gravações do Angular otimizado em Chromium com a API real e banco local. As respostas são tentativas de teste de visitante. O vídeo é H.264 sem áudio, com corte apenas da espera inicial. Nenhum documento oficial foi redesenhado. O aviso sobre a transcrição permanece necessário. Na Q34, por exemplo, o texto automático mistura os vértices do desenho com os valores das arestas.

O [teste de integração no navegador](../../../tests/browser/image-question.spec.ts) verifica a seleção, o foco, o envio único, a ausência de resposta prévia no refazer e a rolagem independente dos painéis. O zoom de 150% parte do toque em telas estreitas. O botão Ampliar original começa a 200% no topo nessas telas. Tocar o percentual ajusta à largura. Uma figura larga pode exigir deslocamento lateral dentro do visor. A página permanece na mesma largura.

Em WebKit 27.2 com emulação móvel a 390 px, cem trocas de painel em cada configuração de movimento conservaram B e a posição horizontal de 97 px. A verificação sem captura não registrou violações de CSP. Ao capturar telas pelo Playwright houve avisos de estilo bloqueado no WebKit. A política foi preservada. No Chromium, axe-core não apontou violações nas regras WCAG A e AA automatizáveis avaliadas em oito estados de cada uma das larguras 390 e 1440. Isso não certifica acessibilidade.

**Próximo teste com alunos.** Pedir que consultem uma árvore, voltem à mesma linha do texto e confiram o gabarito sem soltar a questão. Medir tempo e retornos ao original. A mudança pode aumentar o esforço em prosa longa, sobretudo com o teclado e com fontes ampliadas. Verificar pinça em aparelhos físicos e navegação com VoiceOver e TalkBack. Até haver texto conferido e recortes de figura com origem e revisão, a transcrição continuará opcional. A montagem da prova em simulado não oferece correção nesse painel.

[Inventário das 42 telas](../primeiro-acesso/MATRIZ.md) · [Escala e identidade das provas](../essencial/ESCALA.md)
