# Correção da questão 17 · ENADE Computação 2021

[Celular · 390 × 844](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/0dda92135ae9fcc2729d25c8d6481dfed101fef4/docs/reviews/correcao/app-390.mp4) · [Computador · 1440 × 960](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/0dda92135ae9fcc2729d25c8d6481dfed101fef4/docs/reviews/correcao/app-1440.mp4) · [Antes e depois](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/0dda92135ae9fcc2729d25c8d6481dfed101fef4/docs/reviews/correcao/antes-depois.webp)

![Primeira tentativa, com a main à esquerda e a revisão à direita](antes-depois.webp)

## Um resultado, uma indicação

A primeira versão desta rodada repetiu “Você marcou B. Gabarito C.” acima das letras. Gabriel identificou a redundância. Agora a pessoa vê “Marquei” sob B e “Gabarito” sob C. O título acessível reúne as duas informações e recebe o foco. Se faltam textos das opções, só a frase aparece. Assim, nenhuma letra parece um controle sem ação.

- “Por quê?” leva ao comentário publicado. “Voltar” recupera o resultado. Na Q17, em 390 × 844, o título do comentário estava a 1.168 px do topo na main. A ação agora começa em 123 px. Após um toque, o título fica em 81 px. Medição de posição no Chromium, sem inferir tempo de compreensão.
- Os textos de B e C aparecem juntos e na mesma cor de leitura. Inspecionar A muda a comparação, preserva a resposta B e mantém o original aberto. A tabela da Q34 continua condicionada aos dados.
- “Antes” só aparece se a letra mudou e a resposta anterior corresponde à versão e à revisão imediatamente precedentes. A comparação é local à nova tentativa. Não reconstrói histórico ao recarregar.
- A falta de comentário preserva a fonte e dispensa o atalho. Os 589 itens da API local tinham resolução. A cobertura do caso sem comentário vem do teste sintético em `image-question.spec.ts`. Nenhum texto de prova foi alterado.

## Capturas

| Janela | Seleção | Correção | Explicação | Comparar A | Refazer |
|---|---|---|---|---|---|
| 320 × 568 | [Ver](320-escolha.webp) | [Ver](320-correcao.webp) | [Ver](320-explicacao.webp) | [Ver](320-comparar.webp) | [Ver](320-refazer.webp) |
| 390 × 844 | [Ver](390-escolha.webp) | [Ver](390-correcao.webp) | [Ver](390-explicacao.webp) | [Ver](390-comparar.webp) | [Ver](390-refazer.webp) |
| 768 × 1024 | [Ver](768-escolha.webp) | [Ver](768-correcao.webp) | [Ver](768-explicacao.webp) | [Ver](768-comparar.webp) | [Ver](768-refazer.webp) |
| 1440 × 960 | [Ver](1440-escolha.webp) | [Ver](1440-correcao.webp) | [Ver](1440-explicacao.webp) | [Ver](1440-comparar.webp) | [Ver](1440-refazer.webp) |
| 844 × 390 | [Ver](844-escolha.webp) | [Ver](844-correcao.webp) | [Ver](844-explicacao.webp) | [Ver](844-comparar.webp) | [Ver](844-refazer.webp) |

## Reprodução

Na base `7aa013c`, compare com o Angular de `316eae3`. Use o HANDOFF com PostgreSQL descartável para as suítes e uma base separada com o acervo de `bootstrap:content` para as capturas. Sirva o build da API com `WEB_DIST` apontando para `dist/web/browser`. Abra `/enade/computacao/2021-bacharelado/q17` como visitante. Marque B, confirme, abra a explicação, volte e compare A. Retorne a B. Refaça sem seleção e confirme C.

O Chromium registrou as cinco etapas em cinco janelas. A folha rola dentro do leitor. A altura do documento permaneceu igual à da janela, sem transbordamento horizontal nem interseção entre a área de rolagem e a barra de ações. Antes da correção, o navegador chegou a deslocar a página em 372 px no tablet. O posicionamento dos textos acessíveis agora se limita à folha.

O pacote inicial ficou em 447,74 kB. Com movimento reduzido, 100 idas e voltas conservaram foco, posição e cabeçalho. Conferimos a árvore acessível, [texto a 200%](320-200.webp) e axe-core em 320 e 1440 px, sem violações detectadas nas regras executadas. Os testes de teclado e de produção estão em `study.spec.ts` e `public-pages.spec.ts`. Confira o resultado da CI no PR.

Próxima revisão para uma questão de alternativas longas. Conferir se o contraste entre os textos compensa o espaço que eles ocupam antes da figura no celular. Validar com leitor de tela real e em aparelho físico.
