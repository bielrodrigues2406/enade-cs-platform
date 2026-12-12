# PORT-3 — a questão no celular (12/12/2026)

Diagnóstico e primeira entrega da direção pedida por Gabriel em 12/12: resolver, corrigir e retomar uma questão real no celular. As medições são da Q34 da ENADE 2021 Bacharelado em Ciência da Computação (Dijkstra), na página pública `/enade/computacao/2021-bacharelado/q34`, a 390 × 844, no ensaio local com o acervo publicado (`enade_pospub`). Para o laboratório, a referência é o #107 (`design/caderno-estudo`, 5682853), aberto num worktree separado, sem merge.

## Diagnóstico

| Achado no produto (antes) | Gravidade | O que mudou |
| --- | --- | --- |
| Recorte da largura da página encolhido para 340 px: escala 0,236 do original a 200 dpi, texto do enunciado e das alternativas em cerca de 6 px | Impeditivo (conteúdo ilegível) | Alternativas em texto ao lado da letra quando todas têm transcrição; o enunciado continua no original, com "Ampliar" (cerca de 13 px e rolagem horizontal) e "Ler em texto" |
| Alternativas da questão em imagem só como letras A–E, com o texto apenas dentro da imagem | Impeditivo (resposta às cegas no celular) | Idem; se alguma alternativa é figura, a folha volta a ser só de letras |
| "32 de 33 nesta prova" ao lado de "Questão 34" | Alto (confunde número com posição) | A posição foi para o meio do paginador ("32 de 33 · todas as questões"), entre os números reais das vizinhas; no banco, "1 de 20 nesta seleção", sem a palavra "Questão" |
| Correção empilhada: selo, "RESPOSTA SALVA", "Vamos entender este conceito.", "Alternativa correta: C" e um bloco único de explicação | Alto (o erro da pessoa não aparece primeiro) | Camadas: veredito ("Você errou") com símbolo; fileira de letras com "Sua escolha" e "Gabarito"; as duas alternativas lado a lado em texto; "Resposta salva no seu histórico."; resolução em parágrafos na coluna de leitura; fonte do gabarito. As ações saíram da correção para a barra de baixo |
| Aviso "Primeiro passo" por cima da explicação durante cinco segundos | Alto (cobre a leitura; medalha por clique) | O aviso não aparece com questão aberta, prova ou telas de equipe; espera a pessoa sair (ADR-015) |
| Reflexão do Dudu entre a explicação e "Próxima questão" | Médio | A reflexão fica no fim da correção; "Próxima questão" mora na barra de baixo e nunca fica atrás dela |
| Metadado repetido ("questão 34" no título e na linha de fonte) | Baixo | A linha de fonte fica só com a página da prova oficial |
| Paleta preta e terracota | Pedido de produto | Mesa fria, tinta naval e cobalto como única cor de ação, só nos primitivos |
| Selo "Novo" sobre o seletor de prova a 320 px | Médio (corte) | Vira um ponto ao lado do ícone até 360 px |
| Letra da alternativa fora do nome acessível do rádio | Médio (leitor de tela ouve "Você marcou B" sem saber qual é a B) | Nome acessível "Alternativa B: texto" na resolução e na prova; a letra vem da posição (`optionLetter`), porque o id da alternativa nem sempre é A–E |

Conferido sem defeito: trocar a resposta não apaga a primeira tentativa. O `PUT /api/questions/:id/answer` atualiza `answer` e acrescenta uma linha em `answer_event` a cada confirmação, com revisão otimista (409 em outra aba).

## Cinco mudanças de maior impacto

1. **Alternativas legíveis na questão em imagem** (feita). Afeta 520 das 683 questões publicadas. O texto das alternativas já existia e foi conferido por dois agentes (ADR-010 §3); só não aparecia.
2. **Correção em camadas** (feita). O primeiro olhar responde "o que eu marquei e o que era".
3. **Nada sobre a leitura** (feita). Nenhum aviso cobre a questão aberta.
4. **Número separado da posição** (feita).
5. **Comentário por alternativa como conteúdo estruturado** (a fazer). Hoje a explicação é um texto corrido; "por que B parecia plausível" só existe quando o autor escreveu um parágrafo "As outras falham". Exige campo próprio por alternativa, revisão independente e migração, não heurística sobre o texto.

## Hipótese contrária ao #107

O #107 lê bem porque oito questões foram transcritas e redesenhadas à mão (texto ajustado, grafo em SVG). Isso não escala para 520 questões em imagem, e a transcrição automática do enunciado é ruim justamente onde há figura ou código: rótulos do grafo soltos na Q34 ("C A 2 8 / 5 B 5 9 1"), código em uma linha só e "funcaol"/"m+l" na Q20. Minha hipótese é a contrária: **o original continua sendo o enunciado** e o ganho escalável está nas partes que a transcrição acerta (as alternativas) e no acesso rápido ao original ampliado. O texto fluido no lugar do recorte deve depender de um sinal editorial por versão ("transcrição legível"), dado pela conferência independente, não pela aparência do texto. Esse campo ainda não existe.

