# Mascote: Dudu, o pato de borracha

Decidido com Gabriel em 01/11/2026. Leia isto antes de colocar o mascote em qualquer tela.

## 1. Por que um pato

*Rubber duck debugging*: o programador explica o problema a um pato de borracha e,
ao explicar, entende. A plataforma inteira se apoia nisso (tentar lembrar e explicar em vez
de reler). O traço próprio dele é o **lápis azul-marinho atrás do lado direito da cabeça**;
sem o lápis, é um pato de borracha qualquer.

Descartados: coruja (é o mascote do Duolingo), tatu-bola (lembra o Fuleco, da Copa de 2014),
polvo (lembra o Octocat do GitHub e não conta uma história da plataforma).

Nome: **Dudu**. Alternativa: "Bit".

## 2. Arquivos

| Onde | O quê |
| --- | --- |
| `design/mascot/turnaround.jpg` | vistas de frente, 3/4, lado e costas (referência de forma; a fileira apagada no alto é defeito da geração) |
| `design/mascot/poses-sheet.jpg` | folha original das 14 poses, gerada no Gemini |
| `apps/web/public/mascot/<pose>.webp` | 17 poses em alta (versão 2, 07/11/2026), fundo transparente real, 480 px de altura, 24 a 34 kB cada; geradas uma a uma no GPT Image |
| `scripts/prepare-dudu.py` | gera poses, camadas e repouso a partir dos 24 PNGs originais (fora do Git; SHA-256 em `design/mascot/v2/provenance.json`) |
| `scripts/crop-mascot.py` | recorte da folha antiga (versão 1, histórico) |
| `design/mascot/scene-wide.jpg`, `scene-mobile.jpg` → `apps/web/public/mascot/scene-*.webp` | cena da página pública (seção "Explique para o pato") |
| `design/mascot/icon-navy-head.jpg` → `apps/web/public/icons/` | favicon 32/48, apple-touch-icon 180, ícones 192/512 do `manifest.webmanifest` |
| `design/mascot/icons-three-backgrounds.jpg` | ícones alternativos (papel e azul), ainda sem uso |
| `design/mascot/poses-magenta-lowres.jpg` | folha com fundo magenta para recorte limpo, **mas é captura de tela (1179 px, ~110 px por pose)**: baixa demais. Pedir a Gabriel o arquivo original em alta e recortar por chroma key |
| `apps/web/src/mascot.component.*` | `<app-mascot pose="…" [size]="96" motion="pop|greet|celebrate|listen|bob|none" [decorative]="true">` |
| `apps/web/src/dudu-figure.component.*` | montagem articulada (pés, tronco, asas, cabeça, três olhos), carregada sob demanda nas quatro poses sem acessórios |
| `design/mascot/articulated/` | camadas da versão 1 (histórico); a versão 2 tem só a proveniência em `design/mascot/v2/` |
| `apps/web/public/mascot/articulated/` | nove camadas de 384×512 (~50 kB no total) e `rest-open`/`rest-happy`, o repouso já montado |
| `apps/web/src/mascot.service.ts` | preferência "mostrar o mascote" (conta no servidor; visitante neste navegador) |

Poses: `acenando`, `comemorando`, `sequencia` (chama), `medalha`, `ouvindo`, `contente`,
`lupa`, `relogio`, `cartoes`, `dormindo`, `lendo` (óculos), `em-obras` (capacete),
`boiando`, `bug` (besourinho na cabeça). Textos alternativos em `MASCOT_ALT`.

Poses novas (07/11): `novidade` (caderno aberto), `plano` (calendário) e `forca` (joinha, no
resultado abaixo de 40%).

