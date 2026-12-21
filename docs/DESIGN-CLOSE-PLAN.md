# Fechamento do design — especificação

17/12/2026 · Autor: Claude (revisão e qualidade técnica) · Execução visual: Codex · Decisão: Gabriel

Estado em 19/12/2026. O plano foi escrito em 17/12 como proposta; a tabela abaixo diz o que já aconteceu. As linhas vivas estão no [quadro](WORKBOARD.md).

| Item | Situação |
| --- | --- |
| Decisões (§2) | D29 tomada: o #127 seguiu a opção A. D30, D31 e o prazo de D32 continuam pendentes |
| INT-1 (§4) | Entregue no #127 (`5c4c8ad`, 18/12), com R1–R4 |
| MOV-1 (§5) | Entregue nos #134 e #135, que entraram na `main` pelo #137 (`8a3b2dd`, 19/12) |
| LEIT-1 (§6) | LEIT-1a em revisão: [ADR-021](ADR-021-structured-question-reading.md), migration 046 e piloto sem conferência. LEIT-1b confere o piloto; LEIT-1c depende de D31. O LEIT-2 ([ADR-022](ADR-022-recomposed-crop.md)) recompõe o próprio recorte e atende as questões sem texto conferido |
| Congelamento (§7) | T2 passou no #127. T4, T5 e T6 passaram no #140, integrado em 19/12 (`ac583c5`). T1 espera o ENT-CLS1, porque a volta do visitante com retomada ainda salta. T3 espera o LEIT-1c |
| TEST-1 (§8 e Apêndice A) | Retirado por Gabriel em 18/12. O texto fica como registro |
| Regras de processo (§9) | Os itens 1 e 2 passaram ao fluxo rápido (D34, [COLLABORATION §6](COLLABORATION.md#6-revisão-e-integração-fluxo-rápido-d34)). Gabriel retirou as rodadas de avaliação por IA (item 3) em 18/12 |
| CONT-INT e BIN-1 (§10) | CONT-INT em andamento; BIN-1 depende de D30 |

Este plano fecha o design em quatro entregas e um teste com estudantes. Depois disso, todos os agentes passam ao conteúdo. As entregas são:

- **INT-1**: integra a pilha do Codex de forma limpa e desfaz três regressões.
- **MOV-1**: porta o movimento do laboratório.
- **LEIT-1**: torna o enunciado legível no celular.
- **TEST-1**: teste com cinco estudantes.

Também ficam proibidas as rodadas de microajuste sem evidência.

## 1. Diagnóstico

Comparamos a `main` (`7aa013c`) com a ponta da pilha (`275df24`, PR #126), no mesmo banco (520 questões oficiais), a 390 e 1440 px, em Chromium. As linhas de código citadas são da ponta da pilha, salvo indicação.

| Ponto | Veredito | Evidência |
| --- | --- | --- |
| Entrada "Qual prova você vai fazer?" com ENADE e POSCOMP | **Melhor.** Manter | Captura 390/1440 |
| Questão em duas colunas no desktop (original ao lado das alternativas) | **Melhor.** Manter | Captura 1440 |
| Correção no topo, no celular | **Melhor.** Manter | Captura 390 |
| "Resolvi no papel", painel "Aa" e índice público leve | **Melhor.** Manter | O índice caiu de 120.666 para 7.795 bytes de JSON e é necessário para crescer (ensaio do Codex com 80 mil questões) |
| Mapa da prova | **Pior.** Os botões disponíveis parecem desativados | `public-edition.component.css:108–117` (commit `b645d12`); [captura](reviews/fechamento-design/mapa-390-main-x-126.webp) |
| Veredito "Você errou / acertou" | **Pior.** Saiu da tela em 516 das 520 oficiais, todas as que têm texto nas alternativas, e ficou só para leitor de tela | `correction.component.html:8` (`[class.visually-hidden]="text()"`); [captura](reviews/fechamento-design/correcao-390-main-x-126.webp) |
| Título "Por que é a C?" | **Pior.** Virou "Explicação" e perdeu a resposta | `correction.component.html:93` (na `main`, linha 63) |
| Enunciado no celular | **Igual.** Corpo do texto com cerca de 7 px | Recorte de página com corpo de cerca de 11 pt, exibido a 0,65 da largura (Apêndice B). Das 520 oficiais, 125 têm enunciado com mais de 1.000 caracteres |
| "Ler em texto" | **Igual.** Mostra ruído de figura (Q34: "C A 2 8 / 5 B 5 9 1 / …") | `question-content.component.html:63,79` |
| Movimento | **Igual.** Nada do laboratório foi portado: riscar, atalhos, gesto, troca sem quadro vazio, transição capa → prova | Em `apps/web/src` não há riscar nem atalhos ou gesto na questão. Só existe a transição genérica de `app-main` (`styles.css:2223–2260`) |
| Repositório | **Pior.** Cerca de 112 MB a mais de binários em `docs/reviews` (58 vídeos somam 106 MB) | Binários em `docs/`: 72,4 MB em 184 arquivos na `main` e 184,7 MB em 560 arquivos na pilha |

O processo também tem três problemas:

- **Os dois pareceres do Gemini são textuais.** O próprio registro do Codex diz que o Gemini "não conseguiu abrir nenhuma mídia" (`docs/reviews/primeiro-acesso/REVISAO-GEMINI.md`) e que a sessão era sem login (`…/parecer/Gemini-parecer-e-limites.md`). O Codex registrou isso com honestidade. Mesmo assim, essas rodadas consumiram tempo e não valem como revisão visual.
- **A Q34 é a vitrine, mas é exceção.** Segundo `docs/reviews/leitura-original/README.md`, só 1 das 589 questões admite a tabela "O que muda? E e G". Demonstrações precisam usar questões representativas.
- **A pilha cresceu sem integração.** Os PRs #120 → #122 → #123 → #124 → #125 → #126 somam 6 níveis, 72 commits e 545 arquivos, e nada entrou na `main` em quatro dias. Cada PR herda o anterior, e o custo de revisão cresce a cada rodada.

**Conclusão.** A pilha tem ganhos reais; não é retrabalho vazio. As últimas rodadas, porém, poliram o que o estudante pouco vê e deixaram intactos os dois maiores problemas: ler a questão no celular e o movimento. Vamos integrar os ganhos, desfazer as três regressões, resolver leitura e movimento e parar o ciclo.

## 2. Decisões de Gabriel

| ID | Decisão | Recomendação |
| --- | --- | --- |
| D29 | Como integrar a pilha #120, #122–#126 | **A:** criar uma branch nova a partir da `main` com código, testes e textos, em poucos commits por responsabilidade (INT-1), e fechar os seis PRs com link. As branches `codex/*` continuam no remoto como registro. **B:** fazer merge da pilha como está, e os 112 MB ficam para sempre no histórico da `main`, pesando no clone da fábrica de software. **C:** reescrever as branches do Codex com force push, o que exige autorização e não traz vantagem sobre A. A opção A troca 72 commits de microajuste por poucos commits coesos, como AGENTS.md pede para incrementos grandes |
| D30 | Onde ficam vídeos, PDFs e capturas pesadas | Uma Release no próprio repositório (ex.: tag `revisoes-design`), versionada e fora do clone, ou o Drive. Depois da mudança, autorizar ou não a exclusão das branches `codex/*` da pilha. `git clone` baixa todas as branches, então os binários continuam pesando enquanto elas existirem |
| D31 | Leitura no celular (altera a forma de exibição da ADR-010, não a regra de fonte) | Abaixo de 768 px, quando a questão tiver texto de leitura conferido, o texto estruturado vira o corpo de leitura, com o original a um toque. Sem texto conferido, a questão fica como hoje. O desktop não muda |
| D32 | Prazo, condução do teste e PRs paralelos | Data-limite para o fechamento. Quem conduz o TEST-1 (sugestão: Gabriel, com o roteiro do Apêndice A). Fechar o #121, porque este plano substitui o guia de lá. Fechar o #118 depois que o Codex confirmar no INT-1 que todas as correções dele estão no #122. O #117 (autoria) é decisão separada, sem relação com o design |

## 3. Ordem e dependências

```text
D29–D32 (Gabriel)
  └─ INT-1 (Codex) ──► MOV-1 (Codex) ───────────────────────────┐
LEIT-1a (Claude, já) ──► LEIT-1b (Antigravity) ──► LEIT-1c (Codex)┴─► TEST-1 ─► congelamento ─► conteúdo
CONT-INT e BIN-1 (Claude) em paralelo
```

O LEIT-1c começa depois do merge do INT-1 e da aceitação da ADR-021. Pode ser desenvolvido sobre um fixture, mas o merge só acontece com o piloto conferido.

Regras do encadeamento:

- Cada item tem um PR saído da `main` atualizada.
- Um PR depende de no máximo um PR aberto.
- MOV-1 e LEIT-1c não se empilham: os dois saem da `main` depois do INT-1.

## 4. INT-1 — integração limpa (Codex; revisão: Claude)

Branch sugerida: `codex/fechamento-integracao`, a partir da `main`.

1. **Trazer o código sem binários.** Execute `git diff origin/main origin/codex/salvas-por-edicao --binary -- . ':!docs' | git apply --index`. São 138 arquivos: 102 em `apps/`, 33 em `tests/`, a migration, o `Dockerfile` e um workflow em `.github/`. O comando já aplica as exclusões. Confira o `Dockerfile` e o workflow à parte.
2. **Concilie à mão a documentação textual:** `API.md`, `GENERATED-QUESTIONS.md`, `HANDOFF.md` e `WORKBOARD.md`. Preserve as linhas de outros agentes. Se este plano ainda não estiver na `main`, registre lá a reserva 042 e as linhas INT-1 e MOV-1.
3. **Trate `docs/reviews/*` assim:**
   - Traga só `.md` e scripts de reprodução.
   - Cada README cabe em uma tela.
   - As imagens estão limitadas a 6 por item, em `.webp`, com até 200 KB cada.
   - Vídeos e PDFs vão para o destino de D30, por link.
4. **Migration.** Renomeie `039_official_only_practice.sql` para `042_official_only_practice.sql`, porque a 039–041 já está reservada para o POSCOMP. A mudança é segura:
   - o `DROP/ADD` da mesma constraint pode rodar de novo;
   - um banco local que já aplicou a 039 apenas aplica a 042;
   - a linha antiga em `schema_migration` é inofensiva, porque `scripts/migrate.mjs` só confere arquivos existentes.

   Atualize as menções ao nome do arquivo.
5. **Desfaça as regressões R1–R3 e aplique R4** (abaixo). Não desfaça a entrada, as duas colunas, a correção no topo, o painel "Aa" nem o índice leve.
6. **Faça poucos commits por responsabilidade**, e cada um precisa compilar:
   - API, migration e testes;
   - entrada, edição, questão e correção, com testes;
   - salvas, retomada e folha, com testes;
   - documentação.
7. **Na descrição do PR:**
   - os links dos seis PRs;
   - o que ficou de fora (binários) e onde está;
   - a confirmação sobre o #118 (D32).

### R1 — mapa da prova

Requisito: cada questão disponível tem que parecer botão. O requisito descreve o efeito, sem prescrever pixels:

- **Disponível** (com resolução ou só gabarito):
  - texto em `--color-text`, peso atual;
  - borda com contraste de pelo menos 3:1 contra o fundo (WCAG 1.4.11).
- **Com resolução**: diferenciada por marca ou forma, não só por cor. A legenda acompanha.
- **Indisponível**: continua tracejada, esmaecida e sem link.
- **Preenchimento sólido**: reservado ao estado do estudante (respondida, atual), se esse dado já existir no cliente. Sem API nova no INT-1. O azul em todas as casas, como na `main`, também não é a resposta.

Aceite:

- Em captura a 390 px em tons de cinza, os três estados se distinguem.
- A auditoria de acessibilidade do Lighthouse (axe) não aponta falha de contraste.
- Na tarefa 1 do TEST-1, a questão é tocada sem hesitação.

### R2 — veredito visível, sem repetir as letras

> **Correção de 17/12 (Claude):** a primeira versão desta seção pedia "Você errou. Marcou B; gabarito C." acima das letras. Isso repete a informação das letras e foi o que o PR #127 implementou. A regra correta está abaixo.

Cada fato aparece uma vez na correção:

| Fato | Único lugar |
| --- | --- |
| Resultado | Linha do veredito, com ícone e texto: "Você errou." ou "Você acertou.", sem letras |
| Qual marquei e qual é o gabarito | Letras: a marcada em vermelho com "Marquei", o gabarito em verde com "Gabarito". No acerto, só o gabarito, sem rótulo "Acertou" |
| Texto das alternativas | Original da prova, logo abaixo. Na questão oficial em imagem não há bloco de texto comparando a marcada com o gabarito |
| Por que o gabarito é esse | "Por que é a C?" e a explicação |

O bloco de comparação em texto fica só nas questões sem original (geradas por IA, em texto), aberto ao tocar numa letra. Na troca de resposta, a linha diz "Antes, B. Agora, C." e o resultado.

Aceite:

- O foco vai ao veredito depois de confirmar, e o leitor de tela o anuncia uma vez.
- Um E2E confere, numa questão oficial em imagem com erro, que a marcada e o gabarito aparecem só nas letras (nenhum outro texto visível com "Marcou" ou com o texto das alternativas).

### R3 — título da explicação

Use `Por que é a {{ letter(key()) }}?`. "Explicação" fica só quando não há gabarito único, como em questão anulada ou `key() < 0`. Aceite: um teste cobre os dois casos.

### R4 — alternativas oficiais respondidas pela letra

Na questão oficial em imagem, as alternativas já estão no original. Os botões de resposta mostram só as letras (A–E), sem a transcrição. Motivo: a transcrição de alternativas com fórmula, fração ou matriz pode estar errada e contradizer o original. Exemplos: ENADE 2011 Q10 mostra "73 61" para 61/73 e "112" para o gabarito 67/112; POSCOMP 2023 Q33 achata matrizes. O aviso "Alternativas transcritas…" deixa de ser necessário. O texto volta aos botões quando a questão tiver leitura conferida (LEIT-1).

### Aceite do INT-1

- Suíte completa conforme `docs/HANDOFF.md` §2, com API em PostgreSQL e E2E Chromium.
- Orçamento de bundle sem piora acima de 1%.
- T1–T4 conferidas a 320, 390, 768 e 1440 px e por teclado.
- Nenhum arquivo do diff com mais de 300 KB.
- Revisão do Claude no navegador real antes do merge.

## 5. MOV-1 — movimento (Codex; revisão: Claude)

A fonte é o laboratório na `main`:

- `design/lab/site/js/exam.js:131–187` (teclado e gesto);
- `design/lab/site/css/question.css:39–54` (riscar);
- `design/lab/site/js/open-prova.js` (capa → prova);
- "Comportamentos que o porte deve manter" em `design/lab/README.md`.

1. **Riscar alternativa.**
   - Botão à direita de cada alternativa, com alvo mínimo de 44×44 px, `aria-pressed` e rótulo "Riscar alternativa B".
   - Riscar aplica texto tachado e esmaecido. Escolher uma alternativa riscada desfaz o risco.
   - O estado vale por questão, dentro da tentativa, só em memória ou `sessionStorage`. **Nunca vai à API nem à telemetria.**
   - Desativado depois de confirmar.
2. **Teclado.**
   - A–E escolhem; Shift+A–E riscam; Enter confirma ou, depois de corrigida, avança; ← e → navegam.
   - Ignorado com foco em `input`, `textarea`, `select` ou `contenteditable`, com diálogo aberto ou com Ctrl, Meta ou Alt.
   - Pela WCAG 2.1.4 (atalhos de uma tecla), o painel "Aa" ganha a opção "Atalhos de uma tecla" (ligada por padrão), com a lista de atalhos.
3. **Gesto no celular.**
   - Deslizar na horizontal troca a questão, e a área acompanha o dedo usando só `transform`.
   - A rolagem vertical vence: o gesto é cancelado com `|dy| > 12 px` e `|dy| > |dx|`, como no laboratório.
   - O gesto não começa no original, no zoom, em diálogo nem em tabela ou código com rolagem própria.
   - A troca é decidida por distância (30% da largura) ou velocidade. O clique logo após o gesto é absorvido.
   - Na primeira e na última questão há resistência elástica.
4. **Troca sem quadro vazio.**
   - A próxima questão já está carregada (pré-carga da vizinha em ocioso), com o primeiro recorte decodificado (`img.decode()`).
   - Saída em 150 ms e entrada em 250 ms, com `translateX(±24px)`, opacidade e `--ease-out`.
   - O foco vai ao título da questão, sem salto de rolagem.
5. **Capa → prova.**
   - View Transition de elemento compartilhado, como em `open-prova.js`, com limite de 1,5 s para a rota.
   - Não acontece com tecla modificadora, clique do meio, movimento reduzido ou navegador sem a API.
6. **Confirmar → correção.**
   - As letras recebem escala com `--spring-snappy` em até 400 ms, e o veredito entra com opacidade em 150 ms.
   - Sem confete e sem som. O Dudu segue MAS-3/MAS-4 e a preferência do estudante.

Regras gerais:

- Anime só `transform` e `opacity`, com durações dos tokens de `styles.css`.
- Com movimento reduzido: sem deslocamento, e opacidade em até 100 ms ou nenhuma.
- A entrada nunca espera a animação: uma tecla durante a transição vale para o estado de destino.
- CLS da troca de questão de até 0,02 (página: até 0,1).
- INP de até 200 ms com CPU 4× mais lenta.

Aceite:

- E2E dos itens 1–3, com o toque simulado por eventos `pointer` de `pointerType: "touch"`.
- Teste com `reducedMotion: "reduce"` que verifica `document.getAnimations().length === 0` depois da troca.
- CLS medido por `PerformanceObserver`.
- Um vídeo de até 20 s a 390 px, no destino de D30, fora do git.

## 6. LEIT-1 — ler a questão no celular

O problema: o recorte de página reduz o corpo do texto a cerca de 7 px a 390 px (Apêndice B). Ampliar e arrastar para ler um enunciado de 1.500 caracteres não é leitura. O texto extraído já existe, mas tem ruído de figura e não tem estrutura.

### LEIT-1a — Claude: ADR-021, migration 046 e piloto

Decidido na [ADR-021](ADR-021-structured-question-reading.md), que traz o contrato completo:

- **Onde fica:** tabela `question_reading`, por questão lógica e só para questão oficial. Não é `editorial_revision` nem versão nova: versão, letras, gabarito e recortes de página não mudam, e as respostas continuam na versão.
- **Contrato:** seis tipos de bloco em texto puro, nunca HTML (`paragraph`, `list`, `code`, `table`, `assertions`, `figure`). As alternativas também são blocos, e asserção-razão usa `assertions`, "PORQUE" e `assertions`.
- **Imagem:** o recorte de página (`PAGE`) continua na versão. A figura (`FIGURE`) é um recorte justo a 300 DPI em `question_reading_figure`. `figure.image` é o índice em `reading.figures`, e não em `images[]`, como dizia o esboço deste plano.
- **API:** `reading: { status, blocks, options, figures }` em `GET /api/questions/:id` e nos itens de `GET /api/practice/:id`. Sem leitura, `status` é `NONE` e a questão fica como hoje.
- **Publicação:** o extrator grava a leitura em `data/question-readings/`, outro agente em outro harness confere, e `npm run publish:readings` publica numa transação. A conferência fica em `data/question-reading-reviews/held/` até Gabriel liberar.
- **Piloto:** ENADE 2021, Bacharelado, 33 questões válidas. Dessas, 24 têm enunciado com mais de 1.000 caracteres, e a média é de 1.561. A leitura cobre 32, com 15 figuras, e entra sem conferência. A Q22 fica com o recorte, porque o sublinhado das chaves primárias é o próprio conteúdo da questão (ADR-021, Consequências).
- **Ruído de figura:** é limpo na leitura, com a figura recortada e texto alternativo (ex.: Q34). O `prompt` continua sendo a extração bruta usada na busca.
- **Padrão para as próximas provas:** a extração de prova nova gera a leitura junto com os recortes. Vale para o ENEM e os demais exames.

### LEIT-1b — Antigravity: conferência do piloto

Confere o piloto bloco a bloco contra o PDF: ordem, indentação de código, células de tabela, texto alternativo de figura e numeração das afirmativas. Pela ADR-010, quem extrai não confere.

### LEIT-1c — Codex: exibição

- **Abaixo de 768 px, com `CONFERRED`:** os blocos são o corpo de leitura.
  - Corpo em `--font-reading` (Source Serif 4), 18 px/1,55. O tamanho calculado fica em pelo menos 16 px e respeita o "Aa".
  - Código em monoespaçada de pelo menos 14 px, sem quebra, com rolagem horizontal no próprio bloco.
  - Tabela com rolagem própria e cabeçalho.
  - Figura recortada na largura da coluna, com texto alternativo.
- **Original e rótulo:** "Ver original" fica a um toque, no topo do enunciado, e abre o `app-original-zoom` existente. O rótulo da ADR-010 fica junto ao texto.
- **A partir de 768 px:** nada muda, com o original ao lado. "Ler em texto" mostra os blocos quando houver.
- **Sem texto conferido:** a questão fica como hoje.
- **Implementação:** reaproveite a exibição por blocos do ramo de texto (`question-content.component.html:85`, `promptBlocks`). Nada de `innerHTML` nem de parser novo no navegador.

Aceite:

- A 320 e 390 px, o corpo tem tamanho calculado de pelo menos 16 px, sem rolagem horizontal da página.
- As 32 questões do piloto com leitura podem ser lidas sem pinça (tarefa 2 do TEST-1).
- O leitor de tela lê os blocos em ordem, e a auditoria de acessibilidade do Lighthouse não acusa problemas.

## 7. Congelamento

São seis telas. Cada uma tem sua definição de pronto e, ao atingi-la, congela.

**FECH-1 · 19/12 · [#140](https://github.com/bielrodrigues2406/enade-cs-platform/pull/140)**

- T1 abre a edição pela capa em um toque ou por “Ver provas” e a edição em dois. A primeira revisão encontrou um salto de 258 px no leque e CLS de 0,394 a 0,533 na volta do visitante a 1440 px.
- Após a correção, o centro da capa variou menos de 2 px na troca. Na segunda revisão, variou menos de 1 px, sem quadro vazio.
- Na volta com cookie em `Path=/`, a medição do autor deu CLS abaixo de 0,001 para visitante e de 0,007 para conta, com e sem retomada. Na segunda revisão, a conta com retomada ficou entre 0 e 0,025.
- No #140, 5 de 18 retornos do visitante ultrapassaram o limite de CLS de 0,1. O índice chegava antes do mapa e o leque aparecia no lugar de “Continuar”.
- ENT-CLS1 · 20/12. A prévia mantém os links até a retomada ficar pronta. Se o mapa falhar ou levar mais de 800 ms, a entrada oferece “Continuar” apenas para números presentes no índice. “Rever resposta” exige a mesma versão confirmada pelo mapa.
- Chromium local, visitante na Q35 do ENADE 2021, cookie em `Path=/`, larguras de 320, 390, 768 e 1440 px. Com 550 ms de atraso no mapa, o CLS passou de 0,155–0,341 para menos de 0,002 em 12 retornos. Incluindo resposta normal, atraso de 1,5 s e falha do mapa, o máximo em 24 retornos foi de 0,023.
- Na primeira visita, o LCP mediano foi de 2,44 s no Lighthouse 13.0.1 e de 2,45 s no 12.6.0 pela medição do autor. Na segunda revisão, foi de 2,41 s e 2,26 s, com o candidato a LCP na prévia em 9 de 9 cargas. Em ambas: três cargas frias por versão, Angular de produção, API local com gzip, 4G lento e CPU 4×. A margem é pequena e a medição não cobre a rede de produção.
- T4 mostra o veredito com foco em 150 ms. As letras terminam em 350 ms. Sem movimento com redução ativa.
- T5 retoma a Q35 de 2021 com um toque depois de fechar a janela e restaurar a conta no mesmo dispositivo.
- T6 encontra a Q9 de 2017 em três ações. Focar a busca, digitar “árvore AVL” e abrir a questão com toque ou Enter.

A segunda revisão aprovou o #140 em `32aead7`. T1 aguarda a revisão de ENT-CLS1 antes do congelamento. T2 passou no #127. T3 depende da conferência dos blocos de leitura. T4, T5 e T6 passaram na primeira revisão do #140, integrado em 19/12 (`ac583c5`). [Evidências iniciais](https://github.com/bielrodrigues2406/enade-cs-platform/tree/codex/midia-edicao/docs/reviews/fech-1) e [nova medição](https://github.com/bielrodrigues2406/enade-cs-platform/tree/codex/midia-edicao/docs/reviews/lapidacao).

| Tela | Onde | Pronta quando |
| --- | --- | --- |
| T1 Entrada | `landing.component`, estante de capas | Do primeiro acesso a uma prova em até 2 toques; LCP de até 2,5 s em 4G lento (Lighthouse mobile) |
| T2 Edição e mapa | `public-edition.component` | R1 aceito |
| T3 Questão | `question-content.component`, `exam.component`, `original-zoom.component` | MOV-1 itens 1–5 e LEIT-1c no piloto |
| T4 Correção | `correction.component` | R2, R3, R4 e MOV-1 item 6 |
| T5 Retomada | Início logado (`home.component`, `study-navigation.component`) | Ao reabrir, continua de onde parou com 1 toque |
| T6 Busca | Busca da entrada (`/api/search`) | "árvore AVL" encontra a questão em até 3 interações |

Para todas as telas valem:

- a definição de pronto de COLLABORATION (320, 390, 768 e 1440 px, e teclado);
- movimento reduzido;
- CLS de até 0,1;
- console sem erros.

O resto do produto (Salvas, flashcards, núcleo, gabarito 2026, perfil, administração) fica como está.

Depois do congelamento, uma tela só muda por um destes motivos:

- defeito reproduzido com passos;
- falha verificada de WCAG 2.2 AA;
- evidência do TEST-1: dois ou mais estudantes travando no mesmo ponto;
- pedido explícito de Gabriel.

"Ficou mais bonito" não basta.

## 8. TEST-1 — cinco estudantes

- **Participantes:** 5 estudantes adultos, de 18 anos ou mais, de Computação, no próprio celular, em sessões de 20 minutos.
- **Ambiente:** conta de teste criada pelo condutor e nunca a conta pessoal do aluno.
- **O que não se registra:** gravação de rosto ou tela, e anotações pessoais.
- **Consentimento:** oral, registrado na folha. Menores ficam fora desta rodada (ADR-020, D28).
- **Quando:** depois do merge de INT-1, MOV-1 e LEIT-1c. O roteiro está no Apêndice A.

Critério de aprovação:

- em cada tarefa, pelo menos 4 de 5 estudantes concluem sem ajuda;
- ninguém precisa de pinça para ler uma questão do piloto.

Se uma tarefa falhar, há uma correção e um reteste só dessa tarefa, com 3 estudantes novos. Depois disso, o design está fechado.

## 9. Regras de processo (contra o ciclo de microajustes)

1. **Um item, um PR saído da `main`.** A pilha tem profundidade máxima de 1. Se o PR passar de cerca de 800 linhas de código, sem contar os testes, divida.
2. **Sem binários pesados no git.** Por PR, até 6 `.webp` de até 200 KB cada. Vídeos e PDFs vão para o destino de D30, por link. O BIN-1 (Claude) faz o CI recusar arquivos acima de 300 KB e vídeos em `docs/`.
3. **Sem rodadas de crítica visual por IA** (Gemini ou outra). Revisão de design é feita pelo Claude no navegador real e pelos estudantes do TEST-1. A opinião de Gabriel vale sempre.
4. **Só métricas que o estudante sente:**
   - toques até a questão;
   - tamanho calculado do corpo de texto;
   - sucesso sem ajuda;
   - LCP em 4G lento;
   - CLS e INP.

   Contagem de testes, matrizes de telas e bytes de JSON são registro de engenharia, não progresso de design.
5. **README de PR em uma tela:** o que mudou, como foi validado e as limitações. Sem matrizes de 40 linhas nem prompts cinematográficos.
6. **Uma informação, um lugar por tela.** Antes de pedir revisão, liste o que a tela mostra e confira que nenhum fato (resultado, letra marcada, gabarito, lista de provas, busca, lista de questões) aparece duas vezes na mesma área visível. Repetição só com motivo escrito no PR.
7. **Demonstração com questões representativas:** três do piloto ao acaso, uma com código e uma com tabela. A Q34 entra só como caso extremo.
8. **Prazo de D32.** O design fecha quando T1–T6 e o TEST-1 passam ou quando vence a data, o que vier primeiro. O que sobrar vai para o backlog.

## 10. Depois do fechamento

- **CONT-INT (Claude):** levar à `main` o conteúdo do POSCOMP 2009–2019 e as migrations 039–041 da branch `claude/elegant-einstein-u5hxy5`, por cherry-pick só do conteúdo. O código web do PORT-3, rejeitado em 12/12, fica fora.
- **Conteúdo:**
  - ENEM e PND seguem a ADR-020 (D25–D26);
  - o restante do ENADE e o POSCOMP seguem as filas atuais;
  - bancas privadas (CNU, OAB) só entram com parecer jurídico (D25);
  - toda prova nova sai com leitura estruturada (LEIT-1a) desde a extração.

## Apêndice A — roteiro do TEST-1

Antes de começar, o condutor lê: "Estamos testando o site, não você. Pense em voz alta. Não vou ajudar durante as tarefas; se travar, diga 'desisto' e seguimos."

| # | Tarefa dita ao estudante | Registrar |
| --- | --- | --- |
| 1 | "Você vai fazer o ENADE de Computação. Abra a prova de 2021 e vá para a questão 12." | Primeiro toque (certo ou errado), sucesso sem ajuda, tempo |
| 2 | "Leia a questão e responda." (questão do piloto com mais de 1.000 caracteres) | Usou pinça (sim ou não), tempo de leitura, sucesso |
| 3 | "Descubra se acertou e por quê." | Achou o veredito (sim ou não), abriu a explicação |
| 4 | "Vá para a próxima questão e depois volte." | Gesto, botão ou teclado; sucesso |
| 5 | "Feche o site. Abra de novo e continue de onde parou." | Toques até a questão |
| 6 | "Encontre uma questão sobre árvore AVL." | Interações até o resultado |

Ao final, o condutor faz duas perguntas: "O que mais atrapalhou?" e "Usaria para estudar? Por quê?". Anote uma frase de cada estudante, sem o nome. Uma folha por estudante, identificada só por P1–P5.

## Apêndice B — como medir

- **Corpo efetivo do recorte:** corpo no PDF (pt) × largura exibida (px CSS) ÷ largura do recorte (pt). Exemplo: no ENADE 2021, página 21, as caixas de palavra têm 13,8 pt de altura, ou seja, corpo de cerca de 11 pt. O recorte de cerca de 534 pt aparece em cerca de 350 px a 390 px de tela: 11 × 350 ÷ 534 ≈ 7 px.
- **Corpo do texto estruturado:** `getComputedStyle(el).fontSize` no primeiro parágrafo.
- **LCP:** Lighthouse com o perfil móvel padrão (4G lento e CPU 4×), na mediana de 3 execuções.
- **CLS da troca de questão:** `PerformanceObserver` de `layout-shift` entre o clique em "Próxima" e 1 s depois.
