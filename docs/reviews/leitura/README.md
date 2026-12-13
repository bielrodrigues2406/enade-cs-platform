# Fichário durante o estudo · 13/12/2026

[390 × 844](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/397d6f1fc9d459e3b64bd49a70097c501498c259/docs/reviews/leitura/app-390.mp4) · [1440 × 960](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/397d6f1fc9d459e3b64bd49a70097c501498c259/docs/reviews/leitura/app-1440.mp4) · [B1 essencial](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/397d6f1fc9d459e3b64bd49a70097c501498c259/docs/reviews/leitura/B1.mp4) · [B2 editorial](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/397d6f1fc9d459e3b64bd49a70097c501498c259/docs/reviews/leitura/B2.mp4) · [B3 contextual](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/397d6f1fc9d459e3b64bd49a70097c501498c259/docs/reviews/leitura/B3.mp4)

[Antes e depois](antes-depois.webp) · [Matriz de telas](MATRIZ.md) · [Plano de expansão](../../../design/fichario/EXPANSAO.md) · [36 vídeos anteriores](../acervo/VIDEOS.md)

## Uma decisão por vez

A recomendação para Gabriel é usar o B3 no banco, manter as pastas no menu e reservar a paisagem para escolher a prova. A marca continua azul. A prova oficial domina a leitura. Esta é uma proposta de revisão, sem decisão definitiva de identidade.

[Três conceitos lado a lado](conceitos.webp). Colunas B1, B2 e B3. Linhas menu, escolha de prova e busca. Mesma base Angular do #115, mesma API local, 390 × 844, ajustes visuais temporários no navegador. Em B3 os filtros recolhidos eram uma simulação. Só o vídeo do aplicativo comprova o comportamento. A arte original é procedural, com [matrizes, condições e autoria](../../../design/capas/README.md). Não há nova arte gerada. A comparação B1/B2 permite ver a mesma estante com e sem imagem. Conservar a paisagem na estante ajuda a distinguir famílias sem cobrir a capa oficial. Não condicionar uma nova trilha à arte.

| Variante | Hipótese | Borda inferior do primeiro Resolver em 390 px |
|---|---|---:|
| [Publicado](publicado.jpg) | Layout preto e laranja, seletores em coluna, sem prévia visível na captura | aproximadamente 823 px pela imagem |
| #115 | Conta e progresso repetem o total. O número da folha aparece duas vezes. | 619 px |
| B1 | Archivo nos títulos, abas sem números e menu sem ícones secundários. Rápido de percorrer, perde distinção entre título e ação. | 565 px |
| B2 | Source Serif 4 maior, estante sem arte e índice tipográfico. Preserva leitura, ocupa mais linhas nos assuntos extensos. | 595 px |
| B3 | A tarefa decide o que aparece. A primeira busca dispensa os seletores. | 508 px |
| Angular da revisão | Uma contagem, busca, filtros sob demanda, prévia depois da ação no celular. | 509 px, mesmo com a prévia aberta |

As coordenadas locais são de `getBoundingClientRect().bottom`, arredondadas, sem rolar a lista, consulta `dijkstra`. Em 320 × 568 a ação passou de 663 para 509 px. No estudo B3 ainda ia para 977 px ao abrir a prévia. No computador, o original fica à direita. A vantagem é poder inspecionar a figura sem registrar uma retomada. A prévia não economiza gestos para quem já decidiu resolver. Falta medir tempo de escolha com pessoas e comparar um original muito longo.

## Referências e limites

Revimos sequências de quadros dos 36 MP4, com amostras mais próximas no trecho B a partir de 14 s. É uma leitura por amostragem, sem reprodução contínua integral. Nos cinco do #107, Retratos faz a volta ao mesmo item explicar a evolução. ENADE mantém a passagem de curso para mapa. ENEM usa a profundidade das capas para indicar ano. Questões aproxima busca e comparação do desenho. Concursos dá protagonismo à frase decisiva. Repetir o voo de capa a cada busca e atrasar item por item do mapa não ajuda o retorno. No aplicativo retiramos a cascata do mapa. Ainda falta a continuidade visual da edição para a folha do #107. Nenhum material experimental virou conteúdo.

A indicação de erro segue textual e a imagem original continua próxima. A comparação de E e G da Q34 depende de dados raros. Próximo ensaio com uma explicação comum, sem tabela. Não generalizar o par com Q24 de 2017. A captura de retorno é de uma sessão local descartável. Dudu segue a preferência existente. O aviso de conquista sai do caminho e aparece no fluxo após o conteúdo, antes do rodapé. Pode ficar fora do campo de visão. Progresso permanece consultável.

## Capturas do Angular