Poses do gabarito (30/11, [DUDU-REQUESTS §4](DUDU-REQUESTS.md), procedência em `design/mascot/v3/`):
`gabarito` (caneta vermelha na folha de respostas, capa do gabarito), `carimbo` (chamada do
gabarito na página inicial e no painel), `cadernos` (aba de caderno ainda sem fotos),
`prova-entregue` (painel nas duas semanas depois da prova) e `grafico` (seção "Quanto caiu de
cada área"). Desde a versão 2 as poses têm transparência real e funcionam também
sobre fundo escuro.

## 3. Regras

0. **O trabalho dele é a revisão** (22/12/2026): no início, só aparece quando há erro para refazer. Sem isso, não ocupa a tela com frase genérica.
1. Aparece em **momentos**: comemorar, telas vazias, carregar, erro, resumo. Nunca no meio
   da resolução sem a pessoa pedir.
2. **Nunca dá dica da resposta.** Nada que reaja à alternativa antes do gabarito.
3. Nunca bloqueia nada e nunca é o único portador de uma informação (o texto ao lado diz tudo;
   por isso `decorative` é o padrão).
4. Fala pouco: frases curtas, sem infantilizar e sem excesso de exclamações. Voz: um colega
   calmo que já fez a prova.
5. Pode ser desligado (`MascotService.set(false)`); respeita "reduzir movimento".
6. Só nas telas de estudante. Professor e administração continuam sóbrios.
7. Imagens sempre `loading="lazy"`; nada do mascote entra no pacote inicial (limite de 500 kB).

## 4. Onde cada pose entra

| Tela | Comportamento | Pose | Estado |
| --- | --- | --- | --- |
| Flashcards, fim da sessão | resumo da sessão | `cartoes` | **feito** |
| Flashcards, nada vencendo | "Nada vence hoje" | `dormindo` | **feito (MAS-2)** |
| Página pública | seção "Explique para o pato" antes do convite final; texto sobre a cena a partir de 1100 px, acima dela abaixo disso | cena | **feito** |
| Entrar / cadastro | aceno pequeno | `acenando` | **feito (MAS-2)** |
| Início | só quando há erro pronto para refazer, ao lado do botão "Refazer" (revisto em 22/12/2026) | `lupa` | **feito (DIR-3)** |
| Aviso de meta batida | trocar o anel do aviso pelo pato | `comemorando` | **feito (MAS-2)** |
| Sequência (Conquistas) | ao lado da chama | `sequencia` | **feito (MAS-2)** |
| Aviso de conquista | pato com a medalha | `medalha` | **feito (MAS-2)** |
| Depois de errar (estudo) | **"Explique para o pato"**: campo curto, salvo no caderno de erros (etapa 3) | `ouvindo` | **feito (MAS-2)** |
| Caderno de erros | vazio: "Nada para revisar hoje"; com revisões: lupa | `contente` / `lupa` | **feito (MAS-2)** |
| Treino cronometrado | **gestor de ritmo** (etapa 2) | `relogio` | **feito (MAS-2)** |
| Resultado do treino | reação por faixa de nota (<40, 40–69, ≥70) | `ouvindo` / `contente` / `comemorando` | **feito (MAS-2)** |
| Discursivas | "Explique como se fosse para o pato" acima da folha | `ouvindo` | **feito (MAS-2)** |
| Biblioteca | cabeçalho; cartões "Em breve" | `lendo` / `em-obras` | **feito (MAS-2)** |
| Carregando | `motion="bob"` | `boiando` | **feito (MAS-2)** |
| Erro / página não encontrada | sem drama | `bug` | **feito (MAS-2)** |
| Ícone do app / favicon | cabeça e lápis sobre `#0f285a`, `manifest.webmanifest` | ícone | **feito** |

## 5. Etapas implementadas e continuação

1. **Telas e preferência** (MAS-2, migration 028): as linhas "a fazer" que não dependem das etapas 2 e 3, e um
   interruptor "Mostrar o mascote" no Meu perfil (`MascotService`). A conta guarda a
   preferência no servidor. Visitantes têm um botão no rodapé e guardam a escolha no navegador.
2. **Gestor de ritmo** (só no navegador): no treino com cronômetro, quando a pessoa passa de
   6 min na mesma questão (1,5× o ritmo de 4 min), mostrar **uma vez por questão**, ao lado da
   folha, sem animação: "Está há 6 min nesta. Marcar para revisar e seguir?" com o botão
   "Marcar e seguir" (usa a marcação de revisão que já existe). Desligado por padrão na prova
   completa da edição (simula a prova real). Testar com relógio falso no Playwright.
3. **"Explique para o pato"** (MAS-2, migration 028): depois de errar no estudo, um campo opcional
   "Por que você marcou essa? Explique em uma frase." O texto fica no caderno de erros e
   volta na revisão espaçada. Base: autoexplicação e elaboração (Dunlosky et al., 2013).
4. **Depois**: "por que essa alternativa atrai", escrito na curadoria e mostrado **só depois**
   do gabarito; variação POSCOMP (óculos ou capelo) se o escopo crescer.

Ideias recusadas: marca-texto automático no enunciado (as questões são imagens; precisaria
transcrição e IA por questão) e alerta de pegadinha antes do gabarito (entrega a resposta).

## 6. Gerar mais imagens (Gemini)

Sempre anexar `design/mascot/turnaround.jpg` e começar com "Using the exact same duck
character from the attached image (… do not redesign it)". Terminar com o bloco:

```
STYLE LOCK: soft 3D clay/vinyl toy render, rounded chunky shapes, matte surface with subtle subsurface glow, soft studio key light from top-left, gentle contact shadow, no outlines, no text, no logos. Palette only: duck body warm yellow #F6C945 with lighter belly #FCE7A1, beak and feet orange #F08A2C, eyes deep navy #151E2F with one small white highlight, brand navy #0F285A, brand blue #1649AE, paper off-white #F4F3EF, accent amber #B77B29. Friendly, clever, calm — a study buddy for university Computer Science students, not a baby toy.
```

Ainda falta: a **folha de poses em alta resolução** com fundo magenta liso `#FF00FF`, sem
sombra (a recebida é captura de tela). As cenas e o ícone também vieram como captura
(1179 px de largura); se Gabriel tiver os originais, trocar pelos arquivos em alta.

Para recortar uma folha nova: ajuste `bounds` (colunas) e `bands` (faixas) em
`scripts/crop-mascot.py` e rode
`python3 scripts/crop-mascot.py design/mascot/<folha>.jpg apps/web/public/mascot/`.
Confira o resultado sobre fundo claro e escuro antes de commitar.

## 7. Acabamento e arte recebida em 02/11/2026

O pedido é um companheiro expressivo e com movimento breve: entrada nas comemorações,
boiar apenas durante carregamento, nenhuma animação no aviso de ritmo ou na resolução.
Todos respeitam `prefers-reduced-motion`. O interruptor esconde imagens do companheiro e
a cena pública; reflexões, textos e ações continuam disponíveis. Ícones do aplicativo
continuam sendo a marca. As telas administrativas/professor não ganham o mascote.

O aviso de conquista perdeu a faixa lateral colorida e os raios giratórios. Usa o papel,
a borda e a tipografia do caderno com uma entrada curta do Dudu. Evitar repetir grades,
etiquetas e decorações por hábito; cada composição deve servir à tarefa da tela.
Referência lida: [anti-slop](https://github.com/miqdadbadjuber/anti-slop), MIT, commit
`941b1532f9cc8ffde766bca5921d75257c9e5762`, somente como referência, sem instalar instruções.
Os links antiwebslop e do artigo da Anthropic ficaram inacessíveis pelo proxy nesta sessão;
não foram usados como se tivessem sido lidos.

Gabriel enviou duas tiras de sete poses, um ícone, uma cena vertical e outra horizontal.
A comparação visual favorece o rosto/lápis das novas cenas e do ícone; as tiras têm
expressões consistentes, porém cada pose ocupa menos pixels que os recortes atuais.
Magenta ainda não é transparência: conferir bordas sem halo a 64/96/120 px antes de trocar.
Os anexos inline não forneceram arquivos originais locais; **nenhuma dessas novas artes
foi incorporada ou declarada como substituída**. Mantidos os arquivos atuais até a extração
dos originais, sem ampliar artificialmente e chamar isso de mais resolução.

A reflexão é pessoal, opcional, até 600 caracteres, salva por ação explícita e só aparece
depois de uma resposta errada confirmada no estudo livre. A navegação protege rascunhos;
um erro de rede preserva o texto. Não há avaliação por IA nem alteração da nota.
O caderno a apresenta junto à questão. Contratos em API.md e decisão em ADR-015.

## 8. Movimento contextual (MAS-3)

Pedido de Gabriel em 02/11/2026, depois de conferir as capturas: dar mais vida ao Dudu.
As poses atuais são imagens únicas. O movimento entregue por CSS desloca, inclina e
comprime levemente o corpo inteiro; não é animação independente dos olhos ou das asas.

| Movimento | Uso | Duração e repetição |
| --- | --- | --- |
| `greet` | Entrar/cadastro e acolhimento no início | cumprimento com inclinação curta, uma vez, ~0,6 s |
| `celebrate` | conquista, meta, fim de flashcards e resultado ≥70% | pequeno salto com acomodação, uma vez, ~0,6 s |
| `pop` | entrada simples quando não há gesto específico | token de mola rápida, uma vez |
| `bob` | exclusivamente enquanto uma requisição carrega | flutuação de 2,4 s; para ao sair da espera |
| `none` | leitura, reflexão, aviso de ritmo e resultados abaixo de 70% | estático |

O gesto só começa após o evento `load` da imagem, inclusive se o arquivo demora ou
já está em cache. Trocar a pose reinicia essa preparação. As animações usam apenas
`transform`/`opacity`, não alteram o espaço do texto nem aguardam terminar para liberar
ações. Não há temporizadores de movimento, eventos de mouse, seguidores de cursor ou
animação de repouso contínua. Reduzir movimento desativa todos os gestos, inclusive
se a preferência mudar com a tela aberta. Ocultar o mascote continua funcionando.

### Próximo passo para olhos e asas

Gabriel reforçou que quer movimento das partes, não apenas a inclinação da imagem.
Escolha inicial de MAS-4: **PNG em camadas** do mesmo Dudu 3D, com cabeça, asas e olhos
separados e alinhados. [Prompts completos e nomes dos sete arquivos](MASCOT-ANIMATION-PROMPTS.md).
O grupo dos olhos acompanha a cabeça; as asas giram no ombro. O ZIP foi recebido e a
montagem foi implementada em MAS-4; validação e limites estão na seção 10.

Uma sequência curta de quadros continua sendo alternativa para gestos que mudem muito
a perspectiva. Nesse caso, comparar sprite e WebP animado só após medir o peso real, a
nitidez a 56/64/96/120 px e o controle de reprodução/interrupção. Manter sempre a imagem
estática equivalente para movimento reduzido.

SVG em camadas também permite articular olhos/asas, mas exige redesenho para preservar
a identidade. Rive/Lottie acrescentariam arte e runtime; não incluir essas dependências
sem um ganho demonstrado. As folhas anteriores com 14 poses não fornecem as
camadas ou os quadros intermediários: não simular uma piscada colando formas sobre o rosto.
Esta etapa de arte articulada fica pendente; não foi implementada por MAS-3.

## 9. Revisão visual das sete camadas recebidas

Gabriel enviou as sete prévias em 02/11/2026. O desenho mantém a identidade do Dudu,
o lápis do lado correto e as partes necessárias para MAS-4. Ordem real do envio:
referência completa, corpo/pés, cabeça, asa à direita da imagem, asa à esquerda,
olhos fechados e olhos abertos. Nomear pelos elementos visíveis, não pela ordem dos prompts.

A cabeça e os olhos aparecem mais abaixo na tela que os elementos correspondentes
da referência. Ajustar posição/escala e pivôs na montagem; não pedir novas gerações
apenas por esse deslocamento. As asas mostram a região arredondada do ombro necessária
à articulação. A composição ainda não foi sobreposta nem testada: são observações visuais.

O ZIP confirmou: referência, corpo e olhos abertos tinham alfa real; cabeça, asas e
olhos fechados eram RGB com quadriculado desenhado. Essas quatro camadas foram editadas
com image_gen para remover o fundo. Os sete fontes preparados estão em
`design/mascot/articulated/`, com hashes dos recebidos e preparados em `provenance.json`.

## 10. Articulação entregue (MAS-4, 03/11/2026)

`app-mascot` usa `app-dudu-figure` nas poses `acenando`, `contente`, `ouvindo` e
`comemorando`. As poses com acessórios preservam a arte anterior; não remover medalha,
livro, cartões ou capacete para substituir tudo pela mesma imagem neutra.

- **Cumprimento:** uma asa acena, a cabeça inclina e os olhos piscam.
- **Comemoração:** as duas asas levantam, com salto breve e piscada.
- **Escuta:** cabeça e olhos se movem uma vez depois do erro, no bloco de reflexão.
- **Repouso:** olhos abertos, asas baixas; não há piscar ou respirar em laço durante leitura.

Os gestos duram 1,1 s, com pausa inicial e retorno suave, usando apenas `transform`/`opacity`. `none` continua
estático nas discursivas e demais leituras; o aviso de ritmo não ganha movimento.
Movimento reduzido cancela os gestos, inclusive durante sua execução, e mantém olhos
abertos. A preferência de ocultar Dudu impede a criação do componente e o pedido das camadas.

O enquadramento está no CSS, com caixas dos fontes e pivôs de ombro/base da cabeça.
A ordem de pintura é explícita: asas, tronco, cabeça e olhos. Os seis arquivos precisam
carregar e terminar de decodificar antes de a montagem aparecer; atraso ou erro em uma camada mantém a pose
estática, sem bloquear formulário ou estudo. A falha no chunk lazy também tem fallback.

Os derivados WebP preservam dimensões e todos os pixels visíveis dos PNGs: **654.586 bytes**
no total (~639 KiB), compartilhados entre telas. Fontes PNG ficam fora do aplicativo.
Componente lazy: **7,40 kB**; pacote inicial: **496,13 kB**, abaixo do aviso de 500 kB.
Sem biblioteca de animação nova. Receita e enquadramento em
`design/mascot/articulated/README.md`.

Validação local: build, **182 API e 16 Chromium** de mascote/reflexão/engajamento passaram;
os casos cobrem espera/erro de camada, asas/cabeça/piscada, preferência, movimento reduzido,
teclado e fila de conquistas. Capturas de acesso em 320/390/768/1440 px sem overflow.
O CI completo do HEAD final permanece condição de merge. Demonstração ampliada separada
do produto usa os mesmos ativos e CSS; não é gravação de uma conta de aluno real.

## Análise da animação (MAS-5, 07/11/2026)

Feita quadro a quadro: página isolada com o CSS de `dudu-figure`, animações pausadas a cada 50 ms com Playwright.

**O que está bom:**
- **Montagem:** a asa gira no ombro por trás do corpo, sem emenda aparente.
- **Gestos finitos e acessíveis:** terminam em 1,1 s, respeitam `prefers-reduced-motion` e mostram a pose estática enquanto as camadas não chegam.
- **Piscada:** 176 ms com os olhos fechados, natural.
- **Comemorar:** as duas asas a 120° leem bem como vibração.

**O que deixa o aceno "travado":**
- **Ângulo e curva:** a asa sobe até 90° (fica na horizontal, parece apontar, não acenar), parada de 38% a 70%, com um único recuo para 65°.
- **Falta de vida:** sem antecipação nem segunda oscilação.
- **Proposta, testada em quadro:**
  - recuo de -10° antes de subir;
  - asa acima da cabeça a 145°;
  - duas oscilações (145, 118, 145, 120);
  - volta suave, na mesma duração.
- **Aceno de cabeça:** 5° é quase invisível a 64 px. Usar 7° com leve inclinação de volta.
- **Pulo do comemorar:** `translateY(-5px)` fixo pesa diferente em cada tamanho. Trocar por porcentagem e dar uma agachada antes do pulo.

**Peso (o maior problema):**
- **Tamanho:** as seis camadas são telas cheias de 1024×1536 e somam 656 kB para um Dudu de 56 a 64 px.
- **Memória:** decodificadas, ocupam cerca de 37 MB no celular.
- **Correção:** reduzir para 384×576, mesma proporção, sem mudar o CSS. O total cai para cerca de 38 kB (medido com WebP qualidade 88).
- **Fontes:** os PNGs em `design/mascot/articulated/` continuam como originais.

**Poses que valem a pena:**
1. **Dudu com o caderno aberto e uma folha nova:** novidades (prompt NEWS-01 em `IMAGE-PROMPTS.md`).
2. **Dudu com calendário ou plano:** para o "Plano até a prova".
3. **Dudu dando força, asa erguida em "joinha":** resultado baixo em prova ou treino, no lugar de "ouvindo".
4. **Gesto novo, "entrar":** sobe da borda inferior do modal de novidades, uma vez.

**Regras mantidas:**
- sem laço, exceto boiar enquanto carrega;
- sem seguir o cursor;
- nunca durante a resolução nem com dica da resposta.

## Versão 2 (07/11/2026)

- **Origem:** 24 PNGs de 1024×1536 gerados por Gabriel com [DUDU-REQUESTS.md](DUDU-REQUESTS.md): base, 9 camadas e 14 poses, uma imagem por geração.
- **Palco:** as camadas vieram já no lugar da base. Todas cobrem o mesmo palco 3:4, recortado de (40,160) a (984,1418) e reduzido a 384×512, então não há caixas por peça.
  - Os olhos fechados descem 40 px e vão 11 px para a esquerda, e os felizes 5 px para a esquerda, medidos contra os olhos abertos (`EYE_SHIFT` no script).
- **Repouso pré-montado:** `rest-open` e `rest-happy` são as mesmas camadas compostas. Servem de imagem provisória no `@defer` e no próprio componente.
  - Corrige o "Dudu congelado" na primeira entrada: antes, a provisória era a pose estática (asa erguida, em "acenando"), trocada pelo repouso quando as camadas chegavam.
- **Pivôs (% do palco):** ombro esquerdo 21% 54,5%; direito 76,4% 54,5%; pescoço 50,8% 48,9%; base do tronco 48,2% 89,4%.
- **Gestos (1,1 s, uma vez):**
  - acenar: prepara a -10°, ergue a 132°, oscila duas vezes, olhos felizes e aceno de cabeça de 7°;
  - comemorar: agacha e estica com os pés no chão, asas a 110° e olhos felizes;
  - ouvir: inclina 6° e pisca.
- **Olhos no repouso:** `contente` e `comemorando` ficam com os olhos felizes.
- **Pendências:**
  - a cena da página pública e os ícones ainda são da versão 1;
  - um aceno com olhos que acompanham o cursor continua fora, pelas regras da seção 3.
