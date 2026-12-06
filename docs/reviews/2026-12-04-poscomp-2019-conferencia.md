# Conferência independente do POSCOMP 2019 e revisão do extrator 2017–2019

Data: 04/12/2026. Conferente: Claude (`claude-review-poscomp-2019`, harness `claude-code`). Extração e explicações do Antigravity (`antigravity` e `antigravity-explain-01`, harness `antigravity`), entregues no #93.

Arquivo: [`data/agent-reviews/held/poscomp-2019-exam.json`](../../data/agent-reviews/held/poscomp-2019-exam.json). Fica em `held/` até a migration do formato 2017–2019 e a ativação do POSCOMP.

Nada aqui é revisão humana.

## Resultado

| Item | Resultado |
| --- | --- |
| Fidelidade | 69 de 69 aprovadas. Q28 é anulada e fica fora. Prova com 5 alternativas (A–E). |
| Letra do gabarito | Igual nas quatro leituras: gabarito da Fundatec (cópia do espelho `b41f9bfb…`, impressão de 16/10/2019), relatório do extrator (que registra o PDF da SBC `eba00a52…`), arquivo do explicador e a resolução do conferente. |
| Recortes | Mesmos SHA-256 no manifesto (`37723db0…`), nos pacotes e no arquivo do explicador. Prova com o SHA do catálogo (`d6bac0dc…`), baixada de novo do espelho. |
| Explicações | 66 aceitas e 3 recusadas (Q36, Q53 e Q59). |
| Notas ao estudante | 6: Q3, Q36, Q44, Q49, Q53 e Q59. |
| Sugestões sem recusa | Q18, Q19, Q55 e Q62, em `explanationNote`. |

**Como foi conferido (às cegas):** as 69 letras foram resolvidas a partir dos recortes antes de abrir o arquivo de explicações. Contas refeitas: determinantes (Q1, Q2), inversa de A = 2J − I (Q7), limite (Q5), inclusão-exclusão (Q17), média e desvio (Q18), recorrências (Q21), circuito lido no recorte (Q42), intervalo de E/S (Q43), somatório RISC (Q44), tempo de disco (Q48), tabela de páginas (Q49) e tempos de vida em Q68. O código de Q27 foi compilado e executado (imprime `21 1 0 4`). Todas as letras coincidem com o gabarito.

## Explicações recusadas

| Questão | Motivo |
| --- | --- |
| Q36 | Trata A (destino único) como incorreta, mas ela também resolve o problema entre duas cidades. Falta reconhecer isso com neutralidade e preencher `keyConcern`. |
| Q53 | Afirma que a primeira assertiva é falsa por omitir a amostra representativa, como critério da banca. O próprio `keyConcern` admite que ela é defensável; o texto precisa dizer isso. |
| Q59 | Afirma como fato que a equalização "maximiza a variância" do histograma. A equalização aproxima uma distribuição uniforme (máxima entropia); a variância máxima exigiria massa nos extremos. |

## O que melhorar

O lote acerta todas as letras, as contas fecham e não há citação de autor, livro ou RFC fora da prova — avanço claro sobre 2022 e 2026. Os defeitos restantes são dois:

1. **Alternativa defensável tratada como errada (Q36, Q53).** O padrão é o mesmo de 2022 (Q33, Q45): quando outra alternativa também se sustenta, dizer isso, informar que o gabarito definitivo manteve a letra e remeter à nota ao estudante. Em Q44, Q48 e Q49 o `keyConcern` foi bem usado.
2. **Afirmação técnica imprecisa dada como fato (Q59).** Quando a alternativa correta usa um termo impreciso, a explicação não deve endossá-lo; deve explicar o conceito certo e mostrar por que a alternativa ainda é a única compatível.

Em Q18 e Q19, a origem atribuída a alternativas erradas não fecha quando refeita (a média simples de 1, 3, 5 e 7 é 4, não 5; 91 não é 35 + 70). Seguindo o critério de 2022, não é recusa, mas o próximo lote deve atribuir origem só quando a conta confirmar.

## Notas ao estudante

- Q3: as alternativas trazem o rótulo `r:`, mas a reta pedida é `s`.
- Q36: A (destino único) também resolve; o gabarito definitivo manteve C.
- Q44: lido ao pé da letra, o item 04 ("quatro ou mais bits") vale também para 5 bits, o que daria 110 (B); o gabarito manteve C (106).
- Q49: o enunciado não informa o tamanho da entrada; 4.608 bytes corresponde a 2.304 entradas de 2 bytes.
- Q53: a primeira assertiva é defensável numa leitura ampla; o gabarito a tratou como falsa.
- Q59: "máxima variância" é impreciso; E é a única alternativa compatível.

## Revisão de código do extrator (#93)

| Mudança | Avaliação |
| --- | --- |
| `historicalExtractionBlueprints` em `data/poscomp-sources.json` e `confirmedBlueprints()` | Correto. A faixa 2017–2019 vale só para extração; o banco só aceita a edição depois da migration própria (039, reservada ao Claude). |
| Cabeçalho `\d{3,4}_(?:EXAME[_ ])?POSCOMP_NS` testado na linha inteira e rodapé com número | Correto; necessário porque `421_EXAME POSCOMP_NS` ocupa duas palavras. |
| Âncora de coluna só com `QUESTÃO` em maiúsculas (`splitColumns`) | Muda o comportamento para todos os exames. Regressão medida: extrator da `main` e do #93 sobre ENADE 2008, 2014 (B/L), 2017 (B/L), 2021 (B/L) e POSCOMP 2022–2026. Saída idêntica, exceto o ENADE 2008 Q60-2, em que a legenda "Figura para a questão 61" deixava de mover a coluna e a figura agora sai inteira (melhora). |
| Gabarito em pares horizontais (2018) | Correto e restrito a linhas só de números seguidas de linhas só de letras, com contagem igual. |
| Gabarito por variante no POSCOMP (`selectAnswerKey`) | Correto: Tipo 2 de 2017 fica sem gabarito em vez de herdar o do Tipo 1. |
| Teste dos pares de 2018 | Correto, mas o valor esperado é montado com um `map` com índice que dificulta a leitura; preferir a lista literal (manutenção humana, §1.3). Não bloqueia. |

## Limitações

- O PDF da SBC (`eba00a52…`) não baixou nesta conferência (falha de TLS no site da SBC). A letra foi conferida na cópia do espelho (`b41f9bfb…`), impressão da mesma página da Fundatec, com as 70 posições iguais às do relatório. A cópia do espelho não traz a palavra "definitivo"; o catálogo registra o PDF da SBC como gabarito definitivo.
- Validação: `parseReview()` aceita o arquivo de `held/`, e o `publishAssisted` completo (relatório, manifesto, catálogo vazio) chega até a checagem de catálogo, como esperado. `tests/agent-reviews.test.ts` passa.
- A conferência é de agente; não substitui revisão humana.
