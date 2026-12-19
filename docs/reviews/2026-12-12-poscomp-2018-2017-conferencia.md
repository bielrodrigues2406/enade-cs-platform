# Conferência independente do POSCOMP 2018 e 2017 Tipo 1 e reconferência do 2019

Data: 12/12/2026. Conferente: Claude (`claude-review-poscomp-2018` e `claude-review-poscomp-2017`, harness `claude-code`). Extração e explicações do Antigravity (`antigravity` e `antigravity-poscomp-2026-12-04`, harness `antigravity`), entregues em `feat/poscomp-2018-and-2017-batches`.

Arquivos:

- [`data/agent-reviews/held/poscomp-2018-exam.json`](../../data/agent-reviews/held/poscomp-2018-exam.json)
- [`data/agent-reviews/held/poscomp-2017-tipo1-exam.json`](../../data/agent-reviews/held/poscomp-2017-tipo1-exam.json)
- [`data/agent-reviews/held/poscomp-2019-exam.json`](../../data/agent-reviews/held/poscomp-2019-exam.json) (reconferência)

Os três ficam em `held/` até a migration do formato 2017–2019 (039) e a ativação dessas edições. Nada foi publicado.

Nada aqui é revisão humana.

## Resultado

| Item | 2018 | 2017 Tipo 1 |
| --- | --- | --- |
| Fidelidade | 69 de 69 aprovadas; Q63 anulada fica fora. | 64 de 64 aprovadas; Q5, Q16, Q21, Q22, Q24 e Q45 anuladas ficam fora. |
| Letra do gabarito | Resolução às cegas = gabarito = pacote nas 69. | Resolução às cegas = gabarito em 63; Q68 diverge (ver notas). A letra publicada é a do gabarito. |
| Recortes | Completos e legíveis; SHA-256 iguais no manifesto (`9dafc09e…`), no pacote e nas explicações. | Completos e legíveis; manifesto `67232c62…` igual no pacote e nas explicações. |
| Explicações | 68 aceitas, 1 recusada (Q2). | 60 aceitas, 4 recusadas (Q1, Q2, Q4, Q9). |
| Notas ao estudante | 5: Q26, Q37, Q48, Q49, Q61. | 2: Q4, Q68. |
| Sugestões sem recusa | Q8, Q15, Q46, Q49, Q50, Q57, Q67, em `explanationNote`. | Q6, Q18, Q49, Q68, em `explanationNote`. |

**Como foi conferido (às cegas):** cada letra foi resolvida pelos recortes antes de abrir o arquivo de explicações; depois cada frase das explicações foi conferida, inclusive o que dizem das alternativas erradas. Contas refeitas, entre outras: autovalores e inversa (2018 Q1, Q7), síndrome de Hamming (2018 Q14), circuito CMOS e máquina de Mealy lidos nos recortes (2018 Q43, Q47), conflitos LR(0)/SLR(1)/LR(1) (2018 Q68), projeção ortogonal, determinante 5×5 e jacobiana implícita (2017 Q1, Q2, Q10), rastreamento do laço em C com `−9/2 = −4` (2017 Q27), lógica de três valores em SQL (2017 Q55).

**Reconferência do 2019:** as cinco explicações refeitas no #103 (Q18, Q19, Q36, Q53, Q59) foram aceitas. As contas de Q18 e Q19 fecham; Q36, Q53 e Q59 agora tratam com neutralidade a alternativa defensável e o termo impreciso. As 69 ficam com explicação aceita.

## Explicações recusadas

