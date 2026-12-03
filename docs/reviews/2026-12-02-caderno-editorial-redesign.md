# Auditoria Visual e Especificação "Caderno Editorial" — Redesenho das Telas Principais

Data: 02/12/2026 · Escopo: auditoria em navegador real (`1440×900` e `390×844`) + autópsia quantitativa de `apps/web/src/styles.css` + plano de redesenho tela a tela alinhado ao `ADR-017` (D24), `docs/DESIGN-QUALITY.md` e às skills locais (`design-taste`, `taste-typography`, `taste-color`, `taste-design-system`, `taste-accessibility`, `taste-design-review`, `taste-ux-copy`).

> [!IMPORTANT]
> Este documento **não altera nenhum arquivo da aplicação** enquanto o PR #75 (`MULTI-1`/`MULTI-2`/`POS-SRC1`) e a revisão do PR #77 estão em curso. Ele fecha o diagnóstico com evidência visual e especifica 5 PRs atômicos (`DESIGN-1` a `DESIGN-5`) prontos para execução imediata logo após o merge da base multiexame.

---

## 1. Metodologia e Padrão de Referência Interno

Seguindo o protocolo `taste-design-review` (captura primeiro, diagnóstico por severidade, zero edição durante a auditoria), todas as superfícies principais foram capturadas em Chromium headless a partir do build de produção (`dist/web/browser`) em **desktop `1440×900`** e **mobile `390×844`** (`prefers-reduced-motion: reduce`), comparando cinco telas herdadas contra os dois novos referenciais internos do padrão **Caderno Editorial**:

