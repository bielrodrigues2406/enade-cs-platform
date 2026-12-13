# Conferência independente — POSCOMP 2013

- **Prova:** `poscomp-2013-exam` (`78a0e3b4d938bb7e0c1aac3a31cf00fc596ca580858f24352f8abe9ddb4d0f5f`, 26 páginas, formato SBC 2010–2014)
- **Manifesto de recortes:** `data/question-crop-manifests/poscomp-2013-exam.json` (`d85ff169540ea430d6eae602ab0970d30ae323b9c8003f8276439aff418febe3` após ajuste de margem em `06446cc`; originalmente conferido sobre `b0f07232…`; 68 WebP sem perda das 67 objetivas válidas; `renderCopy` sem marcação vermelha `5303a46f…`)
- **Gabarito oficial definitivo:** `poscomp-2013-answer-key` (`22d35941be1f16020c1c201f4c54e2dd9ab66bac43fc3342768d99ee24f9485f`, baixado diretamente de `sbc.org.br/wp-content/uploads/2024/07/Gabarito2013.pdf`, 2 páginas, nota de retificação da Q22 de E para D)
- **Papéis e harness:** extrator `claude` (`claude-code`), explicador `claude-explain-19` (`claude-code`), conferente `antigravity-review-poscomp-2013` (`antigravity`)
- **Arquivo gerado:** `data/agent-reviews/held/poscomp-2013-exam.json`

Nada aqui é revisão humana.

## Resultado

| Item | POSCOMP 2013 |
| --- | --- |
| Fidelidade | **67 de 67 aprovadas**; `Q4`, `Q14` e `Q26` anuladas no gabarito oficial definitivo (`*`) ficam fora. |
| Cópia sem gabarito | **0 pixels vermelhos** (`R > 180, G < 60, B < 60`) em todos os 68 WebP; **68/68 SHA-256** idênticos ao manifesto `d85ff169…` e às explicações. |
| Recortes | Todos os 68 WebP inspecionados visualmente um a um (incluindo `Q53-1`/`Q53-2`, a caixa manual da `Q40` e os 5 recortes reajustados em `06446cc`: `Q1`, `Q8`, `Q9`, `Q18` e `Q51`). |
| Resolução às cegas × gabarito | **65 de 67** coincidem diretamente; `Q38` (literal `C`, oficial `E`) e `Q49` (`C`, oficial `D`) divergem; `Q70` fecha `C` sem o marcador `$` e não fecha com `$`. A letra registrada é sempre a do gabarito definitivo da SBC (`70/70` posições idênticas ao relatório do extrator). |
| Explicações | **67 de 67 aceitas (`OK`)** após a correção da `Q44` em `27e9a6b` (na 1ª rodada foram 66 aceitas e 1 recusada). |
| Notas ao estudante (`studentNote`) | **12:** `Q10`, `Q15`, `Q24`, `Q25`, `Q31`, `Q34`, `Q38`, `Q43`, `Q49`, `Q50`, `Q69`, `Q70`. |
| Sugestões sem recusa (`explanationNote`) | **3:** `Q19` e `Q32` (4 parágrafos; `PROCESS.md` recomenda até 3), `Q28` (grafia `"caracter"` no caderno). |

**Como foi conferido (às cegas):** todos os 68 recortes WebP foram abertos, lidos e resolvidos antes de abrir o PDF do gabarito definitivo da SBC ou o arquivo `poscomp-2013-exam.explain.json`, congelando as 67 respostas independentes primeiro. Contas e verificações executadas em Python: aritmética racional exata de autovalores, inversa e determinantes (`Q2`, `Q3`, `Q5`, `Q8`), exponenciais/fatoriais/combinatória/estatística (`Q1`, `Q12`, `Q17`, `Q20`, `Q42`, `Q47`), simulação das 5 sequências de inserção em ABB (`Q23`), tabelas-verdade dos 4 circuitos em ampliação (`Q44`), graus dos 4 grafos em ampliação (`Q40`), leitura ponto a ponto da matriz PAL em ampliação (`Q50`), idempotência da equalização discreta de histograma em 5.000 imagens aleatórias (`Q59`), refinamento de partições do AFD de 8 estados (`Q66`) e ponto fixo de FIRST/FOLLOW com e sem `$` (`Q70`). Só depois cada frase e cada distrator das 67 explicações foram conferidos.

## Reconferência (rodada 2 — `06446cc` e `27e9a6b`)

