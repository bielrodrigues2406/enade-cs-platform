# ADR 021 — Leitura estruturada da questão oficial

Status: **proposta** (LEIT-1a, 20/12/2026). Passa a aceita no merge, depois da revisão completa do Codex (D34: migration e conteúdo oficial são risco alto). Complementa a [ADR-010](ADR-010-agent-review-and-question-images.md) e a [ADR-011](ADR-011-assisted-publication.md) e responde às perguntas do [DESIGN-CLOSE-PLAN §6](DESIGN-CLOSE-PLAN.md#6-leit-1--ler-a-questão-no-celular).

## Contexto

- **O recorte não se lê no celular.** A 390 px, o recorte de página mostra o corpo do texto com cerca de 7 px. Ampliar e arrastar para ler um enunciado de 1.500 caracteres não é leitura.
- **O texto extraído não serve como leitura.** `question_version.prompt` e `question_option.text` são a transcrição automática, sem conferência própria: apoio para busca e leitores de tela, e a imagem prevalece (ADR-010). No ENADE 2021 Bacharelado:
  - na Q34, os rótulos do grafo viram linhas soltas ("C A 2 8", "5 B 5 9 1");
  - na Q20, o código vira um parágrafo só, com os números de linha misturados ao texto.
- **As alternativas estão sem texto.** Na questão oficial em imagem, os botões mostram só as letras (R4 do DESIGN-CLOSE-PLAN). O texto volta quando houver leitura conferida.
- **Versão publicada não muda, e a resposta é gravada por versão.**
  - Triggers impedem alterar versão, alternativas e recortes publicados (ADR-003, migrations 003 e 008).
  - `answer.question_id` aponta para `question_version.id`.
  - Uma versão nova muda o ponteiro do catálogo. As respostas e a marca de respondida no banco ficam na versão anterior.

## Decisão

### 1. A leitura é uma camada da questão lógica, fora da versão

- A tabela `question_reading` tem como chave `editorial_question.id` e só aceita questão oficial. Uma chave estrangeira composta para `editorial_question(id, origin)` garante isso no banco.
- A leitura transcreve a questão N impressa na prova S. Esse texto é o mesmo em todas as versões da questão lógica, porque prova, número e impressão não mudam entre versões. Uma versão nova, por exemplo com outra explicação, mantém a leitura.
- Publicar, corrigir ou retirar uma leitura não toca em `question_version`, `question_option`, `question_version_image` nem no gabarito. Letras e gabarito nunca mudam.
- A tabela `question_reading_decision` guarda a última conferência aplicada a cada questão, aprovação ou bloqueio, também depois da retirada. Uma chave estrangeira adiada para o commit garante que a leitura publicada é a da última aprovação.
- **Não é `editorial_revision` nem versão nova.**
  - `editorial_revision` é a trava otimista dos rascunhos da curadoria (migration 003). Versão publicada não muda.
  - Versão nova por leitura apagaria do banco a marca de respondida de cada estudante naquela questão. Também multiplicaria versões para uma mudança de apresentação.

### 2. Conteúdo em blocos de texto puro

```ts
type ReadingBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "list"; ordered: boolean; items: string[] }
  | { kind: "code"; text: string }
  | { kind: "table"; header: string[]; rows: string[][] }
  | { kind: "assertions"; items: { label: string; text: string }[] }
  | { kind: "figure"; image: number; alt: string };

type ReadingOption = { letter: string; blocks: ReadingBlock[] };
```

- **É texto puro, nunca HTML nem Markdown.** A web desenha por interpolação, sem `innerHTML` e sem parser no navegador. Os sinais `<` e `>` são texto, como em `#include <stdio.h>`.
- **As alternativas também são blocos.** Assim, uma alternativa com código, tabela ou figura cabe no mesmo contrato. O caso comum é um parágrafo: `[{ "kind": "paragraph", "text": "I e II, apenas." }]`.
- **Asserção-razão** usa três blocos, como na prova: `assertions` com I, `paragraph` com "PORQUE" e `assertions` com II.
- **Código** é indentado com espaços. Os números de linha ficam como impressos quando o enunciado se refere a eles, como na Q20 ("linha 24").
- **Forma canônica**, conferida pelo validador (`apps/api/src/question-reading.ts`):
  - texto em NFC, sem tabulação, `\r`, outros caracteres de controle ou de uso privado (glifo de fonte de símbolos, que aparece como caixa vazia);
  - quebra de linha só onde a prova quebra (poema, código, endereço);
  - sem espaço sobrando nas pontas;
  - limites de tamanho por bloco e no total.

### 3. O recorte de página fica na versão, e a figura fica na leitura

- **Página** (`question_version_image`, sem mudança): é a prova como foi impressa. Serve ao "Ver original", à ampliação, ao original ao lado na tela larga e à página pública.
- **Figura** (`question_reading_figure`): é o recorte justo de uma figura do mesmo PDF, a 300 DPI. Aparece na largura da coluna, com o texto alternativo no bloco.
- `figure.image` é o índice em `reading.figures`, e não em `images`, como dizia o esboço do plano.
- **Por que não uma coluna de papel em `question_version_image`:**
  - sete consultas leem essa tabela como "o original": prova, banco, página pública, catálogo, elegibilidade do treino, acesso à imagem e publicação. Cada uma precisaria de filtro;
  - incluir figura numa versão publicada exigiria abrir exceção no trigger de imutabilidade.
- **Acesso:** a figura sai com sessão, como os recortes que não são públicos, enquanto a versão atual da questão estiver publicada e a família estiver ligada. A página pública ainda não mostra a leitura.

### 4. Conferência e publicação

- **Extrator:** commita a leitura em `data/question-readings/<prova>.json` e as figuras em `data/question-reading-figures/<prova>/`. O `npm run crop:readings` recorta as figuras das caixas informadas, registra pixels e SHA-256 no arquivo e o valida como a publicação, e só troca figuras e arquivo depois de validar ([formato e convenções](../data/question-readings/README.md)).
- **Conferente:** outro agente, em outro harness (ADR-010 e regra de harness de 03/12). Confere cada questão bloco a bloco contra o PDF: ordem, indentação de código, células de tabela, texto alternativo de figura, numeração das afirmativas e alternativas. Grava `data/question-reading-reviews/<prova>.json` com o SHA-256 do arquivo de leitura e o veredito de cada questão.
- **Publicação:** `npm run publish:readings -- --review <arquivo>` valida tudo e grava numa transação.
  - A leitura só entra em questão com versão atual publicada e com as mesmas letras da versão, comparadas posição a posição.
  - Vale a conferência mais nova de cada questão. `reviewedAt` é um instante com fuso explícito, para que a ordem não dependa do fuso da conexão. A publicação recusa conferência anterior à última aplicada e outra do mesmo horário com decisão diferente. Reaplicar a mesma conferência não muda nada.
  - O bloqueio também exige a questão publicada: sem ela não há onde registrá-lo, e a publicação recusa o item.
  - Republicar o mesmo conteúdo não muda nada (resumo SHA-256) e não gera evento, mas repõe a figura que falte no disco.
  - Conteúdo aprovado e diferente substitui a leitura.
  - Questão bloqueada perde a leitura publicada e volta a ficar sem leitura.
  - Cada mudança gera um evento `READING_PUBLISHED` ou `READING_WITHDRAWN` em `editorial_event`, com o agente.
- **Retenção:** a conferência fica em `data/question-reading-reviews/held/` até Gabriel liberar a publicação. O bootstrap do deploy publica só o nível de cima, como em `data/agent-reviews`.

### 5. API

`GET /api/questions/:id` e cada item de tentativa (`GET /api/practice/:id`) ganham `reading`:

```ts
type QuestionReadingView = {
  status: "NONE" | "CONFERRED";
  blocks: ReadingBlock[];
  options: ReadingOption[];
  figures: { url: string; width: number; height: number; page: number }[];
};
```

- Com `NONE`, os três arrays vêm vazios.
- Com `CONFERRED`, as letras de `reading.options` são as de `options`, na mesma ordem. A publicação confere as letras da versão atual. Ao servir, a API confere de novo: uma tentativa antiga pode apontar para outra versão, e versão com outras letras recebe `NONE`.
- Blocos, alternativas e figuras saem de uma única consulta, portanto do mesmo instante. Uma troca ou retirada concorrente nunca mistura duas publicações.
- Questão de família desligada recebe `NONE`, como já acontece com os recortes.
- A prévia pública e `GET /api/tracks/:trackId/editions/:segment/questions/:number` continuam com o texto atual. Levar a leitura para lá é tarefa separada, depois do LEIT-1b.

### 6. Busca, texto de apoio e ruído de figura

- `question_version.prompt` continua sendo a extração bruta. Serve à busca, à página pública e ao "Ler em texto" de questão sem leitura.
- A limpeza do ruído de figura (Q34) acontece na leitura: as linhas soltas viram um bloco `figure` com texto alternativo.
- Limpar o próprio `prompt` exigiria uma versão nova por questão, com o custo do item 1.

### 7. Próximas provas

A extração de prova nova passa a gerar a leitura junto com os recortes, e a conferência cobre os dois (DESIGN-CLOSE-PLAN §10).

## Consequências

- **Dois modelos de imutabilidade:**
  - a versão continua protegida por trigger (ADR-003);
  - a leitura pode ser substituída por nova conferência, sempre com evento.
- **O que o estudante viu ao responder:** a leitura pode ter sido corrigida depois. A versão e o recorte original continuam sendo a referência, porque em divergência vale a imagem (ADR-010).
- **A leitura é uma segunda transcrição a manter.** Erro nela é mitigado pela conferência, pelo "Ver original" a um toque e pelo canal de divergência.
- **O trabalho de extração cresce:** blocos, figuras e texto alternativo. A conferência bloco a bloco é o LEIT-1b.
- **Busca e prévia pública ainda usam a extração bruta.**
- **Não há marca dentro do texto.** Na Q22 do piloto, o sublinhado das chaves primárias é o próprio conteúdo da questão, e texto puro não o representa. A questão fica sem leitura e continua com o recorte da página. Uma marca de trecho no contrato será avaliada se o caso se repetir.
- **Reverter:** apagar as linhas de `question_reading` (as figuras saem em cascata) faz a API devolver `NONE`. O bootstrap publica a leitura de novo enquanto a conferência estiver liberada; para retirá-la de vez, vale uma conferência nova com bloqueio. Nenhum dado de estudante depende da leitura.

## Alternativas consideradas

- **Coluna `reading jsonb` em `question_version`:** exigiria versão nova ou exceção no trigger, e prenderia a leitura a uma versão.
- **Tabelas normalizadas por bloco:** mais junções e código para um conteúdo lido sempre inteiro.
- **Markdown ou HTML:** pediria parser e sanitização e abriria risco de injeção. Os seis tipos de bloco cobrem 32 das 33 questões válidas do piloto; a exceção está em Consequências.
- **Estrutura deduzida no navegador a partir do `prompt`:** é o "Ler em texto" de hoje. Não resolve o ruído de figura nem o código achatado, e não tem conferência.

## Divisão

- **LEIT-1a (Claude):** esta ADR, a migration 046, o validador, a publicação, a API, os testes e a leitura do piloto (ENADE 2021 Bacharelado: 32 das 33 objetivas válidas, sem a Q22), ainda sem conferência.
- **LEIT-1b (Antigravity):** conferência do piloto, com o arquivo em `held/`.
- **LEIT-1c (Codex):** exibição abaixo de 768 px (DESIGN-CLOSE-PLAN §6).
- **Gabriel:** libera a publicação do piloto, movendo a conferência para fora de `held/`.
