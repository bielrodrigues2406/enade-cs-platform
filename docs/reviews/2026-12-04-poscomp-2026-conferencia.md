# Conferência independente do POSCOMP 2026

Data: 04/12/2026. Conferente: Claude (`claude-review-poscomp-2026`, harness `claude-code`). Extração e explicações do Antigravity (`antigravity` e `antigravity-explain-01`, harness `antigravity`), entregues no #82.

Arquivo: [`data/agent-reviews/held/poscomp-2026-exam.json`](../../data/agent-reviews/held/poscomp-2026-exam.json). Fica em `held/` até o `POS-IMP1` e as salvaguardas do ADR-017.

Nada aqui é revisão humana.

## Resultado

| Item | Resultado |
| --- | --- |
| Fidelidade | 68 de 68 aprovadas. Q9 e Q25 são anuladas e ficam fora. Prova com 4 alternativas (A–D), `optionCount` 4. |
| Letra do gabarito | Igual nas quatro leituras: gabarito definitivo do catálogo (espelho Fundatec `d8b54e87…`, a SBC não publica o PDF), leitura do extrator (pacotes), arquivo do explicador e a resolução do conferente, feita antes de ler cada explicação. |
| Recortes | Mesmos SHA-256 no manifesto (`9e2a46f9…`), nos pacotes e no arquivo do explicador. Prova com o SHA do catálogo (`2ad9659e…`). |
| Explicações | 54 aceitas e 14 recusadas. As recusadas saem sem explicação até nova rodada (D11). |
| Área e assunto | Áreas mantidas; um assunto ajustado ao conteúdo (Q20 passa a citar a média truncada). |
| Notas ao estudante | 4: Q20, Q21, Q32 e Q36. |
| Sugestões sem recusa | Q4, Q6, Q7, Q17 e Q39, em `explanationNote`. |

**Como foi conferido:** cada recorte WebP foi lido inteiro; cada letra foi resolvida de novo antes da explicação, com contas refeitas (combinatória, geometria analítica, conversão binária, Teorema Mestre, unificação, Huffman, paginação de Q42, matriz homogênea de Q56) e tabelas-verdade executadas em código para Q18, Q31 e Q32. Toda frase das explicações foi conferida, inclusive o que dizem das alternativas erradas. As marcas `figura` (Q31, Q41, Q42, Q56, Q59) e `texto-ilegivel` (Q22, Q33, Q52) do relatório foram conferidas: as imagens estão legíveis; as marcas vêm da camada de texto do PDF.

## Explicações recusadas

| Questão | Motivo |
| --- | --- |
| Q11 | Origem falsa para A e C: confundir a norma com √7 leva a k = (−1 ± √7)/2, não a k = √7. |
| Q20 | Cita autores e obra fora da prova; afirma como fato o motivo da banca para descartar C; a distinção "selecionados" × "ordenados" não torna C falsa. |
| Q32 | A recusa de D é falsa: D cobre o mintermo 1 (pelo termo Ā·B̄·C̄) e ativa sete zeros de F, não oito. |
| Q48, Q53, Q54, Q55, Q63, Q64, Q67, Q68, Q69, Q70 | Citam autores ou obras que não estão na prova (Cormen; Elmasri e Navathe; Silberschatz; Aho et al.; Gonzalez e Woods; Kurose e Ross; Coulouris; Tanenbaum e Van Steen). O conteúdo confere: basta retirar a atribuição. |
| Q66 | Cita documentos normativos fora da prova (RFC 792 e RFC 4443). Basta retirar. |

## O que melhorar nas explicações

O lote acerta todas as letras e a maior parte do raciocínio. Os defeitos seguem dois padrões:

1. **Citações fora da prova (11 das 14 recusas).** O PROCESS proíbe citar autores, obras, páginas ou normas que não estejam na prova. O padrão é sistemático no fim do caderno (Q48 em diante). Nomes de conceitos (Myhill-Nerode, Kosaraju, Hindley-Milner, "resolução de Robinson") são terminologia e foram aceitos; Cardelli e Wegner (Q34) estão no enunciado.
2. **Erradas: dizer o erro real, verificável.** Q11 e Q32 afirmam origens ou contagens que não fecham quando o estudante refaz. Em Q4, Q6, Q7 e Q17, frases como "erro aritmético" ou "subestima" não chegam a ser falsas, mas não ensinam; a sugestão está em `explanationNote` de cada item.

O `keyConcern` funcionou em Q20 e Q32: os dois alertas procediam e viraram nota ao estudante, com leitura diferente da do explicador em Q20.

## Notas ao estudante

- Q20: C também descreve a média truncada de modo próximo à definição usual; o gabarito definitivo manteve só D. Em D, a mediana de um número par de dados pode estar no conjunto.
- Q21: as alternativas usam O; A e D também são limites superiores verdadeiros, e a esperada é a do limite justo.
- Q32: variáveis W, X, Y, Z no enunciado e A, B, C, D nas alternativas; barras emendadas são complementos separados.
- Q36: a assertiva I depende da Tese de Church-Turing.

## Limitações

- O gabarito de 2026 só existe no espelho Fundatec (`d8b54e87…`); a SBC não publicou o PDF até 04/12 (ver ADR-017 e a migration 038 planejada para `MIRROR`).
- A conferência é de agente; não substitui revisão humana.
