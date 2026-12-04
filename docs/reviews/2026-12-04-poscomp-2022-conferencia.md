# Conferência independente do POSCOMP 2022

Data: 04/12/2026. Conferente: Claude (`claude-review-poscomp-2022`, harness `claude-code`). Extração e explicações do Antigravity (`antigravity` e `antigravity-explain-01`, harness `antigravity`), entregues no #81.

Arquivo: [`data/agent-reviews/held/poscomp-2022-exam.json`](../../data/agent-reviews/held/poscomp-2022-exam.json). Fica em `held/` até o `POS-IMP1` e as salvaguardas do ADR-017.

Nada aqui é revisão humana.

## Resultado

| Item | Resultado |
| --- | --- |
| Fidelidade | 69 de 69 aprovadas. Q40 é anulada e fica fora. Prova com 5 alternativas (A–E), `optionCount` 5. |
| Letra do gabarito | Igual nas quatro leituras: gabarito definitivo da Fundatec (cópia do espelho `f5e4e49a…`, impressão do navegador da mesma tabela, 70 de 70 letras iguais), leitura do extrator sobre o PDF da SBC (`44dcb653…`, pelos pacotes), arquivo do explicador e a resolução do conferente, feita antes de ler cada explicação. |
| Recortes | Mesmos SHA-256 no manifesto (`53c86f9f…`), nos pacotes e no arquivo do explicador. Prova com o SHA do catálogo (`e445ac0b…`). |
| Explicações | Na primeira leitura, 59 aceitas e 10 recusadas. Depois da rodada única do Antigravity (#94), as 10 refeitas foram reconferidas e aceitas: 69 de 69. |
| Área e assunto | Áreas mantidas; batem com o componente que o gabarito atribui a cada questão (Q63 e Q68 ficam em Compiladores, como no gabarito). Um assunto encurtado para caber em 60 caracteres (Q55). |
| Notas ao estudante | 8: Q23, Q24, Q30, Q33, Q44, Q45, Q54 e Q70. |
| Sugestões sem recusa | Q4, Q5, Q17, Q20, Q54 e Q58, em `explanationNote`. |

**Como foi conferido:** cada recorte WebP foi lido inteiro; cada letra foi resolvida de novo antes da explicação, com contas refeitas (geometria analítica de Q4, contagem de Q17, média ponderada de Q20, custo de escrita em cache de Q44, capacidade de memória de Q47, prefixo CIDR de Q60) e o código de Q46 (`fork()` com variável global) acompanhado passo a passo. Toda frase das explicações foi conferida, inclusive o que dizem das alternativas erradas. Os erros de digitação do caderno (Q50 "liking", Q66 "algorítmo" e "basedo") ficam como estão no original.

## Explicações recusadas

| Questão | Motivo |
| --- | --- |
| Q33 | Afirma como fato o motivo da banca para descartar A ("a banca restringiu 'teste de condição' às estruturas de seleção"). |
| Q44 | Atribui a questão a um exercício de Stallings, com números que esse exercício teria usado. A conta com os dados impressos está certa e deve ficar. |
| Q45 | Afirma como fato o motivo da banca para descartar E (swapping). |
| Q48, Q49, Q53, Q64, Q67 | Citam autores que não estão na prova (Stallings; Sommerville; Elmasri e Navathe; Silberschatz, Korth e Sudarshan). O conteúdo confere: basta retirar a atribuição. Em Q49, Jouppi (1989) está no enunciado e pode ficar. |
| Q59 | Cita Gonzalez e Woods e apoia III em "a literatura destaca"; III deve ser justificada pelo próprio exagero do enunciado. |
| Q70 | Cita Sommerville e trata como fato a leitura de que a assertiva I é falsa, sem reconhecer que ela é defensável. |

Sommerville (2011) está no enunciado de Q56, então a menção na explicação de Q56 foi aceita.

## O que melhorar nas explicações

O lote acerta todas as letras, e as contas conferem. Os defeitos seguem dois padrões, os mesmos do 2026:

1. **Citações fora da prova (8 das 10 recusas).** Concentradas na segunda metade do caderno (arquitetura, banco de dados, engenharia de software). Nomes de conceitos (linguagem de Dyck, ruído de Perlin) são terminologia e foram aceitos.
2. **Motivo da banca afirmado como fato (Q33, Q45, Q70).** Onde outra alternativa é defensável, o texto deve dizer isso com neutralidade, informar que o gabarito definitivo manteve a letra e remeter à nota ao estudante. O `keyConcern` acertou em Q44 e Q45; em Q33 e Q70 não foi preenchido, embora a ambiguidade exista.

Em Q4, Q5, Q17 e Q20, a origem atribuída às alternativas erradas não fecha quando refeita (por exemplo, omitir o caso sem dígito 1 em Q17 dá 1.024, não 878, 984 ou 1.100). Não chega a ser recusa, mas não ensina; a sugestão está em `explanationNote`.

## Notas ao estudante

- Q23: o enunciado fala de alocação sequencial, mas a correta (C) descreve a lista encadeada; as outras quatro são falsas.
- Q24: erros de impressão "s[1/2]" (pai ⌊i/2⌋) e "1 i ≤ n" (1 < i ≤ n).
- Q30: III é imprecisa (inteiros incluem negativos); não há alternativa com apenas I e II.
- Q33: A também é defensável; o gabarito definitivo manteve D.
- Q44: com os dados impressos, o equilíbrio fica em 2 escritas, valor ausente das alternativas; o gabarito definitivo manteve D (16).
- Q45: E (swapping) também é defensável; o gabarito definitivo manteve D.
- Q54: a quarta assertiva é discutível; B é a única alternativa compatível com as três primeiras.
- Q70: I pode ser lida como verdadeira; nenhuma alternativa traz I, II e III.

## Reconferência da rodada única (04/12)

O Antigravity refez as 10 explicações no #94, e cada uma foi comparada palavra a palavra com a versão anterior:

- **Q48, Q49, Q53, Q64 e Q67:** só a atribuição saiu (Jouppi, que está no enunciado, ficou em Q49).
- **Q33 e Q45:** a outra alternativa é tratada como defensável, sem afirmar motivo da banca, com remissão à nota ao estudante; `keyConcern` preenchido.
- **Q44:** sem atribuição de origem; mostra a conta com os dados impressos (equilíbrio em 2 escritas) e que 4, 8, 12, 16 e 32 ficam acima do limiar, conferido contra o recorte.
- **Q59:** III recusada pelo próprio exagero do enunciado.
- **Q70:** sem citação, com I reconhecida como defensável. Sugestão não bloqueante em `explanationNote`: dividir a frase longa do último parágrafo.

Resultado: 69 aprovadas e nenhuma explicação recusada. O arquivo em `held/` foi reconstruído com as explicações do #94 e passa no `parseReview()` e no `publishAssisted` (até a checagem de catálogo).

## Limitações

- O PDF da SBC (`44dcb653…`), que o catálogo registra como gabarito definitivo, não pôde ser baixado nesta conferência: a conexão com o site da SBC caiu na negociação TLS. A letra foi conferida na cópia do espelho (`f5e4e49a…`), impressão da mesma tabela da Fundatec de 17/10/2022; as 70 posições (Q40 anulada) coincidem com a leitura que o extrator fez do PDF da SBC.
- Validação: `parseReview()` aceita os cinco arquivos de `held/`; o `publishAssisted` completo, com relatório e manifesto de 2022 e catálogo vazio, chega até a checagem de catálogo, como esperado.
- A conferência é de agente; não substitui revisão humana.