| Questão | Motivo |
| --- | --- |
| 2018 Q2 | Conta errada sobre D: com η = 1, μ = 2, λ = 1, a combinação vale t², não t² + 2t − 1. |
| 2017 Q1 | Diz que A viola a ortogonalidade com (1, 1, −1), mas (1, 2, 3)·(1, 1, −1) = 0. A está em F⊥; só não é a projeção pedida. |
| 2017 Q2 | Abre dizendo que a 5ª coluna é nula (a₁₅ = 5) e se corrige no meio do texto ("espere:"). A conclusão por dependência das linhas está certa. O assunto também foi corrigido. |
| 2017 Q4 | O parêntese sobre C cita a alternativa como 0 < e < 1 e se corrige no meio da frase. A ressalva sobre C foi para a nota ao estudante. |
| 2017 Q9 | Diz que E vale 1 em (1, 1, 1); E = x̄ȳ + ȳz vale 0 ali. C, que vale 1, não é citada. |

O critério é o da conferência de 2026 (Q11): frase sobre alternativa errada que o estudante refaz e não confirma é recusa. Origem vaga ou que não fecha, sem afirmação falsa verificável, fica como sugestão.

## O que melhorar

As letras estão todas certas e nenhuma explicação cita autor ou obra fora da prova. Os defeitos são de revisão do próprio texto:

1. **Conferir o que se diz das erradas.** Q2 de 2018 e Q1 e Q9 de 2017 erram justamente a frase sobre os distratores. Cada afirmação sobre uma alternativa errada precisa ser refeita antes de entregar.
2. **Texto final, sem rascunho.** Q2 e Q4 de 2017 mostram o raciocínio se corrigindo ("espere:", parêntese que desdiz a alternativa). A explicação entregue precisa ser a versão limpa.
3. **Ressalva vai em `keyConcern`.** 2018 Q46, Q50 e Q67 e 2017 Q49 trazem "Nota ao estudante" ou "Nota editorial" no corpo da explicação. O conteúdo está certo e foi aceito, mas a nota é papel do conferente; no corpo, ela duplica a nota da conferência que a interface mostra.
4. **Origem só quando fechar.** 2017 Q6 (E = 1/2) e Q18 (probabilidade complementar, k esquecido) atribuem origens que nenhuma conta confirma. Vale a instrução da conferência de 2019.

## Notas ao estudante

- 2018 Q26: a afirmação I só vale para uma função já sem colisões; N = M, sozinho, não torna a função perfeita.
- 2018 Q37: o algoritmo de Kahn, com fila, é às vezes descrito como ordenação por busca em largura; o gabarito manteve só C.
- 2018 Q48: o gabarito supõe acesso em sequência (11 ns); somando só o nível que atende, dá 9,25 ns, perto de A.
- 2018 Q49: nenhuma conta com os dados chega a 0,0885 s (0,0875 s ou cerca de 0,0881 s); C é a mais próxima.
- 2018 Q61: D (discretização dos valores de brilho) também descreve a quantização em tons de cinza; o gabarito manteve A.
- 2017 Q4: C (e < 1) também é verdadeira para a circunferência; o gabarito pede o valor exato.
- 2017 Q68: II coincide com uma definição usual de token (classe, valor e posição), o que torna D defensável; o gabarito definitivo manteve A.

## Limitações

- O site da SBC fechou a conexão TLS em todas as tentativas desta sessão. Os PDFs vieram do espelho catalogado (`amimaro/Provas-POSCOMP`, commit `d054d157`).
- 2018: a prova do espelho tem o SHA do catálogo (`f32d1458…`, publicada pela SBC); o gabarito definitivo só existe no espelho e tem o SHA do catálogo (`1338c880…`).
- 2017 Tipo 1: os recortes e o manifesto vêm do PDF da SBC (`1be85035…`). A cópia do espelho da prova tem outro SHA (`3b39e1ab…`) e só serviu ao texto auxiliar do pacote; a conferência foi feita nos recortes. O gabarito foi lido nas páginas Tipo 1 do arquivo combinado Tipo 1 e 2 do espelho (`884266d0…`, "Gabarito Definitivo", 06/10/2017); o PDF da SBC (`0bafe23b…`) não foi baixado. As 70 posições coincidem com as do relatório do extrator (64 letras e 6 anuladas).
- Validação: `parseReview()` aceita os três arquivos e `tests/agent-reviews.test.ts` passa.
- A conferência é de agente; não substitui revisão humana.
