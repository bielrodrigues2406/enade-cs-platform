# Da lista de Salvas à prova

| Aplicativo real | Celular | Computador |
| --- | --- | --- |
| Remover, desfazer e abrir a questão | [390 × 844 · 7 s](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/79ac93d06f1717a356920e7bb8c629d4302d9ef6/docs/reviews/salvas/390.mp4) | [1440 × 900 · 7 s](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/79ac93d06f1717a356920e7bb8c629d4302d9ef6/docs/reviews/salvas/1440.mp4) |
| Folhear ENADE, POSCOMP e ENADE de novo | [390 × 844 · 13 s](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/79ac93d06f1717a356920e7bb8c629d4302d9ef6/docs/reviews/salvas/folhear-390.mp4) | [1440 × 900 · 14 s](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/79ac93d06f1717a356920e7bb8c629d4302d9ef6/docs/reviews/salvas/folhear-1440.mp4) |
| Entre duas edições em uma lista longa | [390 × 844 · 13 s](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/86f23994e7ba6fdc1b9b772043e57928be6765fc/docs/reviews/salvas/rolagem-390.mp4) | [1440 × 900 · 12 s](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/86f23994e7ba6fdc1b9b772043e57928be6765fc/docs/reviews/salvas/rolagem-1440.mp4) |

[12 pranchas da primeira visita à retomada](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/86f23994e7ba6fdc1b9b772043e57928be6765fc/docs/reviews/salvas/Jornadas.pdf) · [Leitor e correção](../leitura-original/README.md) · [Revisão independente para Gemini](GEMINI.md) · [42 estados](../primeiro-acesso/MATRIZ.md)

![A mesma prova antes e depois, seguida da retirada da questão 3](comparacao.webp)

## Onde ficou o ano da prova?

À esquerda, cada questão repete curso, ano e modalidade. No centro, dá para ler os quatro assuntos na ordem em que foram salvos, do mais recente ao mais antigo. A referência aparece uma vez por sequência da mesma edição. Se a pessoa alternou provas, a referência volta assim que a edição muda. O link acessível sempre identifica a questão e a prova.

À direita, tocar no marcador tira a questão da lista. A própria linha oferece **Desfazer**, sem temporizador. O foco permanece na ação e volta ao marcador após restaurar. Só a última retirada pode ser desfeita enquanto a lista estiver aberta. O aplicativo relê os IDs antes de remover e restaurar. A verificação em produção simula outra aba acrescentando uma questão entre as duas ações. A restauração respeita a identidade que iniciou a mudança.

O marcador azul economiza quatro rótulos “Remover” neste exemplo. Ainda precisamos observar se alguém tocaria nele esperando abrir a questão. O teste deve pedir a uma pessoa que abra a questão sobre ciclovias e, depois, tire a questão da lista. Anotar o primeiro toque de cada tarefa e se ela consegue recuperar a marcação sem ajuda.

## Quando alguém só quer folhear

O diálogo mantém em memória cada trilha consultada até ser fechado. Abrir ENADE, consultar POSCOMP e voltar ao ENADE fez dois pedidos na API. O primeiro Esc devolve o foco a Folhear. Na escolha das provas, Esc fecha o diálogo. Essa consulta preserva a trilha de estudo em uso.

| Corpo da resposta da API local, antes da compressão | Edições | Questões | Bytes |
| --- | ---: | ---: | ---: |
| `/api/collection` | 14 | 589 | 120.666 |
| `/api/collection?track=enade-computacao` | 9 | 246 | 54.501 |
| `/api/collection?track=poscomp` | 5 | 343 | 66.177 |

A estante da página inicial usa [outro índice](../indice-da-entrada/README.md), com 7.795 bytes. A janela de Salvas com marcações ainda lê a coleção completa para comparar versões localmente. Enviar os IDs da pessoa em uma busca exporia a lista aos registros da requisição. Antes de escalar, testar um índice público compacto de versões distribuído por edição, com expiração e recuperação para versões antigas. Também é preciso testar uma lista extensa entre várias famílias. Uma marcação local não representa uma tentativa confirmada.

## Evidências

| Janela | Salvas | Ao remover | Ao abrir | Folhear |
| --- | --- | --- | --- | --- |
| 320 × 568 | [Lista](telas/salvas-320.webp) | [Desfazer](telas/remover-320.webp) | [Questão 3](telas/questao-320.webp) | [ENADE](telas/folhear-320.webp) |
| 390 × 844 | [Lista](telas/salvas-390.webp) | [Desfazer](telas/remover-390.webp) | [Questão 3](telas/questao-390.webp) | [ENADE](telas/folhear-390.webp) |
| 768 × 1024 | [Lista](telas/salvas-768.webp) | [Desfazer](telas/remover-768.webp) | [Questão 3](telas/questao-768.webp) | [ENADE](telas/folhear-768.webp) |
| 844 × 390 | [Lista](telas/salvas-844.webp) | [Desfazer](telas/remover-844.webp) | [Questão 3](telas/questao-844.webp) | [ENADE](telas/folhear-844.webp) |
| 1440 × 900 | [Lista](telas/salvas-1440.webp) | [Desfazer](telas/remover-1440.webp) | [Questão 3](telas/questao-1440.webp) | [ENADE](telas/folhear-1440.webp) |

