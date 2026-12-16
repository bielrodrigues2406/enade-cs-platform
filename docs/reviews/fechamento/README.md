# De um erro a outra prova

[Entre edições · 22 s](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/499b630bab9fd69df56b7aa4c9b03dfb03f1847c/docs/reviews/fechamento/ponte.mp4) · [Celular · 390 × 844](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/499b630bab9fd69df56b7aa4c9b03dfb03f1847c/docs/reviews/fechamento/390.mp4) · [Computador · 1440 × 900](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/499b630bab9fd69df56b7aa4c9b03dfb03f1847c/docs/reviews/fechamento/1440.mp4)

![A busca pelas provas, a resposta B comparada ao gabarito C e a retomada pela Q34](jornada.webp)

## O teste que mudou a entrega

A busca por Dijkstra encontra quatro resultados no acervo local. Só dois estão ligados ao conceito específico de caminho mínimo no [mapa editorial](../../../data/study-analysis/concept-links.json). É uma diferença importante para decidir o que oferecer depois do erro. Na busca, vale encontrar uma menção. Na revisão, a nova questão precisa cobrar o fundamento.

Na primeira gravação em 390 px, o botão da lição existia no HTML e estava invisível. Uma regra global para `aside` escondia também a passagem para a Biblioteca. No computador, ela recebia altura e posição da barra lateral. Agora a regra vale apenas para a lateral do layout. O teste em [generated.spec.ts](../../../tests/browser/generated.spec.ts) verifica a visibilidade nas duas configurações e abre a lição.

[Correção](telas/conceito-390.webp) → [Lição](telas/licao-390.webp) → [Como cai no ENADE](telas/outra-390.webp) → [Outra oficial](telas/2017-390.webp)

![Quatro etapas reais entre as questões de 2021 e 2017](entre-edicoes.webp)

O vídeo usa a Q34 de 2021, página 43, e abre a Q24 de 2017, página 25, sem mostrar o segundo gabarito. Os dois itens compartilham `alg-caminho-minimo`. O segundo também pede distinguir o problema de árvore geradora. O caminho já existia na Biblioteca. A correção o tornou utilizável no celular. A lição mantém o aviso de IA sem revisão humana.

**Próximo teste de produto.** Na segunda noite, observar se a pessoa escolhe sozinha a questão de 2017 e consegue justificar o critério usado. Um acerto isolado não demonstra transferência. Medir separadamente o custo de encontrar a ligação e a compreensão da resposta. A seção da lição ainda exige bastante rolagem.

## O que mudou após o parecer