- **Referenciais internos (meta de acabamento):**
  - `/gabarito-2026` (`AnswerKey2026Component`): cabeçalho editorial com fio duplo (`2px` topo / `1px` base) e metadados mono nas extremidades, `Source Serif 4` (`52px/54px`, peso `560`) em tinta `#151e2f`, carimbo sóbrio `[ EXTRAOFICIAL ]`, seletor tátil com estado ativo em tinta sólida `#151e2f`, faixa de métricas tabulares ao lado de 1 CTA primário + 1 secundário, e folha/tabela em fios de `1px` sem cartões empilhados.
  - `/poscomp` (`TrackDossierComponent`, PR #77): dossiê editorial com lombada de cor semântica por família (`--color-exam-spine` em OKLCH), régua de metadados explícitos (modalidade, blocos oficiais, anos) e colofão institucional limpo.
- **Telas auditadas para elevação:** `Shell global`, `Landing` (`/` visitante), `Início` (`/` autenticado), `Banco de questões` (`/questoes`), `Provas completas` (`/provas`) e `Biblioteca` (`/biblioteca`).

### Medições objetivas no DOM (estado atual na `main` `71bf0d4`)

| Tela | Viewport | H1 computado | Altura doc | Tamanhos de fonte distintos | Raios distintos | Sombras distintas | Overflow X |
| --- | :---: | --- | ---: | ---: | ---: | ---: | :---: |
| `Landing` (`/`) | 1440 / 390 | `Figtree 117.8px / 54.4px w760` | 4.958 / 6.769 px | **12** / **12** | **8** / **8** | 3 / 3 | não |
| `Início` (`/` conta) | 1440 / 390 | `Source Serif 4` (em caixa azul) | 1.826 / 2.470 px | — | — | — | não |
| `Banco` (`/questoes`) | 1440 / 390 | `Source Serif 4 38px / 28px w560` | 1.716 / 2.598 px | 7 / 7 | 4 / 4 | 0 / 0 | não |
| `Provas` (`/provas`) | 1440 / 390 | `Source Serif 4 38px / 28px w560` | 1.281 / 1.976 px | 8 / 7 | 2 / 2 | 0 / 0 | não |
| `Biblioteca` (`/biblioteca`) | 1440 / 390 | `Source Serif 4 38px / 28px w560` | 2.556 / 3.752 px | **9** / 8 | 3 / 5 | 0 / 0 | não |
| `Gabarito` (`/gabarito-2026`) | 1440 / 390 | `Source Serif 4 52px / 32.8px w560` | 5.542 / 7.629 px | 10 / 11 | 5 / 5 | 3 / 3 | não |

*(Referência `taste-design-system` §3: páginas com > 5 tamanhos de fonte distintos ou > 3–4 raios perdem hierarquia perceptiva e acumulam "sotaques" visuais conflitantes.)*

---

## 2. Autópsia do Design System e do Monólito `apps/web/src/styles.css`

Inspeção estática direta em `apps/web/src/styles.css`:

| Indicador | Valor medido | Meta pós-refatoração |
| --- | ---: | ---: |
| Tamanho bruto / linhas | **113.177 bytes (4.653 linhas)** | **~40 KB (~1.500 linhas)** |
| Peso no bundle inicial (`ng build`) | `94,34 kB` (~19,5% do total inicial de `483,58 kB`) | `~35 kB` (**−55 a −60 kB** no carregamento inicial) |
| Variáveis CSS em `:root` | 105 (sem fronteira clara entre primitivo e semântico) | 3 camadas explícitas (primitivo → semântico → componente) |
| Literais `#hex` fora de tokens | 32 | 0 fora do bloco de tokens primitivos |
| Literais `rgb()`/`rgba()` crus | 5 | 0 (usar `color-mix()` ou OKLCH com alfa) |
| Uso de `oklch()` em `styles.css` | **0** (só `app-shell.css` usa OKLCH hoje) | Paleta de lombadas e neutros em OKLCH |
| Regras `@media` globais | 35 | Centralizadas por componente + breakpoints canônicos |
| Uso de `!important` | 3 | 0 |

### Por que `styles.css` inflou até 4.653 linhas (e como enxugar sem risco)
Mais de **60% do arquivo global** são regras exclusivas de componentes que já possuem carregamento adiado (`@defer`) e arquivos `.css` próprios:

- `AccountComponent` (`L1206–2027`, ~820 linhas) → migrar para `account.component.css`;
- `LandingComponent` (`L2791–3117` + `L3649–4072`, ~750 linhas) → migrar para `landing.component.css`;
- `HomeComponent` (`L2380–2790`, ~410 linhas) → migrar para `home.component.css`;
- `ExamComponent` (`L3294–3648`, ~355 linhas) → migrar para `exam.component.css`;
- `AdminComponent` / `CurationComponent` / `LessonsComponent` (`L4073–4259` + blocos legados de Aulas/Turmas) → migrar para os `.css` dos respectivos componentes e podar seletores mortos de Aulas desativadas;
- **Defeito real de isolamento:** seletores globais de elemento como `header { position: sticky; display: flex; ... }` em `styles.css` vazam para qualquer `<header>` semântico dentro de componentes filhos (como ocorreu durante o PR #77 em `TrackDossierComponent`). Qualificar o cabeçalho da aplicação como `header.app-header` elimina o vazamento permanentemente.

### Arquitetura de Tokens em 3 Camadas (OKLCH + Lombada Multiexame)
Preservando integralmente a paleta "Caderno" definida em `DESIGN-QUALITY.md §5`:

1. **Primitivos (valores puros):**
   - Papel: `--paper-50: #ffffff`, `--paper-100: #f4f3ef`, `--paper-200: #ebe9e2`, `--paper-300: #dddad0`.
   - Tinta: `--ink-950: #151e2f`, `--ink-700: #3d485c`, `--ink-500: #636d80`.
   - Escala de espaçamento estrita (`4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 px`), 3 raios máximos (`--radius-sm: 4px`, `--radius-md: 8px`, `--radius-lg: 12px` — banir mistura de `6/10/14/16/20/999px` na mesma página), 2 níveis reais de elevação (`flat` com fio `1px` para a maioria da UI; `floating` apenas para popovers/modais).
2. **Semânticos (papel + significado + lombada por exame):**
   - `--color-exam-spine` no host `app-root[data-exam]`, sempre com contraste conferido **≥ 6:1 sobre `#f4f3ef` e `#ffffff`**:
     - `enade` (Computação / padrão): `oklch(0.45 0.16 252)` (azul-caneta — contraste `7,28:1`)
     - `poscomp`: `oklch(0.46 0.12 192)` (petróleo editorial — contraste `6,36:1`)
     - `pnd`: `oklch(0.44 0.12 155)` (verde-caderno — contraste `7,01:1`)
     - `enade-saude` *(pronto para ENADE 2027)*: `oklch(0.44 0.11 174)` (verde-clínico profundo — ≥ `6,5:1`)
     - `concursos` *(futuro)*: `oklch(0.46 0.12 52)` (âmbar-tinta escuro — ≥ `6,2:1`)
3. **Componentes (consumidos apenas nos `.css` encapsulados):** `--masthead-rule`, `--ledger-row-gap`, `--toolbar-height`, `--chip-bg`.

---

## 3. Auditoria Tela a Tela e Especificação do Redesenho

### 3.1. Shell Global e Cabeçalho (`app.component.html`, `app-shell.css`, `track-selector`)

- **P1 — Contraste quebrado do seletor de trilhas na Landing (`landing-1440-fold`, `landing-390-fold`):** sobre o cabeçalho azul-marinho `#102a63` da Landing, `.track-trigger` renderiza uma pílula branca opaca (`#ffffff`) que grita visualmente ao lado dos botões transparentes `Entrar` / `Criar conta`.
  - *Correção:* ou unificar a Landing em papel claro `#f4f3ef` (recomendado na §3.2 abaixo, resolvendo na raiz), ou adicionar regra contextual `:host(.landing-mode) .track-trigger` em superfície translúcida escura (`color-mix(in srgb, #ffffff 10%, transparent)`, borda `1px solid rgba(255,255,255,0.22)`, texto `#ffffff`).
- **P1 — Marca do cabeçalho presa a "Preparação ENADE · CIÊNCIA DA COMPUTAÇÃO":** mesmo ao selecionar **POSCOMP** no seletor de trilha, o logotipo à esquerda continua imprimindo `Preparação ENADE / CIÊNCIA DA COMPUTAÇÃO`.
  - *Correção:* desacoplar a marca da família ativa — exibir o nome da marca (`CadernoCC` durante a Fase 1, evoluindo para a marca guarda-chuva no ENADE 2027) e deixar o **seletor de trilha** assumir 100% do papel de indicar qual exame/curso está aberto, evitando redundância ("Preparação ENADE" + "ENADE Computação" lado a lado!).
- **P2 — Atalhos de teclado de produto editorial (Linear / Readwise):** adicionar camada global enxuta e não-intrusiva (desativada quando foco está em `input`/`textarea`/`select`): `/` foca busca no Banco, `g` + `q/p/b/c` navega seções principais, `A–E` seleciona alternativa na resolução e `?` abre legenda discreta de atalhos.

**Veredito (Shell):** eliminar a duplicação "Preparação ENADE" + seletor de trilha no cabeçalho é a mudança única de maior ganho de clareza para a identidade multiexame.

---

### 3.2. Landing Pública (`/` visitante — `landing.component.*`)

- **P1 — Crise de identidade entre Landing e o resto do aplicativo (`landing-1440-fold`, `landing-390-fold`):** a Landing abre com fundo azul-marinho saturado, H1 sans-serif gigantesco (`Figtree 117,8 px w760`) com `"ENADE"` em amarelo brilhante, 12 tamanhos de fonte, 8 raios de borda e **4.958 px** de altura desktop (**6.769 px** no celular!). É visualmente outro produto quando comparado à sofisticação editorial em papel quente e `Source Serif 4` de `/gabarito-2026` e `/poscomp`.
- **P1 — Texto desatualizado para o produto multiexame:** afirma *"Preparação ENADE"* e *"Questões das provas de 2005 a 2021"* — ignorando o Gabarito 2026 já publicado e o POSCOMP em entrada.
- **P1 — Ilustração à direita degrada para 3 folhas cinzas vazias (`landing-1440-fold`):** sem dados carregados ou em carregamento lento, os 3 cartões inclinados parecem wireframes quebrados.
- **P2 — Selo do Dudu no banner do Gabarito 2026:** o recorte branco do carimbo sob o mascote cria um retângulo claro destoante sobre o cartão azul-escuro.

#### Especificação "Caderno Editorial" para a Landing
1. **Capa em papel quente `#f4f3ef` (Stripe Press × Readwise Reader), não mais bloco azul-marinho SaaS:**
   - **Faixa de masthead no topo (`2px` topo / `1px` base em `#151e2f`):** à esquerda `ACERVO ABERTO · PROVAS OFICIAIS DO BRASIL`, à direita `GRATUITO · SEM ANÚNCIOS · SEM VÍNCULO COM INEP/SBC`.
   - **Grid editorial assimétrico (`7fr / 5fr` em desktop, pilha limpa em mobile):**
     - **Coluna esquerda:** H1 em `Source Serif 4` (`clamp(2.4rem, 4.4vw, 3.75rem)`, linha `1.04`, peso `560`, ≤ 10 palavras): *"Provas oficiais para estudar sem ruído."* Subtítulo curto (2 linhas max) explicando recorte original do PDF, gabarito definitivo e revisão por área. **1 CTA primário sólido** (`Começar a estudar →`) + **1 CTA secundário em fio** (`Conferir Gabarito ENADE 2026`).
     - **Coluna direita:** **1 espécime vivo e real de questão oficial** em folha branca com fio `1px` e lombada `--color-exam-spine` (mini-enunciado real + 4/5 alternativas clicáveis + feedback imediato de gabarito — prova de valor em 5 segundos sem 3 folhas cinzas genéricas!).
2. **Faixa de trilhas reais logo abaixo da dobra (hairline ledger horizontal, zero caixas empilhadas):** exibe as trilhas ativas vindas de `GET /api/tracks` (`ENADE Computação`, `POSCOMP`, `PND Computação`, com contagem real de questões oficiais e acesso direto ao dossiê `/enade/computacao` ou `/poscomp`).
3. **Enxugar o comprimento total pela metade (`4.958 px` → `~2.200–2.500 px` desktop):** manter apenas 3 seções de valor real (Capa + Espécime → Trilhas disponíveis → Como o caderno funciona em 3 colunas com fios verticais + Colofão de transparência). Máximo de **5 tamanhos de fonte** e **3 raios**.

**Veredito (Landing):** trazer a capa da Landing para papel quente `#f4f3ef` com `Source Serif 4` e espécime real de questão elimina a fratura de marca e posiciona o produto imediatamente como referência editorial nacional.

---

### 3.3. Início Autenticado (`/` conta — `home.component.*`)

- **P1 — Três faixas empilhadas empurram a ação principal para o fundo da dobra (`home-auth-1440-fold`, `home-auth-390-fold`):** (1) cartão azul-marinho `Boa noite. Bons estudos para o próximo ENADE.`, (2) banner branco de largura total `EXTRAOFICIAL · Gabarito do ENADE 2026 disponível` com Dudu, (3) parágrafo solto indentado ~80 px à esquerda (`A prova passou...`, espaço órfão de mascote). Resultado: `"Para você estudar"` só começa em `y = 580 px` no desktop e fica **totalmente abaixo da dobra** em `390 px`!
- **P1 — Copy e cartão lateral presos ao ENADE 2026 (`29 NOV · A prova de 2026`):** após 29/11/2026 ou ao alternar a trilha ativa para `POSCOMP`, a saudação e o cartão lateral continuam falando de `"próximo ENADE"` e `"29 NOV"`.
- **P2 — Assimetria visual da coluna lateral (`Meta de hoje`):** cartão branco com muito ar vazio embaixo do link `Ver conquistas →`.

#### Especificação "Caderno Editorial" para o Início
1. **Substituir o bloco azul-marinho + 2 faixas avulsas por um Masthead Editorial compacto (`height ~120 px`, −220 px vs atual):**
   - Linha superior com fio `2px` (`#151e2f`) + data (`QUARTA, 2 DE DEZEMBRO`) e nome da trilha ativa marcada pela lombada `--color-exam-spine` (`ENADE Computação` ou `POSCOMP`).
   - H1 em `Source Serif 4` (`clamp(1.75rem, 2.6vw, 2.35rem)`): saudação curta + contexto real da trilha (`Boa noite, Marina.`) alinhada à direita com **uma única barra compacta de ritmo de hoje** (`4 / 10 questões · 3 dias`) — integrando a antiga caixa lateral `Meta de hoje` sem desperdiçar um cartão inteiro!
   - Aviso de Gabarito 2026 (exibido **apenas** quando a trilha ativa for `enade-computacao`) vira uma **faixa fina de 1 linha (`44 px`)** com carimbo `[ EXTRAOFICIAL ]` e link direto, sem empurrar o estudo para fora da tela.
2. **Ação principal imediatamente no topo (`y ≈ 210 px` desktop / `y ≈ 230 px` mobile):**
   - Bloco **"Continuar agora"** (retomar prova pausada / revisar erros prontos / próxima questão não respondida da área prioritária) em lista de fios `1px` estilo *Readwise Reader*.
   - Ao lado (em desktop `8fr / 4fr`): **Panorama real por área da trilha ativa** (barras finas `4px` em `--color-exam-spine` com `acertos/total` explícitos, zero radar fictício, link direto para filtrar o banco).

**Veredito (Início):** trocar o banner azul-marinho + dupla faixa de aviso por um masthead editorial compacto devolve o foco ao que importa — o aluno entra e clica na próxima questão sem rolar a página.

---

### 3.4. Banco de Questões (`/questoes` — `app.component.html`, `main.ts`)

- **P1 — Barra de filtros consome ~310 px no desktop e ~580 px no mobile (`catalog-1440-fold`, `catalog-390-fold`):** em um celular `390×844`, os 3 campos empilhados + `+ Mais filtros` + botão `Filtrar` deixam apenas a borda superior da Questão 01 visível!
- **P2 — Metadados sem hierarquia e estado duplicado em cada linha:** `Algoritmos · Oficial · Inep · 2021 · Bacharelado · Q14` mistura 6 atributos com o mesmo peso visual; abaixo do título aparece `✓ Resposta salva · você pode revisar` seguido do botão `Revisar →` dizendo a mesma coisa.
- **P2 — Contador de progresso solto no canto superior direito (`68 de 366 questões desta seleção com resposta salva`):** sem fio de progresso nem alinhamento tabular forte.

#### Especificação "Caderno Editorial" para o Banco
1. **Toolbar única estilo Linear (desktop `height ~56 px`, mobile `~104 px`):**
   - Desktop: `[ 🔍 Buscar questão (/) — flex: 2 ] [ Área ▾ ] [ Origem ▾ ] [ Filtros ▾ ]` em uma única linha com altura uniforme `42 px`, aplicando filtro automaticamente ao trocar select e com debounce (`250 ms`) na busca (sem precisar de uma linha inteira só para o botão `Filtrar`!).
   - Mobile (`≤ 768 px`): barra de busca + botão compacto `Filtros (N)` que abre gaveta/popover nativo com Área, Origem, Ano e Assunto — **liberando +380 px na primeira dobra do celular** (3 a 4 questões visíveis de cara!).
   - Filtros ativos aparecem como chips discretos removíveis (`Área: Algoritmos ×`) logo abaixo da toolbar.
2. **Lista em livro-razão editorial (hairline ledger):**
   - Cabeçalho fino acima da lista com progresso tabular (`68 / 366 respondidas` + barra hairline `2px` em `--color-exam-spine`) e paginação concisa (`1–20 de 366`).
   - Cada linha: índice mono tabular (`01`) à esquerda; **tag curta de Área** + metadado compacto (`ENADE 2021 · Q14 · Bacharelado` — ocultando o óbvio `Oficial · Inep` quando o filtro já é oficial, exibindo carimbo explícito apenas para `IA` ou `Autoral`!); título em `Figtree 600 16px` (`#151e2f`); indicador visual discreto de status à direita (`Respondida` em verde discreto / `Revisar →` ou `Resolver →`) — sem parágrafo redundante embaixo de todo título.

**Veredito (Banco):** condensar os 3 andares de filtro em uma toolbar única e reativa transforma o Banco no celular e no desktop sem perder nenhum filtro existente.

---

### 3.5. Provas Completas (`/provas` — `exam.component.*`)

- **P1 — Grade de cartões quadrados para edições (`provas-pop-1440-fold`, `exam.component.html:338`):** réplica do padrão de cards de SaaS que desperdiça área útil, limita a exibição de metadados (modalidade, número de discursivas, duração, último resultado, link do PDF oficial) e escala mal quando o POSCOMP trouxer 5–25 edições!
- **P1 — Rótulo fixo de Inep em `exam.component.html:347`:** `title="Anuladas pelo Inep ou ainda não publicadas aqui"` aparece mesmo em edições do POSCOMP (SBC).
- **P2 — Mensagem de erro crua exposta em falha de endpoint (`provas-1440-fold`):** se `/api/formats/enade-2026` falhar, a tela imprime `"Not found"` em inglês (violação direta de `taste-ux-copy` §4: erro deve explicar o quê, por quê e o próximo passo em português).

#### Especificação "Caderno Editorial" para Provas Completas
1. **Cabeçalho editorial com masthead fino** (`Provas completas` + subtítulo em 1 linha + nota discreta de pausa/salvamento automático).
2. **Destaque superior contextual (`Simulado no formato ENADE 2026`):** exibido **somente** quando a trilha ativa suportar formato 2026 (já filtrado no PR #77), estilizado como faixa editorial em papel branco com fio esquerdo `3px` em `--color-exam-spine` e 3 colunas tabulares (`15 FG` · `30 Específicas + 1 Discursiva` · `4 h com pausa`).
3. **Livro-razão de edições oficiais (substituindo `.edition-grid` de cartões quadrados):**
   - Filtro inline de modalidade (`Todas | Bacharelado | Licenciatura | CST | Pós-graduação`) exibido apenas quando houver > 1 modalidade.
   - Lista de linhas separadas por fio `1px` (inspirada no ledger de `TrackDossierComponent`):
     - **Coluna 1 (Exame & Ano):** `2024` em `Source Serif 4 24px tabular-nums` + etiqueta da família/modalidade (`POSCOMP · Pós-graduação` ou `ENADE · Bacharelado`).
     - **Coluna 2 (Composição):** `68 objetivas · 4 h` (e discursivas / itens anulados com crédito dinâmico da família, nunca `"Inep"` fixo!).
     - **Coluna 3 (Histórico do aluno):** `Última: 24/35 (12 nov)` com link `Ver resultado` ou `Ainda não feita`.
     - **Coluna 4 (Ação):** botão único `Iniciar prova` / `Refazer`.
   - Em mobile (`≤ 768 px`), cada linha empilha em bloco limpo com fio inferior, zero rolagem horizontal.

**Veredito (Provas):** trocar a grade de cartões quadrados por um livro-razão editorial resolve simultaneamente a sofisticação visual e a escalabilidade para 25 edições do POSCOMP e futuros cursos do ENADE 2027.

---

### 3.6. Biblioteca (`/biblioteca` — `library.component.*`)

- **P1 — 450 px de cabeçalho e texto introdutório antes de qualquer item clicável (`biblioteca-pop-1440-fold`):** Dudu isolado acima do `<h1>`, 3 parágrafos explicativos empilhados, `<h2>` sans-serif pesado competindo com o `<h1>` serifado e 2 ilustrações gigantes (`CAPA-ALG` / `CAPA-SO`) cujos títulos e botões ficam **cortados abaixo da dobra de 900 px**!
- **P1 — Cartões tracejados `"EM BREVE"` no rodapé (`biblioteca-1440-fold`):** duas caixas grandes com borda pontilhada e mascote operário anunciando *"Materiais por área"* e *"Plano até a prova"* (violação de `taste-design-review` §3.8 — elemento sem tarefa real dilui a credibilidade do produto).
- **P2 — Texto preso a `"provas de 2005 a 2021"`** e sem sinalização clara de que o Núcleo atual é de Computação (reaproveitável no ENADE e no POSCOMP, mas distinto de futuros cursos como Enfermagem).

#### Especificação "Caderno Editorial" para a Biblioteca
1. **Cabeçalho enxuto (`height ~96 px`):** `<h1>Biblioteca</h1>` em `Source Serif 4` com 1 frase concisa de subtítulo e Dudu pequeno (`56 px`, opcional/ocultável) alinhado **à direita** na mesma faixa (como em `/gabarito-2026`), nunca sozinho acima do título!
2. **Seção 1 — Lições completas (díptico editorial horizontal, `height ≤ 156 px`):**
   - As ilustrações (`CAPA-ALG.webp`, `CAPA-SO.webp`) ficam em miniatura nítida à esquerda (`120×120 px`) ao lado de metadados mono (`13 LIÇÕES · 15,1% DO ENADE`), título em `Source Serif 4 20px` e link direto `Ler lições →`. Assim **as duas séries de lições + o topo do índice de áreas cabem integralmente acima da dobra de 900 px**!
3. **Seção 2 — Índice do Núcleo por área (hairline ledger de 2 colunas em desktop, 1 em mobile):**
   - Elimina o `<h2>` sans-serif gigante; usa subtítulo editorial em `Source Serif 4 22px` + linha única de legenda.
   - Cada área mostra nome, selo discreto `Prioridade` (quando `startHere`), peso histórico tabular (`15,1% · 6/6 provas`) e medidor hairline de confiança (`0–100`) — limpo, escaneável e denso na medida certa.
4. **Seção 3 — Fichas de uma página:** lista tabular enxuta por área e título (2 colunas em desktop, 1 em mobile) com seta `→`.
5. **Remover integralmente a seção tracejada `"Em breve"`** (materiais/plano entram no produto apenas quando entregarem valor real).

**Veredito (Biblioteca):** compactar o cabeçalho + os cards de lições e remover os cartões tracejados `"Em breve"` reduz em ~350 px o desperdício vertical e faz a Biblioteca parecer uma publicação acadêmica de referência.

---

## 4. Plano de Execução Incremental (5 PRs Atômicos, Pós-PR #75 e Pós-Revisão do #77)

Para manter cada PR pequeno, revisável por humanos (`CQ-2` / `ENGINEERING-AND-DELIVERY.md §1.3`) e sem regressões nos 132 testes E2E:

| Ordem | PR / ID | Escopo exato | Critério de aceite objetivo |
| :---: | --- | --- | --- |
| 1 | **`DESIGN-1`** | **Fundação CSS e Shell:** qualificar `header.app-header` em `styles.css`, extrair CSS de `Account`, `Admin`, `Curation` e código morto de Aulas para seus `.css` encapsulados, consolidar tokens em 3 camadas OKLCH, corrigir `.track-trigger` em `landing-mode` e marca desacoplada no topo. | `styles.css` cai de `113 KB` para `< 70 KB`; 0 literais hex em componentes alterados; 0 overflow em `320–1440 px`. |
| 2 | **`DESIGN-2`** | **Landing Editorial (`/`):** reescrever `landing.component.{html,css}` no padrão papel quente + `Source Serif 4` + espécime vivo de questão + faixa dinâmica de `GET /api/tracks`, migrando o CSS de Landing fora de `styles.css`. | Altura desktop `≤ 2.800 px`; `≤ 5` tamanhos de fonte; `styles.css` `< 55 KB`; E2E `landing.spec.ts` atualizado e verde. |
| 3 | **`DESIGN-3`** | **Início Editorial (`/` conta):** masthead compacto com `--color-exam-spine`, meta diária integrada, aviso de gabarito em 1 linha condicional à trilha e próxima ação no topo da dobra; extrair CSS de `Home` de `styles.css`. | `"Para você estudar"` visível acima da dobra em `1440×900` e `390×844`; zero copy hardcoded de ENADE 2026 em trilha POSCOMP. |
| 4 | **`DESIGN-4`** | **Banco (`/questoes`) + Provas (`/provas`):** toolbar única reativa com gaveta de filtros no mobile; ledger editorial para lista de questões e para edições em `/provas` (removendo cards quadrados, erro `"Not found"` cru e `"Inep"` fixo); extrair CSS de `Exam` de `styles.css`. | Pelo menos 3 questões acima da dobra em `390×844`; `styles.css` `~40 KB`; 100% teclado e WCAG AA verificados. |
| 5 | **`DESIGN-5`** | **Biblioteca (`/biblioteca`) + Atalhos de Teclado:** masthead compacto, díptico horizontal para séries de lições, remoção da seção `"Em breve"`, e camada de atalhos rápidos (`/`, `A–E`, `?`). | Lições + início da lista de áreas visíveis acima de `900 px`; captura comparativa antes/depois em 5 larguras + CI 100% verde. |
