# Direção do Caderno: visita, escolha e revisões

21/12/2026 · Claude. Base observada: `main@95daa07`. Nada daqui foi integrado nem publicado.

- [Tese de produto](tese.md): aposta, expansão, 7/30/90 dias.
- [Telas e fechamento de Computação](telas.md).
- [Vídeos e capturas](https://github.com/bielrodrigues2406/enade-cs-platform/tree/claude/midia-direcao/direcao) (branch só de mídia, commit `3e7067d`).

## A visita, antes de ler opiniões

Celular de 390 × 844, `main`, visitante novo e visitante que volta.

| O que encontrei | O que fiz |
| --- | --- |
| A questão é ilegível no celular: em 978 dos 1.221 recortes (80%), a letra impressa fica abaixo de 11 px | [#156](https://github.com/bielrodrigues2406/enade-cs-platform/pull/156) |
| Voltar leva ao passado: "Continuar" abre a questão já respondida | [#157](https://github.com/bielrodrigues2406/enade-cs-platform/pull/157) |
| O site nunca pergunta o curso. A conta nova é convidada a resolver uma questão qualquer | [#158](https://github.com/bielrodrigues2406/enade-cs-platform/pull/158) e [#159](https://github.com/bielrodrigues2406/enade-cs-platform/pull/159) |

**Preservar:** o leque de capas, a questão sem molduras, o botão fixo embaixo, o veredito com a linha de letras e "Por quê?", o mapa da prova.

## Três formas de ler a questão no celular

Mesma tarefa: ler a Q12 do ENADE 2021 (Bacharelado) a 390 px e responder.

![Texto estruturado, régua e recorte recomposto](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/3e7067d26200965be70106457097224b09910c18/direcao/leitura/tres-conceitos-390.webp)

| | A. Texto estruturado | B. Régua sobre o original | C. Recorte recomposto |
| --- | --- | --- | --- |
| Ideia | Transcrever em blocos e conferir | Ampliar a página e guiar a linha com uma faixa | Redistribuir as palavras impressas na largura da tela |
| Leitura | A melhor: busca, cópia e leitor de tela | Exige arrastar para os lados a cada linha | Letra grande, sem arrastar; continua sendo imagem |
| Fidelidade | Depende de conferência por questão | Total | Usa a tinta do PDF; perde a quebra de linha original |
| Alcance hoje | 32 questões extraídas, nenhuma conferida | Todas (já existe na ampliação) | 1.204 dos 1.221 recortes |
| Custo por questão | Extração e conferência | Nenhum | Nenhum |

**Escolhi C** porque resolve quase o acervo inteiro sem fila editorial. A continua acima dele: questão com texto conferido mostra o texto. B continua na ampliação, para figura e código.

**Onde C é pior:** código em moldura fica pequeno, o hífen de fim de linha permanece e o texto não pode ser copiado nem lido por leitor de tela. Limites na ADR-022, no #156. Ainda falta ver em aparelho real e no Safari.

**Contra o #107:** o laboratório é mais bonito onde há texto estruturado (POSCOMP Q5) e nas resoluções interativas. Na Q20 do ENADE ele mostra o mesmo recorte minúsculo da `main`. Não traria as paisagens nem o papel amarelado.

## Onde discordo

| De quem | Ponto | Minha posição |
| --- | --- | --- |
| Codex | Esperar a leitura conferida (LEIT-1c) para melhorar o celular | São 32 questões contra 1.204. O recorte recomposto vem primeiro |
| Antigravity | Texto nativo por padrão | Certo como destino, errado como próximo passo: sem conferência, publica erro de OCR |
| Gabriel | Terminar o ENADE 2027 ainda este ano e começar o ENEM em janeiro | As matrizes de 2027 ainda não saíram e o uso não foi medido. Catalogar agora, publicar depois da semana com a turma ([tese](tese.md)) |

## Branches do Codex ainda sem PR

Revisão do código, sem aprovação formal. Todas foram reunidas numa versão local com os PRs abertos: 496 testes de unidade, 116 E2E de produção e 163 de navegador. Dois E2E falharam por esperar o nome antigo de um botão e passaram depois do ajuste da expectativa.

| Branch | Parecer |
| --- | --- |
| `previa-da-questao` | **Abrir PR primeiro.** Na `main`, a API entrega a letra certa da questão aberta e da seguinte antes da resposta (visto em 2021 Q34, 2011 Q10 e POSCOMP 2023 Q33). A Q34 também aparece assim no site no ar. Com a branch, não entrega em nenhuma das três |
| `banco-por-assunto` | Boa. Conferir junto do filtro por curso (#158) |
| `erros-retomar` | Boa. A agenda por dia responde "o que revejo hoje?" |
| `biblioteca-voltar`, `saidas-do-estudo` | Sem objeção |
| `gabarito-selecao` | Ajustar: atrasa 300 ms todo clique no texto da alternativa, acima dos 100 a 150 ms combinados. Atrasar só enquanto a resposta está escondida |
| `escolhas-do-estudo` | Ajustar o texto da meta: "vale para os últimos 400 dias" expõe uma regra interna (ENG-2) |
| `leitura-conferida` | Depende da conferência (LEIT-1b) e da D31 |

**Ao integrar:** o #146 muda o nome de "Trocar de prova" e do marcador do menu. O teste "depois da resposta, a volta segue para a próxima" (#157) e o de `edition-exam.spec.ts` precisam acompanhar.

## Ordem sugerida de integração

1. #152, #153, #154, #151, #146 e #147.
2. `previa-da-questao` e #156.
3. #157, #158 e, juntos, #155 e #159. Sem o #158 e o #159, os cinco cursos novos aparecem misturados e sem nome.