A [revisão independente](https://github.com/bielrodrigues2406/enade-cs-platform/pull/121) reúne imagens de versões diferentes. A referência para esta implementação é a [proposta anterior](../essencial/README.md), sobre `codex/estudo-essencial@c0d7489`, com o código e os testes de correção do [PR 118](https://github.com/bielrodrigues2406/enade-cs-platform/pull/118). A aplicação das alterações foi feita na branch de revisão. Evitar reaplicar a mesma correção ao integrar.

| Situação | Decisão e limite | Antes |
| --- | --- | --- |
| Primeira visita | Preservar o voo. A busca permanece legível em pausa e inversão. As capas da frente têm prioridade de rede. Com marcador de retomada ou conta, a entrada dispensa o voo. Ainda falta medir a primeira pintura no Safari com conexão lenta. | [Movimento](../essencial/comparativo/telas/05.jpg) |
| Retomada | Primeiro a tentativa em curso, depois o conteúdo aberto. Uma sugestão de revisão não desloca a tarefa interrompida. O marcador é local, separado por identidade. Um acerto permite rever a resposta. A próxima questão da edição aparece quando há uma seguinte na retomada logada. | [Início](../essencial/comparativo/telas/02.jpg) |
| Estudo | Letras pela posição. Quando a régua compara as letras, a frase equivalente fica disponível ao leitor de tela. A tabela numérica só aparece em formatos compatíveis. O original continua presente. O número na prova não é confundido com a posição entre as publicadas. | [Questão](../essencial/comparativo/telas/14.jpg) |
| Um único erro | A questão vem antes dos controles. Com uma só resposta, somem o placar, o filtro e a paginação. Com múltiplos assuntos, o filtro continua acessível. | [Revisão](../essencial/comparativo/telas/17.jpg) |
| Biblioteca | As lições abrem o índice e a página da área. As antigas capas ilustradas saíram. Peso, prioridade e formação geral do ENADE ficam na trilha correspondente. Um indicador de confiança zerado deixa de competir com o conteúdo. | [Biblioteca](../essencial/comparativo/telas/18.jpg) |
| Discursivas | Ampliação do original, pinça, teclado e retorno de foco. A API atual não fornece texto conferido para essa tela. Identificadores internos de agentes ficam no histórico editorial. | [Discursivas](../essencial/comparativo/telas/30.jpg) |
| Cadastro | O botão termina em 816 px de 844 no celular e 828 px de 900 no computador. Ainda exige rolagem em 320 × 568 e na horizontal. Entrar em conta existente continua sem importar respostas da sessão visitante. | [Conta](../essencial/comparativo/telas/37.jpg) |
| Treino | “Só oficiais” usa `OFFICIAL_ONLY`. A migration 039 preserva o sentido histórico de `OFFICIAL`, que inclui autorais. As contagens e o sorteio usam a mesma seleção. [Contrato](../../API.md) e [teste com nove autorais e uma oficial](../../../tests/exam.test.ts). | [Origens](../essencial/comparativo/telas/13.jpg) |
| Descoberta | A OAB fica fora da vitrine sem acervo. A busca explícita ainda informa a situação. O índice de uma edição evita exibir URL crua como resumo. O conteúdo da prova permanece intacto. | [Edição](../essencial/comparativo/telas/20.jpg) |

## Capturas do Angular com API local

16/12/2026. Chromium, build otimizado, PostgreSQL e acervo local de 589 questões. As contas de teste são fictícias. A busca e a correção usam a mesma tentativa de visitante em cada largura. A gravação entra diretamente nas rotas de retorno, erros, Biblioteca e discursivas para comparar as mesmas telas. As capturas logadas usam outra sessão. Os filmes gerais vêm da etapa `27ff606`. O filme entre edições mostra também a correção posterior do acesso à lição e dos créditos em `4d7ea13`.

| Tela | 320 × 568 | 390 × 844 | 768 × 1024 | 844 × 390 | 1440 × 900 |
| --- | --- | --- | --- | --- | --- |
| Entrada | [320](telas/entrada-320.webp) | [390](telas/entrada-390.webp) | [768](telas/entrada-768.webp) | [844](telas/entrada-844.webp) | [1440](telas/entrada-1440.webp) |
| Capas durante a pausa de 240 px | [320](telas/busca-320.webp) | [390](telas/busca-390.webp) | [768](telas/busca-768.webp) | [844](telas/busca-844.webp) | [1440](telas/busca-1440.webp) |
| Dijkstra na busca | [320](telas/resultados-320.webp) | [390](telas/resultados-390.webp) | [768](telas/resultados-768.webp) | [844](telas/resultados-844.webp) | [1440](telas/resultados-1440.webp) |
| Questão 34 | [320](telas/questao-320.webp) | [390](telas/questao-390.webp) | [768](telas/questao-768.webp) | [844](telas/questao-844.webp) | [1440](telas/questao-1440.webp) |
| Resposta B, gabarito C | [320](telas/correcao-320.webp) | [390](telas/correcao-390.webp) | [768](telas/correcao-768.webp) | [844](telas/correcao-844.webp) | [1440](telas/correcao-1440.webp) |
| Volta do visitante | [320](telas/retorno-320.webp) | [390](telas/retorno-390.webp) | [768](telas/retorno-768.webp) | [844](telas/retorno-844.webp) | [1440](telas/retorno-1440.webp) |
| Um erro | [320](telas/erro-320.webp) | [390](telas/erro-390.webp) | [768](telas/erro-768.webp) | [844](telas/erro-844.webp) | [1440](telas/erro-1440.webp) |
| Biblioteca | [320](telas/biblioteca-320.webp) | [390](telas/biblioteca-390.webp) | [768](telas/biblioteca-768.webp) | [844](telas/biblioteca-844.webp) | [1440](telas/biblioteca-1440.webp) |
| Algoritmos | [320](telas/area-320.webp) | [390](telas/area-390.webp) | [768](telas/area-768.webp) | [844](telas/area-844.webp) | [1440](telas/area-1440.webp) |
| Discursiva | [320](telas/discursiva-320.webp) | [390](telas/discursiva-390.webp) | [768](telas/discursiva-768.webp) | [844](telas/discursiva-844.webp) | [1440](telas/discursiva-1440.webp) |
| Cadastro | [320](telas/conta-320.webp) | [390](telas/conta-390.webp) | [768](telas/conta-768.webp) | [844](telas/conta-844.webp) | [1440](telas/conta-1440.webp) |
| Conta nova | [320](telas/inicio-320.webp) | [390](telas/inicio-390.webp) | [768](telas/inicio-768.webp) | [844](telas/inicio-844.webp) | [1440](telas/inicio-1440.webp) |
| Retomada com conta | [320](telas/retomar-320.webp) | [390](telas/retomar-390.webp) | [768](telas/retomar-768.webp) | [844](telas/retomar-844.webp) | [1440](telas/retomar-1440.webp) |
| Origens do treino | [320](telas/treino-320.webp) | [390](telas/treino-390.webp) | [768](telas/treino-768.webp) | [844](telas/treino-844.webp) | [1440](telas/treino-1440.webp) |

## O que ainda impede encerrar o design

1. **Leitura no celular.** O original com fórmulas e figuras ainda pede zoom. Comparar documento e texto nativo apenas onde houver transcrição conferida e vínculo com a figura. Evitar promover OCR por omissão. Testar leitor de tela e pinça em aparelho físico.
2. **Conta e privacidade.** Desenhar a importação opcional das respostas antes de entrar em uma conta existente, incluindo conflitos, descarte e dispositivo compartilhado. Não mesclar por padrão. Retomada entre dispositivos e alternativa não confirmada permanecem em aberto.
3. **Descoberta em escala.** Medir índice paginado, busca por instituição e equivalência por idioma, cor, aplicação e dia antes do primeiro lote ENEM, segundo a ADR-020. Manter a procedência e as correções de gabarito por ocorrência.
4. **Hipóteses de produto.** Testar primeiro uma lista revogável sem respostas, com discussão fora da plataforma. Adiar chat próprio, integração com Discord e nota automática. Uma média de erro de 98 pontos não mede a mesma coisa que a divergência entre dois corretores em uma redação individual. O comparativo não permite atestar conformidade jurídica nem precisão em produção.

## Verificação local

- `npm run db:migrate` em bancos locais existentes e novos. Nos novos, também `npm run db:seed`. Sem migração em produção.
- `npm run build` com 449,46 kB iniciais e transferência estimada de 106,83 kB. `npm test` com 409 de 409. `npm run test:e2e:production` com 36 de 36.
- `npm run test:e2e` durante o desenvolvimento levou a 139 de 143. Dois testes do início e um de retomada esperavam a hierarquia anterior. A revisão precisava recarregar os dados após gravar uma resposta diretamente pela API. Após os ajustes, 17 de 17 nos cinco arquivos de início, trilhas, Biblioteca, retomada e revisão, incluindo o novo teste de ampliação. Mais 4 de 4 em questões geradas e 14 de 14 em contas e mensagens de serviço. A CI deve repetir a suíte completa no mesmo SHA.
- Nas 70 capturas da matriz, a largura do documento não excedeu a janela. A 320 px com fonte raiz a 200%, o excesso medido caiu de 18 para 0 px na Biblioteca e de 133 para 0 px em Algoritmos. A faixa de sugestões mantém rolagem interna. O teste automatizado em [core.spec.ts](../../../tests/browser/core.spec.ts) cobre a largura da página e a separação dos botões.
- axe-core 4.10.3 em 390 px, com as regras WCAG A e AA disponíveis até 2.2. Sem violações automáticas nos 12 estados examinados (entrada, cadastro, questão, correção, retomada, erros, Biblioteca, área, treino, lista de discursivas, discursiva e ampliação). A verificação manual com tecnologia assistiva continua pendente.
- Em desenvolvimento, o Angular ainda sinaliza carregamento tardio de algumas poses do Dudu e recriação de listas em determinados estados. Medir em rede limitada e confirmar o impacto antes de mudar o carregamento global.

### Pausa e inversão no WebKit

[Antes à esquerda, topo opaco à direita](webkit.webp). A 240 px de rolagem, o texto das ações da entrada aparecia atrás da marca e de “Entrar”. A última mudança posterior aos vídeos tornou o fundo opaco. O teste de produção da entrada agora verifica a cor final do cabeçalho.

WebKit 27.2 do Playwright em Linux, viewport móvel 390 × 844, escala 2, toque habilitado. Após a correção, repetimos 25 vezes a sequência 240 → 320 → 240 → 0 px com movimento e mais 25 com movimento reduzido. Em cada posição, a largura do documento coube na janela. Nas pausas a 240 px, a busca e o título permaneceram à frente do voo, inclusive ao incluir a camada decorativa no teste de posição. Em ambos os modos, Esc devolveu o foco ao botão de ampliação da discursiva e a área de Algoritmos coube em 320 px com texto a 200%. A emulação não mede o desempenho de um iPhone físico.