| Largura | Menu | Estante | Banco | Prévia | Seleção | Correção | Explicação | Volta | Edição | Mapa |
|---|---|---|---|---|---|---|---|---|---|---|
| 320 | [Ver](320menu.webp) | [Ver](320provas.webp) | [Ver](320banco.webp) | [Ver](320previa.webp) | [Ver](320questao.webp) | [Ver](320correcao.webp) | [Ver](320explicacao.webp) | [Ver](320volta.webp) | [Ver](320ed.webp) | [Ver](320map.webp) |
| 390 | [Ver](390menu.webp) | [Ver](390provas.webp) | [Ver](390banco.webp) | [Ver](390previa.webp) | [Ver](390questao.webp) | [Ver](390correcao.webp) | [Ver](390explicacao.webp) | [Ver](390volta.webp) | [Ver](390ed.webp) | [Ver](390map.webp) |
| 768 | [Ver](768menu.webp) | [Ver](768provas.webp) | [Ver](768banco.webp) | [Ver](768previa.webp) | [Ver](768questao.webp) | [Ver](768correcao.webp) | [Ver](768explicacao.webp) | [Ver](768volta.webp) | [Ver](768ed.webp) | [Ver](768map.webp) |
| 1440 | [Ver](1440menu.webp) | [Ver](1440provas.webp) | [Ver](1440banco.webp) | [Ver](1440previa.webp) | [Ver](1440questao.webp) | [Ver](1440correcao.webp) | [Ver](1440explicacao.webp) | [Ver](1440volta.webp) | [Ver](1440ed.webp) | [Ver](1440map.webp) |
| 844 horizontal | [Ver](844menu.webp) | [Ver](844provas.webp) | [Ver](844banco.webp) | [Ver](844previa.webp) | [Ver](844questao.webp) | [Ver](844correcao.webp) | [Ver](844explicacao.webp) | [Ver](844volta.webp) | — | — |

O vídeo seleciona o ENADE já aberto. Não demonstra a separação de históricos ao mudar de família. Busca → prévia → Q34 → B → gabarito C → voltar. O botão passa a Revisar. A âncora em memória é do retorno interno, não de uma recarga ou da abertura em outro aparelho. Se a linha não existir mais, o foco vai para a contagem. As colunas Edição e Mapa documentam os ajustes fora do percurso gravado. A régua distingue questões disponíveis do número impresso. Só usa o total oficial se informado pela API.

## Situação do GitHub antes deste PR

#106 integrado em 06/12. Nove PRs abertos, dois checks verdes em cada ponta consultada. #107 (laboratório, 767f7f6) e #113 (votação, 0b3a9ac) são referências separadas. A sequência #108 (15fd3d6) → #109 (344f21e) → #110 (2512d01) → #111 (985e8e2) → #114 (454592e) → #115 (5e05c9b) está empilhada, embora cada PR aponte para main. #115 estava 53 commits à frente e zero atrás. Não somar os diffs. #112 (addbb58) tinha conflito com claude/elegant-einstein-u5hxy5, mesmo após comentário sobre resolução anterior. Não foi alterado.

Claude reavaliou #108 e #109 favoravelmente. #111 confirmou reprodução das capas, confirmação a um Tab e foco após zoom. Seguem pendentes a licença da arte, decomposição de main.ts, volume de /api/collection, espaço da régua em 320 × 568 e confirmação editorial de relações entre questões. #113–115 não tinham comentários de revisão na consulta. Os checks de #115 não certificam esta continuação.

## Reprodução e validação

No retorno, o estado de espera substitui temporariamente a contagem. Teste de regressão em 320 × 568 com resposta da API retida mede a posição do primeiro botão antes e durante a espera.

Node 24.22.3, Angular 22, PostgreSQL 17.5 temporário, Chromium do sistema. Seguir HANDOFF e a CI, com banco descartável para migração, seed e testes. Para os vídeos, banco local separado com o conteúdo versionado via bootstrap:content, WEB_DIST apontando para dist/web/browser, sem publicação externa. Abrir /questoes?q=dijkstra como visitante. Os cinco MP4 em links absolutos foram baixados do GitHub e comparados byte a byte. Gravações Playwright convertidas para MP4 H.264 yuv420p com faststart.

- Build inicial de 447,74 kB contra 450,83 kB no #115. 407 testes de unidade e API. O E2E de desenvolvimento já estava em curso quando entrou o novo teste de retorno, 140 passaram. Também rodamos isoladamente os 8 do banco e os 13 do mascote, incluindo as novas verificações.
- Produção 33 de 33 após a correção do mapa. Antes, um teste media 43,99997 px durante a transição. O mínimo passou para 46 px e retiramos a cascata sem mudar a exigência do teste. As quatro larguras tiveram alvos reais entre 47,7 e 65,2 px de largura por 46 de altura.
- axe-core 4.10.3 externo ao projeto, regras WCAG A/AA de 2.0, AA de 2.1 e AA de 2.2 em 320 px com movimento reduzido. Sem violações detectadas no banco, filtros, menu, estante, prévia, seleção e correção após a revisão. Texto raiz a 100%, 150% e 200% no banco sem transbordar. Cem ciclos rápidos do menu móvel com foco inicial no acionador e verificação do retorno do foco. Isso não mede a percepção de uso prolongado.
- Faltam leitor de tela real, pinça física, rede limitada, aparelho modesto, revisão completa de papéis e avaliação de compreensão. Não há certificação WCAG ou aprovação de design implícita.