[Texto a 200% em 320](telas/texto-maior-320.webp) · [Escolha em 390](telas/escolher-390.webp) · [Escolha em 1440](telas/escolher-1440.webp) · [POSCOMP em 390](telas/POSCOMP-390.webp) · [POSCOMP em 1440](telas/POSCOMP-1440.webp) · [WebKit emulado](webkit.webp)

O PDF combina registros dos PRs 123 e 125 com a nova lista e o menu. A página 01 mostra visitante, conta nova e conta com marcador. Em 05 o quadro A é o anterior e B é a revisão. O documento do leitor e da correção tem [11 outras pranchas](../leitura-original/Leitura.pdf).

Gravações com Angular otimizado, PostgreSQL e API locais. Dados oficiais da base de estudo e respostas de demonstração. Em Salvas o trecho começa na busca já aberta, 3,83 s e 5,10 s após o início da captura, e termina ao abrir a questão. Na troca de provas, o vídeo começa no banco carregado. Os filmes mantêm velocidade real e não medem tempo de carregamento inicial. O menu foi regravado após detectar que, na terceira consulta, o Chromium podia emitir um evento de cancelamento que já não aceitava `preventDefault()`. A tecla agora volta antes do fechamento nativo, mantendo o tratamento de cancelamento para outros mecanismos.

### Validação

Em [produção local](../../../tests/production/landing.spec.ts), o teste confere a quantidade de linhas dos algarismos, o foco visível na janela após cada ação, a ordem e a preservação da marcação de outra aba. A [régua](../../../tests/production/public-pages.spec.ts) passa por cinco voltas seguidas e testa falha de rede, repetição e coleção incompleta em casos separados. No WebKit emulado em 390 × 844, as duas jornadas passaram com movimento reduzido. Faltam iPhone físico, TalkBack e VoiceOver.

Build de 454,80 kB iniciais. Passaram 416 testes de unidade e integração e 46 de produção na primeira revisão. Em desenvolvimento passaram 145 de 146 na primeira execução. Houve navegação durante o teste de curadoria, coincidente com edição do Angular. A repetição de curadoria, início, navegação e banco com o código estável passou em todos os 25 casos. O WebKit emulado passou nas duas jornadas em 390 × 844 com movimento reduzido. O Angular em desenvolvimento sinalizou que uma pose do Dudu com carregamento adiado chegou a ser o maior elemento visível. Medir em produção antes de mudar sua prioridade.

### Verificação com duas abas após abrir o PR

A simulação de uma alteração no armazenamento não cobria a primeira marcação feita em outra aba com a lista vazia aberta. Reproduzimos uma espera indefinida por um mapa que ainda não tinha sido pedido. A lista agora pede o mapa quando passa a precisar dele e cancela a consulta ao fechar. Se outra aba repõe a mesma versão, a oferta de desfazer desaparece.

O teste de duas abas usa uma questão de demonstração. A primeira consulta recebe um 503 e a segunda carrega os dados. A primeira remoção falha por falta de espaço simulada e uma segunda tentativa funciona. Outra aba repõe a questão, que pode ser removida e restaurada de novo. Foram dois pedidos ao mapa em todo esse percurso. A versão intermediária fez sete. A lista vazia continua sem pedir o acervo.

Os 47 testes de produção passaram com a nova cobertura. O build inicial continua em 454,80 kB. Repetimos o percurso no Chromium nas cinco janelas e no WebKit móvel emulado. Antes do ajuste em listas longas, as 16 capturas PNG de Salvas, remoção, questão e texto ampliado do novo build coincidiram byte a byte com as fontes das imagens publicadas. A captura de Folhear durante a animação varia entre execuções.

### Ao chegar ao meio de uma lista longa

![Posição 286 antes e depois e última questão da lista](lista-longa.webp)

Um ensaio local marcou as 589 questões públicas das 14 edições no navegador de teste. O conteúdo é real, a seleção é simulada. No meio da lista, o número e o assunto ainda apareciam, mas era preciso voltar ao topo para descobrir a edição ou fechar a janela no celular. Em `86fb519`, o título e Fechar ficam separados da rolagem. Cada edição tem seu próprio cabeçalho. Quando a largura disponível cai abaixo de 16 rem, por exemplo em 320 px com texto a 200%, o cabeçalho da edição rola junto com o assunto para preservar a leitura.

Em 390 × 844, o Chromium e o WebKit emulado com movimento reduzido completaram 50 pares de remover e desfazer na última linha, com um único pedido ao mapa em cada navegador. Conferimos os 589 IDs na ordem original, o foco no controle a cada passo e a ausência de rolagem horizontal. Repetimos os 47 testes de produção, incluindo a nova verificação da posição do ano em uma janela de 390 × 280. Os filmes de rolagem usam deslocamento suave automatizado. A gravação original com quatro itens antecede esse ajuste. As capturas de Salvas e a prancha 12 já mostram a revisão. Falta medir o custo de uma lista grande em aparelho modesto e observar a identificação da edição com estudantes.