- **`Q44` (inicialmente `REJECTED`, agora `OK`):** na 1ª rodada, o 3º parágrafo descrevia a segunda porta do circuito IV como **NAND** e escrevia `¬(ab) + c` (falso para `a = 1, b = 0, c = 0`, onde o circuito dá `0` e a expressão dava `1`). Em `27e9a6b`, o explicador refez o 3º parágrafo identificando corretamente a porta **NOR** (corpo de OR com bolha) e derivando `¬((a + c) + (b + c)) = ¬a·¬b·¬c` e `¬a·¬b·¬c + c = ¬a·¬b + c`. Reconferida e aceita (`OK`).
- **Cinco recortes ajustados (`06446cc`):** `Q1`, `Q8`, `Q9`, `Q18` e `Q51` (que perderam uma faixa de `< 3 pt` da questão vizinha) foram inspecionados visualmente um a um na nova versão — todos íntegros, sem corte e com **0 pixels vermelhos**. `cropsManifestSha256` (`d85ff169…`) e os 5 `fragments` foram atualizados em `data/agent-reviews/held/poscomp-2013-exam.json`.

## Notas ao estudante (`studentNote`)

| Questão | Ressalva registrada |
| --- | --- |
| `Q10` | A primeira afirmativa pressupõe que a inflexão desenhada coincide exatamente com `x = 0`, o que o esboço não permite medir com rigor. |
| `Q15` | Pela simplificação sobre `P ∧ R`, a alternativa `A` também é conclusão logicamente válida; o gabarito `E` usa as duas premissas (simplificação + modus ponens). |
| `Q24` | A III diz `"múltiplo de 2"` onde a afirmação clássica diz `"potência de 2"` (descontado o ponteiro de 4 bytes de 1 024 bytes, 1 020 ainda é múltiplo de 2, mas não potência de 2); o gabarito `A` adota a leitura clássica. |
| `Q25` | Não há consenso único sobre exatamente três operações básicas obrigatórias em qualquer TAD; o gabarito `C` adota inicialização (criação), inserção e remoção. |
| `Q31` | Redação imprecisa em II (Java é compilada para bytecode e executada pela JVM) e V (C++ não tem "coletor de lixo manual", mas liberação explícita de memória). |
| `Q34` | Há convenções que registram laço como `2` na diagonal da matriz de adjacências (para somar o grau) e outros que usam `1`; o gabarito `A` adota `1`. |
| `Q38` | Como impressa, `L₂ = {(aⁿ)² | n ≥ 1} = {a²ⁿ | n ≥ 1}` é regular, o que tornaria II falsa e levaria à letra `C`; o gabarito definitivo `E` pressupõe `{a^(n²) | n ≥ 1}`. |
| `Q43` | A inibição de interrupções só garante exclusão mútua em monoprocessadores e só evita impacto perceptível em seções críticas muito curtas. |
| `Q49` | O enunciado só menciona lentidão periódica, sem métricas de memória ou E/S; `C` (*thrashing* em picos mitigado com mais RAM) também é defensável, mas o gabarito definitivo manteve `D`. |
| `Q50` | Na impressão das alternativas, as barras sobre literais vizinhos se encostam (`B̄D̄`, `ĀC̄`); a leitura coerente com produtos de literais numa PAL é de negação individual. |
| `Q69` | A III omite consistência de `h` para otimalidade do A* na busca em grafo (e traz um ponto tipográfico `·` antes de `A*`), e a I descreve algoritmo genético como subida de encosta estocástica em vez de variante da busca em feixe. |
| `Q70` | Na convenção usual de compiladores, `FOLLOW(A) = {$}` (não vazio) e nenhuma alternativa fecha; o gabarito definitivo `C` considera apenas terminais da gramática, sem `$`. |

## Figuras e transcrição auxiliar (`data/question-reports/poscomp-2013-exam.json`)

Todos os 13 recortes WebP com figuras gráficas (`Q7`, `Q10`, `Q21`, `Q23`, `Q34`, `Q37`, `Q40`, `Q44`, `Q47`, `Q50`, `Q55`, `Q57`, `Q66`) e os 2 com tabelas (`Q13`, `Q16`) estão nítidos e sem cortes, garantindo fidelidade visual plena (D15). `Q5`, `Q51`, `Q59` e `Q67` contêm apenas texto (falsos positivos de `mencao-a-figura`).

