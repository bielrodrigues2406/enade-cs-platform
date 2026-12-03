# Conferência independente do POSCOMP 2023

Data: 03/12/2026. Conferente: Antigravity (`antigravity-review-poscomp-2023`, harness `antigravity`). Extração e explicações do Claude (`claude` e `claude-explain-16`, harness `claude-code`), entregues na branch `claude/elegant-einstein-u5hxy5` (`e7e9bcd` e `7fcf415`).

Arquivo: [`data/agent-reviews/held/poscomp-2023-exam.json`](../../data/agent-reviews/held/poscomp-2023-exam.json). Fica em `held/` até o `POS-IMP1`: ver [retenção fora do deploy](#retenção-fora-do-deploy).

Nada aqui é revisão humana.

## Resultado

| Item | Resultado |
| --- | --- |
| Fidelidade | 69 de 69 aprovadas. Q17 é anulada (`*`) no gabarito definitivo e fica fora. |
| Letra do gabarito | Igual nas quatro leituras: `pdftotext -layout` independente do gabarito definitivo da Fundatec (`d772dafc…`), relatório (`poscomp-2023-exam.json`), manifesto de recortes e arquivo do explicador. |
| Recortes | Mesmos SHA-256 nos 69 arquivos WebP em disco, no manifesto (`3ecd1390…`) e no arquivo do explicador. Prova com o SHA oficial do catálogo (`f276fae4…`, `sbc.org.br`, idêntico ao espelho). |
| Explicações | 69 de 69 aceitas (`OK`), 0 recusadas. Todas têm entre 118 e 191 palavras (dentro da faixa de 80 a 220). |
| Área e assunto | As 69 propostas do explicador foram mantidas (todas em áreas válidas de `computacao` da migration `036`, assuntos ≤ 60 caracteres). |
| Notas ao estudante | 9: Q8, Q20, Q23, Q28, Q29, Q31, Q32, Q38 e Q48. Todos os oito `keyConcern` do explicador procediam após conferência independente, e foi acrescentada nota em Q20. |
| Sugestões sem recusa | 3: Q23, Q25 e Q32, registradas em `explanationNote`. |

**Como foi conferido:**
- todos os 69 recortes WebP (`Q1-1.webp` a `Q70-1.webp`, exceto `Q17`) foram inspecionados visualmente por inteiro: enunciado, tabelas (`Q14`, `Q19`, `Q54`), figuras (`Q31` Figura 2, `Q32` Figura 3, `Q34` Figura 4), código (`Q23`, `Q33`, `Q44`), fórmulas e as cinco alternativas `A`–`E`;
- todas as contas, lógica booleana, circuitos, conversões, simulações e autômatos foram reexecutados em código (`verify-poscomp-2023-review.mjs`, 98 asserções: sistemas e determinantes de `Q1`–`Q3`, combinatória `Q4`–`Q6`, limites/derivadas/vetores/distância `Q7`–`Q12`, tabelas-verdade e De Morgan `Q14`–`Q16`, média e probabilidade `Q19`–`Q20`, complemento de 2 `Q27` e `Q30`, avaliador pós-fixo/prefixo de `Q28` incluindo a expressão infixa da alternativa E, fórmulas de cache de `Q29`, traço dos 6 pulsos de clock de `Q31`, tabela de 8 linhas do MUX/somador de `Q32`, saída dos ponteiros C de `Q33`, teste exaustivo sobre cadeias de comprimento 0..8 para `Q37` e a GR de `Q38`, classes de Myhill-Nerode e cota inferior de 4 estados no AFND de `Q38`, analisador léxico de maior prefixo em `Q54`, sub-rede `/25` em `Q65` e exemplo de comprimento de bit em `Q67`);
- todas as questões conceituais (`Q13`, `Q18`, `Q21`–`Q26`, `Q34`–`Q36`, `Q39`–`Q53`, `Q55`–`Q64`, `Q66`, `Q68`–`Q70`) foram conferidas afirmação por afirmação contra as referências clássicas da prova (Cormen, Sebesta, Boaventura Netto, Elmasri & Navathe, Sommerville, Pressman, Gonzalez & Woods e Coulouris), incluindo os dois contraexemplos de normalização de `Q53` (`Funcionario` e `Aula`);
- o arquivo final `data/agent-reviews/held/poscomp-2023-exam.json` foi validado contra todas as regras fechadas de `parseReview` e `validateHarness` (`apps/api/src/assisted-publication.ts`), a taxonomia de `migrations/036_exam_tracks.sql` e a regra de retenção de `tests/agent-reviews.test.ts`.

**Observação sobre proveniência do gabarito de 2023.** A prova (`f276fae4…`) foi baixada diretamente de `sbc.org.br` (`DOWNLOADED_OFFICIAL`). O gabarito (`d772dafc…`, `DOWNLOADED_MIRROR`) vem do espelho catalogado, mas é o PDF original emitido pelo portal da Fundatec (`Gabaritos Definitivos`, `Assinatura Eletrônica: 16916`, `Q17 = *`, `isFinal: true`). Quando a SBC publicar o gabarito de 2023 diretamente em `sbc.org.br`, basta comparar o SHA-256 com `d772dafc…`.

**Classificação.** Mantida a convenção adotada no 2024: `Q63` (interpolação de intensidade em imagens) fica em `Computação gráfica`, a área mais próxima entre as 17 de `computacao`; `Q28` (conversão infixa/pós-fixa) em `Algoritmos`; e `Q39` (arquivos ordenados) em `Banco de dados`.

## Explicações recusadas

Nenhuma (0 de 69). Todas as contas intermediárias, tabelas-verdade, simulações e refutações de alternativas erradas fecharam na verificação independente.

## Sugestões sem recusa (`explanationNote`)

Três ajustes pontuais opcionais caso haja nova rodada de edição:

- **Q23:** em B (`O(n log m)` com `m` constante), para constante `m ≥ 2` o fator `log m` colapsaria em constante, mas a frase falha para `m = 1` (`log 1 = 0`), além de o código não produzir fator logarítmico.
- **Q25:** na remoção com dois filhos (D), além do sucessor (mínimo da subárvore direita, como no Cormen), o predecessor (máximo da subárvore esquerda) também substitui `z` validamente.
- **Q32:** na assertiva II (`B̄ ⊗ A ⊕ C`), mesmo na leitura alternativa de `⊗` como XOR (troca de símbolo por `⊕`), a expressão resultaria em `¬(A ⊕ B ⊕ C) = ¬T` e continuaria falsa; só como XNOR II seria verdadeira (combinação `I e II`, ausente das opções).

## Notas ao estudante (`studentNote`)

Todos os oito `keyConcern` sinalizados pelo explicador foram confirmados e convertidos em `studentNote`, mais uma nota adicional identificada em `Q20`:

| Questão | Motivo da nota ao estudante | Origem |
| --- | --- | --- |
| Q8 | Expoente `2` impresso encostado no radical (`5x ²√(x+1)`) e omissão de "de crescimento e decrescimento" no enunciado. | `keyConcern` confirmado visualmente |
| Q20 | Valor exato `1 − 0,95¹⁰ ≈ 40,13%` arredonda para `40,1%`, enquanto B traz `40,0%` (única opção próxima). | Acréscimo da conferência |
| Q23 | Alternativa A também é matematicamente verdadeira como caso particular; gabarito E dá a forma geral. | `keyConcern` confirmado |
| Q28 | Enunciado pede "notação polonesa" (prefixa), mas o gabarito D é a forma pós-fixa (polonesa reversa); a prefixa não aparece nas opções. | `keyConcern` confirmado |
| Q29 | Enunciado pede o tempo do cache para média de 20 ns (`14 ns` em B pela fórmula sequencial, `≈ 15,6 ns` pela paralela); gabarito definitivo manteve C (`24 ns`), que é a média para um cache de 20 ns. | `keyConcern` confirmado |
| Q31 | Enunciado não nomeia qual saída contar (`Q2` zera 2 vezes = C; `Q0` e `Q1` zeram 3 vezes = D) e omite "D" no texto dos dois últimos flip-flops (visível na Figura 2). | `keyConcern` confirmado visualmente |
| Q32 | Símbolo `⊗` sem definição no enunciado (como AND, II é falsa = gabarito A; como XNOR, I e II seriam verdadeiras, opção inexistente). | `keyConcern` confirmado |
| Q38 | Terceira assertiva depende da forma de gramática regular (3 não terminais na forma usual `A → aB | a`; 1 na forma geral `A → wB | w`; 4 na forma `A → aB | λ`). | `keyConcern` confirmado |
| Q48 | Terminologia de grafos varia entre autores (`percurso` vs `caminho` segue Boaventura Netto). | `keyConcern` confirmado |

## Figuras e transcrição auxiliar (`data/question-reports/poscomp-2023-exam.json`)

Os recortes WebP das três questões com figuras (`Q31` Figura 2, `Q32` Figura 3 e `Q34` Figura 4) e das questões com fórmulas complexas (`Q8`, `Q9`, `Q16`, `Q30`, `Q32`) estão nítidos e sem cortes, garantindo fidelidade visual plena (D15).

No relatório auxiliar de texto (`data/question-reports/poscomp-2023-exam.json`), o extrator preservou a saída pura do PDF, sem inserir `[Figura: …]` no `prompt` — coerente com a proposta `A11Y-FIG1` da conferência de 2024, que separa descrição autoral de figura da transcrição oficial do caderno. Ficam registradas para a etapa `A11Y-FIG1` (e para o texto servido nas páginas públicas do `ADR-019`):
- descrição topológica futura (sem resolução) das três figuras: `Q31` (Figura 2: flip-flop JK com entradas `A` em `J`, `B` em `K` e saída `Q0`, ligada a dois flip-flops D em série com saídas `Q1` e `Q2`), `Q32` (Figura 3: multiplexador 2:1 selecionado por `A` recebendo `B` em `0` e `NOT(B)` em `1`, com saída ligada a uma porta `AND` de saída `S` e a uma porta `XOR` de saída `T`, ambas recebendo `C` na segunda entrada) e `Q34` (Figura 4: diagrama UML com `Funcionario` herdando de `Pessoa` e associado com navegabilidade `1` para `1..*` a `Tarefa`, papel `-tarefas`);
- revisão de transcrição de barras/subscritos/frações perdidos pelo `pdftotext` em `Q8`, `Q9`, `Q16`, `Q31` e `Q32` quando o texto do relatório for exibido fora da imagem.

## Retenção fora do deploy

Como no POSCOMP 2024, o arquivo fica em `data/agent-reviews/held/poscomp-2023-exam.json` (fora do nível superior de `data/agent-reviews/`) até o `POS-IMP1` e as salvaguardas do ADR-017. O `bootstrap-content` lê apenas `data/official-sources.json` e `tests/agent-reviews.test.ts` impede conferências fora do catálogo do Inep no nível superior.

## Próximos passos

- **Gabriel / merge:** integrar os PRs da extração do Claude (`claude/elegant-einstein-u5hxy5`) e esta conferência independente (`feat/poscomp-2023-review`), mantendo o arquivo em `held/`.
- **Claude:** nenhuma explicação do 2023 precisa ser refeita; os três pontos em `explanationNote` (`Q23`, `Q25`, `Q32`) são opcionais.
- **Codex (`POS-IMP1`):** ao preparar o bootstrap para o catálogo do POSCOMP e as salvaguardas do ADR-017, mover `held/poscomp-2023-exam.json` junto aos demais anos conferidos e confirmar o SHA-256 do gabarito de 2023 caso a SBC publique o PDF diretamente em `sbc.org.br`.
