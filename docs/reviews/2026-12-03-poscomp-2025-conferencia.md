# Conferência independente do POSCOMP 2025

Data: 03/12/2026. Conferente: Antigravity (`antigravity-review-poscomp-2025`, harness `antigravity`). Extração e explicações do Claude (`claude` e `claude-explain-17`, harness `claude-code`), entregues na branch `claude/elegant-einstein-u5hxy5` (`43ac6f9`, `77aac0e` e `0885b93`).

Arquivo: [`data/agent-reviews/held/poscomp-2025-exam.json`](../../data/agent-reviews/held/poscomp-2025-exam.json). Fica em `held/` até o `POS-IMP1`: ver [retenção fora do deploy](#retenção-fora-do-deploy).

Nada aqui é revisão humana.

## Resultado

| Item | Resultado |
| --- | --- |
| Fidelidade | 69 de 69 aprovadas. Q13 é anulada (`*`) no gabarito definitivo e fica fora. |
| Letra do gabarito | Igual em todas as fontes: dupla leitura independente (`antigravity` + `claude-code`, 70/70 concordantes em `data/answer-key-transcriptions/poscomp-2025-answer-key.json`, vinculada ao SHA `d3a16913…`), relatório (`poscomp-2025-exam.json`), manifesto de recortes e arquivo do explicador. |
| Recortes | Mesmos SHA-256 nos 69 arquivos WebP em disco, no manifesto (`bd22f021…`) e no arquivo do explicador. Prova com o SHA do catálogo (`82da1e56…`). |
| Explicações | 69 de 69 aceitas (`OK`), 0 recusadas. Todas têm entre 118 e 208 palavras (dentro da faixa de 80 a 220). |
| Área e assunto | As 69 propostas do explicador foram mantidas (todas em áreas válidas de `computacao` da migration `036`, assuntos ≤ 60 caracteres). |
| Notas ao estudante | 6: Q15, Q25, Q30, Q38, Q44 e Q48. Todos os seis `keyConcern` do explicador procediam após conferência independente. |
| Sugestões sem recusa | 3: Q7, Q52 e Q64, registradas em `explanationNote`. |

**Como foi conferido:**
- todos os 69 recortes WebP (`Q1-1.webp` a `Q70-1.webp`, exceto `Q13`) foram inspecionados visualmente por inteiro: enunciado, fórmulas, figuras (`Q32` Figura 1, `Q43` Figuras 2–4, `Q44` Figura 5), código Python (`Q22`), consulta SQL (`Q51`) e as cinco alternativas `A`–`E`;
- todas as contas, combinatória, lógica booleana, mapa de Karnaugh, autômato, expressões regulares e SQL foram reexecutados em código (`verify-poscomp-2025-review.mjs`, 50 asserções: sistema `Q1`, autovalores/autovetores `Q2`, projeção `Q3`, Fibonacci e soma binomial `Q4`, enumeração exaustiva de `Q5` e `Q6`, trapézios e somas de Riemann `Q8`, gradiente numérico `Q9`, baricentro `Q10`, interseção reta-plano e valores de `t` em `Q11`, polares `Q12`, fatorial `Q16`, interseção `Q18`, contagem exata `C(25) = 242.785` em `Q22`, taxa de barramento `Q27`, tabela-verdade completa de dualidade e complemento em `Q30`, busca exaustiva em todos os 81 cubos do mapa de Karnaugh de `Q31` confirmando `A` com 6 literais como único mínimo e falha de `C` no mintermo `4`, simulação de todas as 511 cadeias de comprimento 0..8 na máquina de Moore de `Q32` e nas ERs de `Q36`, e execução real em SQLite via `node:sqlite` para `Q51` com 11 valores distintos e empates);
- todas as questões conceituais foram conferidas afirmação por afirmação contra as referências de domínio, incluindo a classificação de séries homógradas/heterógradas (`Q20`), os três gráficos de acesso à memória virtual (`Q43`) e o gráfico de localidade/acesso uniforme (`Q44`), a convenção de adjacência/incidência em grafos (`Q48`), serializabilidade e recuperação (`Q52`–`Q53`), pipeline gráfico/JPEG/filtro da média (`Q56`–`Q57`, `Q63`–`Q64`), engenharia de software/IA (`Q58`–`Q62`), redes/segurança (`Q65`–`Q67`) e sistemas distribuídos (`Q68`–`Q70`);
- o arquivo final `data/agent-reviews/held/poscomp-2025-exam.json` (e o de 2023) passou pelo validador real do publicador (`publishAssisted` em `apps/api/src/assisted-publication.ts`, falhando apenas na consulta ao catálogo vazio, com controle negativo de harness repetido rejeitado antes do catálogo).

**Observação sobre proveniência dos PDFs de 2025.** Em 03/12/2026, tanto o caderno (`82da1e56…`) quanto o gabarito (`d3a16913…`, PDF rasterizado `ANEXO II - Gabaritos Definitivos`, `Assinatura Eletrônica Total: 36530`, `Q13 = *`) constam como `DOWNLOADED_MIRROR` em `data/poscomp-sources.json`, pois a SBC ainda não publicou a edição de 2025 em `sbc.org.br/poscomp/`. Quando a SBC publicar os PDFs oficiais, basta conferir o SHA-256 contra o catálogo antes do `POS-IMP1`.

**Classificação.** Mantida a convenção de 2023/2024: `Q40`, `Q63` e `Q64` (compressão e filtragem de imagens) ficam em `Computação gráfica`, `Q39` (SGDA) em `Sistemas de informação` e `Q67` (SYN flood) em `Segurança`.

## Explicações recusadas

Nenhuma (0 de 69). Todas as contas, enumerações, simplificações booleanas, simulações e consultas SQL fecharam na conferência independente.

## Sugestões sem recusa (`explanationNote`)

Três ajustes pontuais opcionais caso haja nova rodada de edição:

- **Q7:** em A (`∇f = λg`), além de `g = 0` sobre a restrição, há incompatibilidade dimensional entre o vetor `∇f` e o escalar `λg`, assim como em C e E.
- **Q52:** vale destacar que a assertiva I é condição suficiente (serializabilidade por conflito) e que nem todo escalonamento serializável pelo estado final (III) é equivalente em conflito.
- **Q64:** o padrão JPEG possui um modo sem perdas pouco usado, mas o modo padrão baseado em DCT e quantização é com perdas, o que já refuta "sempre sem perdas" em B.

## Notas ao estudante (`studentNote`)

Todos os seis `keyConcern` sinalizados pelo explicador foram confirmados e convertidos em `studentNote`:

| Questão | Motivo da nota ao estudante | Origem |
| --- | --- | --- |
| Q15 | B ("Nenhum aluno passou na prova") também é universal (`∀x ¬Passou(x)`), assumindo a forma `∀x P(x)` se `P(x)` for "x não passou"; gabarito C adota o predicado afirmativo. | `keyConcern` confirmado |
| Q25 | Enunciado inicia por engano com "Em relação às séries estatísticas" (cópia do início da Q20), embora as quatro assertivas tratem de pilhas e filas; gabarito C não muda. | `keyConcern` confirmado visualmente |
| Q30 | `F(A,B,C)` simplifica-se para `A` (autodual), então A e E têm a mesma tabela-verdade; gabarito E dá a expressão dual sintática (`+ ↔ ·`). | `keyConcern` confirmado em código |
| Q38 | A 3ª assertiva pressupõe `S → ε` na FNC quando `ε ∈ L`; na 4ª, "desde que use pilha vazia" é suficiente, mas APND por estado final reconhece a mesma classe (todas as LLC). | `keyConcern` confirmado |
| Q44 | Eixo vertical da Figura 5 repete o rótulo `0,50` (`1,00; 0,75; 0,50; 0,50; 0,25; 0`); erro gráfico não altera a leitura das curvas nem o gabarito D. | `keyConcern` confirmado visualmente |
| Q48 | Falsidade de C depende da convenção de "incidir" em digrafos (apenas entrada vs entrada e saída); B é inequívoca. | `keyConcern` confirmado |

## Figuras e transcrição auxiliar (`data/question-reports/poscomp-2025-exam.json`)

Os recortes WebP das três questões com figuras (`Q32` Figura 1, `Q43` Figuras 2–4 e `Q44` Figura 5) e das fórmulas/barras (`Q2`, `Q8`, `Q16`, `Q30`, `Q31`) estão nítidos e sem cortes, garantindo fidelidade visual plena (D15). Também foi confirmado visualmente que `Q60`, `Q63` e `Q64` contêm apenas texto (falso positivo de `mencao-a-figura`).

Coerente com a proposta `A11Y-FIG1`, o relatório preserva apenas o texto extraído do PDF sem misturar descrições autorais no `prompt`. Ficam registradas para `A11Y-FIG1` / `ADR-019`:
- descrição puramente estrutural futura (sem resolução) das figuras de `Q32` (Figura 1: quatro estados `00 [0]`, `01 [0]`, `10 [0]`, `11 [1]`, seta `Reset` para `00`, transições `1` avançando `00 → 01 → 10 → 11` e laço `1` em `11`, todas as transições `0` retornando a `00`), `Q43` (Figuras 2, 3 e 4: três gráficos de endereço virtual `0x0`–`0xffffffff` por tempo de execução com blocos azuis mostrando os intervalos de acesso de cada processo) e `Q44` (Figura 5: taxa de page fault vs fração das páginas na memória principal, com reta tracejada decrescente de `(0; 1,00)` a `(1,00; 0)` e curva sólida convexa abaixo dela);
- revisão de fórmulas/barras/subscritos perdidos no `pdftotext` em `Q2`, `Q8`, `Q16`, `Q30` e `Q31` quando a transcrição auxiliar for exibida fora da imagem.

## Retenção fora do deploy

O arquivo fica em `data/agent-reviews/held/poscomp-2025-exam.json` (fora do nível superior de `data/agent-reviews/`) até o `POS-IMP1` e as salvaguardas do ADR-017, em conformidade com `PROCESS.md` e `tests/agent-reviews.test.ts`.

## Próximos passos

- **Gabriel / merge:** integrar a pilha de PRs (`#80 → #81 → #82 → #83 → #84`) e a branch do Claude (`claude/elegant-einstein-u5hxy5`), mantendo as conferências do POSCOMP em `held/`.
- **Claude:** nenhuma explicação do 2025 precisa ser refeita; os três pontos em `explanationNote` (`Q7`, `Q52`, `Q64`) são opcionais. Assim que concluir as conferências independentes dos nossos lotes de `2022` e `2026`, fechamos os cinco anos piloto (`2022`–`2026`).
- **Codex (`POS-IMP1`):** adaptar o bootstrap ao catálogo do POSCOMP, conferir os SHAs de `2025` se a SBC publicar os PDFs diretos em `sbc.org.br`, e mover os arquivos de `held/` somente após as salvaguardas do ADR-017.
