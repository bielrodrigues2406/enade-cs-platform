# ADR 024 — Mapa da página e Mesa de prova

Status: **protótipo** (23/12/2026), na branch `claude/mesa-de-prova`. Não está na `main` nem em produção. Se aprovada, substitui a medida por pixels da [ADR-022](ADR-022-recomposed-crop.md). Não altera a regra de fonte da [ADR-010](ADR-010-agent-review-and-question-images.md): o recorte oficial continua sendo a questão.

## Contexto

- A tela da questão tem hoje quatro modos de desenhar o mesmo conteúdo: o recorte original, o recorte recomposto por pixels, a lista de alternativas e a tela de correção. Cada mudança de leitura passa por todos.
- `crop-lines.ts` e `crop-layout.ts` adivinham parágrafo, figura e alternativa pela tinta. Quando erram, o estudante vê o erro: foi o caso do eixo girado da Q27 de 2021.
- O PDF oficial já informa a posição de cada palavra, a fonte e a bolinha A–E. O extrator usa isso para recortar e depois descarta.

## Decisão

### 1. Um mapa por recorte, tirado do PDF

`scripts/build-page-maps.mjs` grava `data/page-maps/<documento>.json`. O mapa só tem posições, em pixels do recorte: não há texto, e nada nele é lido, transcrito ou corrigido.

| Campo | Significado |
| --- | --- |
| `crop`, `width`, `height` | SHA-256 e medidas do recorte que o mapa descreve |
| `xHeight` | Altura da minúscula do texto corrido |
| `blocks[].kind` | `heading` (número da questão), `text` ou `figure` |
| `blocks[].option` | Letra da alternativa a que o bloco pertence |
| `blocks[].letter` | Onde está a letra impressa, quando a alternativa inteira é uma figura (fração, diagrama, código) |
| `blocks[].words` | `[esquerda, topo, direita, pé, linha de base, espaço até a próxima]` |

- **Vínculo pelo hash.** Recorte trocado fica sem mapa e a questão volta à tela anterior. Não há mapa desatualizado.
- **Tudo ou nada.** `page-map.ts` recusa o mapa inteiro se uma medida estiver fora do recorte.
- **Letras com prova.** `option` só é gravado se as cinco letras aparecem uma vez, em ordem, e formam uma coluna. A folha é cortada no branco acima de cada letra, e cada faixa é lida sozinha: uma fração não se junta à da alternativa vizinha. A alternativa que subiria muito mais que as outras é cortada junto à letra, porque o branco maior está no meio da anterior.
- **Só a questão.** O fio entre as colunas, o rodapé e a "Área livre" que o recorte pegou ficam fora do mapa.
- **Mesmo acesso do recorte.** `GET /api/page-maps/<hash>.json` segue a permissão e o cache da imagem que descreve.

### 2. Um desenho, dois fornecedores

`page-layout.ts` define parágrafos e figuras. O mapa (`page-map.ts`) e a medida por pixels (`crop-layout.ts`) entregam esse mesmo formato, e só `app-printed-blocks` desenha. Retirar a adivinhação é apagar um fornecedor, sem tocar na tela.

### 3. A questão acontece na folha

`app-exam-paper` cobre a questão antes e depois da resposta. Só o leitor de estudo a usa; o simulado continua como está.

| Situação | O que aparece |
| --- | --- |
| Letra legível na largura disponível | A folha como impressa |
| Tela estreita | As mesmas palavras impressas, recompostas |
| A–E não localizadas | A folha e, abaixo dela, um cartão com as cinco letras e as mesmas ações |
| Sem mapa, mapa recusado ou imagem que não carrega | A tela anterior, completa |

As duas primeiras linhas usam os mesmos componentes; o cartão troca só o desenho da letra. A última existe até o acervo ter mapa.

### 4. Notas por alternativa são amostra

"Por que a B engana" existe em cinco questões de 2021, escritas por IA e sem conferência. Três travas as mantêm fora do ar: `OPTION_NOTES_SAMPLE=1` é obrigatória, `NODE_ENV=production` as desliga e `.dockerignore` exclui a pasta. Elas só saem da API com a resposta. A versão definitiva precisa do processo editorial da ADR-010.

## Módulos

| Arquivo | Responsabilidade |
| --- | --- |
| `scripts/lib/page-map.mjs` | Conduz a leitura da questão, página por página |
| `scripts/lib/page-map-ink.mjs`, `page-map-words.mjs` | Tinta do recorte e palavras do PDF ajustadas a ela |
| `scripts/lib/page-map-options.mjs` | Corta a folha nas alternativas |
| `scripts/lib/page-map-drawings.mjs` | Separa o rodapé, os gráficos, as tabelas e os rótulos deles |
| `scripts/lib/page-map-lines.mjs`, `page-map-blocks.mjs` | Palavras viram linhas; linhas e desenhos viram parágrafos e figuras |
| `apps/api/src/page-maps.ts` | Lê os mapas e dá o endereço de cada um |
| `apps/web/src/page-map.ts`, `page-map.service.ts` | Validam e buscam o mapa |
| `apps/web/src/exam-paper.ts` | Corta a folha em tiras: enunciado e alternativas |
| `apps/web/src/exam-paper.component.*` | Estado da folha: marca, riscos e notas abertas |
| `paper-option`, `pen-mark`, `option-note`, `printed-blocks` | Uma alternativa, a caneta, a nota e o desenho |

## O que sai, e quando

| Hoje | Sai quando |
| --- | --- |
| `crop-lines.ts`, `crop-layout.ts`, `crop-layout.service.ts` | Todo recorte publicado tiver mapa e o simulado usar a folha |
| Lista de alternativas e modo de eliminação das questões em imagem | Idem |
| Comparação da correção em `correction.component` para questões em imagem | Idem |

Ficam dois modos: a folha, para a prova oficial, e o texto, para questões sem recorte (as geradas). "Ler em texto" continua como transcrição para leitor de tela, busca e cópia.

## Cobertura medida

O gerador rodou sobre as 14 provas do ENADE com recorte no repositório, numa cópia de trabalho. Estão versionados o mapa de 2021 Bacharelado, o da Q9 de 2017 (cartão) e os da Q24 e Q27 de 2014 (alternativa em figura).

| Prova | Questões | Sem A–E |
| --- | ---: | ---: |
| 2021 (Bacharelado, Licenciatura, SI, ADS, Redes e GTI) | 149 | 0 |
| 2023 Engenharia de Computação | 29 | 0 |
| 2017 (Bacharelado e Licenciatura) | 49 | 1 |
| 2014 (Bacharelado e Licenciatura) | 52 | 0 |
| 2011 | 34 | 2 |
| 2008 | 35 | 8 |
| 2005 | 35 | 5 |
| **Total** | **383** | **16 (4%)** |

Eram 50 (13%) antes do corte por alternativa. Nas 16 que restam as letras estão lado a lado, em linha, em duas colunas ou ao lado de um gráfico: não há uma faixa da folha para cada uma, e elas continuam no cartão.

## Limites

- **POSCOMP:** as letras seguem outro padrão de impressão, que o gerador ainda não reconhece. As questões usariam o cartão até haver suporte.
- **PDF sem camada de texto legível** (parte de 2017): as palavras são separadas pelo branco entre as letras. Funciona, mas a linha de base é estimada.
- **Conferência visual:** foram conferidas em folhas de contato as 33 questões de 2021 Bacharelado, as 34 que passaram a ter A–E e parte das que mudaram com isso. O restante das outras provas tem só a contagem automática e precisa da mesma conferência antes de receber mapa.