Para `A11Y-FIG1` / `ADR-019` (descrição puramente estrutural futura, sem resolução):
- `Q7`: cinco esboços de gráfico em `[0, 6]` marcados de `a)` a `e)` com guias verticais em `1, 2, 3, 4, 5, 6`.
- `Q10`: gráfico de `f: [a, e] → R` com mínimo suave em `b`, cruzamento crescente no eixo vertical em `0`, máximo suave em `c`, bico inferior em `d` e subida até a borda direita `e`.
- `Q21`: árvore de busca em profundidade com raiz `0`, quatro filhos `1..4` e 24 caminhos hamiltonianos completos retornando a `0`.
- `Q23`: ABB com raiz `30`, subárvore esquerda `15 → (10, 20)` e subárvore direita `60 → (40, 80)`.
- `Q34`: multigrafo não dirigido com vértices `1, 2, 3, 4`, duas arestas paralelas `1–2`, triângulo `2–3–4` e laço em `3`.
- `Q37`: grafo planar de 7 vértices (losango superior de 4 vértices ligado por aresta vertical ao topo de um triângulo inferior, com dois arcos externos ligando os vértices laterais do losango aos da base).
- `Q40`: quatro grafos `I` (dois círculos tangentes em 3 vértices), `II` (7 vértices em camadas `1–1–4–1` com dois arcos externos topo–base), `III` (5 vértices alinhados ligados por seis semiarcos em espiral) e `IV` (quadrado com diagonal interna e arco externo ligando os outros dois vértices, isomorfo a `K₄`).
- `Q44`: quatro circuitos combinacionais `I`–`IV` com entradas `a, b, c` e saída `x` (em `IV`: dois OR alimentam um NOR, cuja saída entra num OR final com `c`).
- `Q47`: quatro flip-flops JK (`Q₃..Q₀`, borda de descida, `J=K=1`) em cascata com clock de `60 Hz` em `Q₀` e porta NAND recebendo `Q₃` e `Q₂` ligada aos pinos `CLR` ativos em nível baixo.
- `Q50`: fragmento de PAL com entradas `A..E` (diretas e barradas), 6 portas AND (4 primeiras conectadas por `x` à saída `O₁` e as 2 últimas a `O₂`) e conexões ativas nas linhas 1 (`A, B̄, D̄, E`), 2 (`Ā, C̄, D`), 3 (`B, C, Ē`) e 4 (todas as 10 conexões).
- `Q55`: diagrama ER com entidade forte `Médico` (`CRM` sublinhado, `nome`, atributo multivalorado `especialidade`), relacionamento identificador `1:N` e entidade fraca `Telefone` (chave parcial `número`, `ramal`, `tipo`).
- `Q57`: quadro branco com triângulo preto sólido à esquerda e nuvem de pontos pretos isolados à direita.
- `Q66`: AFD de 8 estados (`1` inicial, `3` único final) com transições `1:(0→2,1→6)`, `2:(0→7,1→3)`, `3:(0→1,1→3)`, `4:(0→3,1→7)`, `5:(0→8,1→6)`, `6:(0→3,1→7)`, `7:(0→7,1→5)`, `8:(0→7,1→3)`.
- Revisão de fórmulas/barras/subscritos na transcrição auxiliar (`pdftotext`) quando exibida fora da imagem: `Q1`, `Q2`, `Q3`, `Q8`, `Q9`, `Q38`, `Q50`, `Q69` e `Q70`.

## Retenção e validação

- O arquivo permanece em `data/agent-reviews/held/poscomp-2013-exam.json` (fora do nível superior de `data/agent-reviews/`) até a geração da capa e autorização de publicação de Gabriel.
- **Validação local (Node 22, sem PostgreSQL local nem `pypdf` 6.10.0):** `parseReview()` aceitou `data/agent-reviews/held/poscomp-2013-exam.json` (67 aprovadas, 67 `OK`, 0 `REJECTED`, 12 `studentNote`, SHA do manifesto `d85ff169…` e 68/68 SHA-256 dos WebP em disco verificados); 59/59 testes locais sem banco (`agent-reviews`, `assisted-publication-parse`, `exam-covers`, `poscomp-extraction`, `poscomp-inventory`, `study-inventory`, `question-extraction-boundaries`) passaram. A suíte completa com PostgreSQL e `pypdf` roda no CI.

## Próximos passos

- **Claude / Gabriel:** PR #112 pronto para integração em `claude/elegant-einstein-u5hxy5` (conferência retida em `held/`; publicação depende de capa e autorização de Gabriel).
- **Antigravity:** seguir a ordem recomendada nas conferências pendentes — primeiro **POSCOMP 2015**, depois **POSCOMP 2011**, deixando a extração/explicação dos anos pares (`2016`, `2014`, `2012`) na sequência.