## Estudo A × B (mesmo conteúdo real, 390 × 844)

| | A: coluna contínua | B: questão em foco com barra fixa |
| --- | --- | --- |
| Altura de leitura na primeira dobra | 709 px | 611 px (233 px na barra) |
| Alternativas | cinco em texto, numa rolagem | letras; o texto de uma só por vez |
| Escala do recorte | 0,236 | 0,236 |
| Confirmar | abaixo das alternativas | sempre ao alcance do polegar |

Os dois deixam o recorte ilegível na largura do celular, então nenhum resolve sozinho a leitura do original. A ganhou pelas alternativas em texto e pela área de leitura. A barra fixa de B continua sendo a da prova (DESIGN-CADERNO §5.3), onde navegar pesa mais. Arquivos do estudo ficaram fora do repositório: eram duas páginas estáticas descartáveis.

## Segunda rodada: os vídeos do #107 como patamar mínimo

> **Atualização de 12/12:** Gabriel julgou esta rodada "mais do mesmo" e passou o design ao Codex. O texto abaixo fica como medição e referência.

Depois da primeira entrega, Gabriel fixou os vídeos do #107 como qualidade mínima de design, movimento, imersão e experiência. Os cinco vídeos chegaram ao #107 depois da primeira leitura, no commit 767f7f6 (`design/caderno-estudo/videos/`, abertos no mesmo worktree, sem merge). Medi quadro a quadro, pela diferença entre quadros a 30 fps, os trechos de questão, correção, sessão e família. As medições ficaram fora do repositório.

### O que os vídeos fazem

- **Confirmar → correção em cerca de 600 ms.** O toque marca o botão (0–133 ms). Por volta de 200 ms as alternativas somem, "Você errou" aparece e o botão passa a "Por que é a C?". Entre 200 e 400 ms a figura aproxima o trecho que decide a questão. Entre 400 e 600 ms entram a fileira de letras ("Sua escolha" em vermelho, "Gabarito" em verde), o grifo na evidência e o comentário.
- **Questão longa.** A barra de cima encolhe e mantém os segmentos de progresso. "Confirmar resposta" fica fixo embaixo, com um esmaecimento acima, e só acende depois da escolha.
- **Fim da sessão.** Um carimbo entra com escala e giro (170–420 ms), depois o selo (670–900 ms). Em seguida vêm o resumo ("2 de 3 acertos · Primeira tentativa em cada questão") e uma linha por questão ("46 Lugar e memória A→C", "Refazer a questão 46").
- **Troca de família.** Esmaecimento cruzado com leve subida (150–300 ms). O README do #107 fixa abertura em até 900 ms, troca de capa em 600 ms e seletor de dia em 360 ms, e diz que "a abertura ilustrada termina quando começa a leitura".

### O que o produto passou a fazer

| Padrão do vídeo | No app agora | Onde |
| --- | --- | --- |
| Modo questão sem o cabeçalho do site | No celular (≤ 700 px), o cabeçalho e o rodapé somem com a questão aberta. A barra da questão ocupa o topo, fixa e com a área segura do aparelho: voltar, "ENADE 2021 · Ciência da Computação", "1 de 2" e o progresso. No desktop, o shell continua | `app.component.html`, `styles.css` (`.question-bar`) |
| Progresso em segmentos | Um segmento por questão até 12; acima disso, uma faixa contínua (uma seleção de 400 questões não vira 400 riscos) | `progressSegments()` |
| Botão fixo embaixo, apagado até a escolha | `app-answer-dock`: "Confirmar resposta" → "Confirmando…" → "Próxima questão" no mesmo lugar, com esmaecimento acima e a margem segura de baixo. A última alternativa nunca fica atrás do botão: 720 px contra 776 px a 390 × 844 e 591 contra 632 a 320 × 568 | `answer-dock.component.*` |
| Fileira de letras na correção | Veredito com símbolo ("Você errou"/"Você acertou"); letras A–E numa linha, com "Sua escolha" e "Gabarito" marcados; tocar outra letra põe aquela alternativa ao lado do gabarito, em texto | `answer-feedback.component.*` |
| "Refazer" e o fim da seleção | "Refazer" volta às alternativas com a escolha anterior marcada e focada. Na última questão o botão diz para onde vai: "Voltar à seleção", "Ir para o caderno de erros" ou "Todas as questões da prova" | `dockNext()` em `main.ts` |
| Coreografia de cerca de 600 ms | Veredito em 180 ms; as letras entram em mola, uma a cada 35 ms a partir de 60 ms; a comparação sobe aos 200 ms; a resolução aos 280 ms. A última letra assenta perto de 590 ms. Com movimento reduzido, tudo vira só opacidade | `answer-feedback.component.css` |
| Mão no polegar, foco no lugar | Depois de confirmar, o foco vai para "Próxima questão"; Enter avança, a página volta ao topo e o foco vai para o conteúdo. Erro ao salvar devolve o foco à alternativa marcada | `answer-dock.component.ts`, `refocusChoice()` |

O botão nunca fica `disabled` de verdade: um botão desabilitado perde o foco, e o Enter dado logo depois da escolha se perdia antes da detecção de mudanças. Ele usa `aria-disabled` e `save()` recusa o envio sem escolha.

Isso também revê o estudo A × B. A coluna contínua continua (enunciado, alternativas e correção na mesma rolagem), mas a ação ganhou a barra fixa de B, só com o botão. A barra de 233 px com letras ficou de fora. O custo é a faixa do botão com o esmaecimento, sem esconder alternativa.

### O que ainda falta para o patamar

| Padrão do vídeo | Por que não entrou | Caminho |
| --- | --- | --- |
| Figura que aproxima o trecho decisivo, com grifo | Exige a região marcada e revisada por questão. Adivinhar a região num recorte de PDF seria inventar evidência | Campo de região por versão, com revisão independente |
| "Por que é a C?" e comentário por alternativa | Só existe onde alguém escreveu e revisou. Os comentários do #107 são experimentais e não vão para produção | Comentário por alternativa como conteúdo estruturado (item 5 acima) |
| Resultado da sessão com carimbo e "A→C" por questão | `answer_event` já guarda a primeira e a última tentativa, mas falta o recorte "esta seleção" e a tela | Próxima entrega desta trilha |
| Ampliar o original em tela cheia | Hoje "Ampliar" aumenta o recorte na coluna, com rolagem lateral | Visor em `dialog` com pinça e Esc |
| Transição entre questões | Hoje a página volta ao topo e o foco vai para o conteúdo, sem deslize | Saída e entrada curtas (150–200 ms), sem mover o leitor de tela |
| Mapa da edição 01–90, busca entre provas com "Com resolução", questões salvas | Telas de descoberta, fora desta rodada | PORT-4 |
| Explicações interativas (vetor, gráfico, troca de conjunção) | Foram feitas à mão para oito questões; não escalam sem autoria | Caso a caso, só com conteúdo revisado |
| Aberturas ilustradas por família e Manrope | O briefing rejeita "a versão ilustrada" e a procedência e a licença das ilustrações não estão registradas no #107. A Manrope não foi comparada com a Archivo | Decisão de Gabriel |

## O que mantive, mudei ou descartei

- **Do Codex (#107):** mantive a paleta (valores de `base.css`), a correção que começa pelo erro da escolha e a ideia de não apagar tentativas. Não trouxe a transcrição e os SVGs feitos à mão, os comentários experimentais (não vão para produção), os recortes do ENEM de espelho de terceiros nem o `localStorage` com índices numéricos.
- **Do Gemini:** nada desta entrega veio das análises de mercado e de SEO. As projeções sem fonte continuam sem uso.
- **Do Claude (eu):** descartei a terracota e a tinta quase preta que eu mesmo portei no PORT-1c, o "RESPOSTA SALVA" em caixa alta que eu tinha listado como eyebrow aceitável em DESIGN-QUALITY e a animação de correção de 650 ms. O shell do cabeçalho continua apertado a 320 px; corrigi só o corte.

## Limitações desta entrega

- A Manrope do #107 não entrou. A Archivo já está carregada e validada, e trocar a fonte da interface custa um arquivo a mais sem ganho medido. A comparação lado a lado fica para o PORT-4.
- O componente de resolução ainda vive no `main.ts`: viraram componentes só a correção (`answer-feedback.component`) e a barra de baixo (`answer-dock.component`).
- Não houve gravação de vídeo no celular nem rodada com estudantes.
- Não foi verificado: teclado virtual, rotação e rede lenta em aparelho real.

## Próximas entregas

1. "O que mudou desde a primeira tentativa?", a partir de `answer_event` (primeira resposta, última, data), sem nova moeda nem segundo agendador; a janela de revisão de erros (`review.ts`) e o FSRS (`fsrs.ts`) continuam com suas regras.
2. Retorno das três pessoas do briefing: parou na terceira questão, acertou tudo com duas dúvidas, voltou após três semanas.
3. Comentário por alternativa como conteúdo revisado (item 5 acima) e o sinal "transcrição legível" por versão.
4. Navegação em painel no celular para o banco e a página pública, com anterior, próxima e salto, devolvendo o foco ao fechar.
