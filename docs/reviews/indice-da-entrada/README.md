# Da primeira busca à retomada

[Vídeo de 390 × 844 · 15 s](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/930aa119d88b07bf1705904f2f0f7865aef2d499/docs/reviews/indice-da-entrada/390.mp4) · [Vídeo de 1440 × 900 · 15 s](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/930aa119d88b07bf1705904f2f0f7865aef2d499/docs/reviews/indice-da-entrada/1440.mp4) · [Prancha em tamanho integral](busca.webp) · [Questão e correção ampliadas](../leitura-original/README.md)

![Entrada, busca por grafo, primeira questão do próximo lote e retomada no POSCOMP](busca.webp)

O visitante digita “grafo”, chega ao fim das primeiras 12 questões e pede mais. O foco passa à primeira questão nova, a 48 do POSCOMP 2025. Depois de abrir a questão, ele volta à página inicial. O botão Continuar reabre a mesma versão. O vídeo usa o Angular otimizado, a API e o PostgreSQL local. A base da gravação tem ENADE de Computação e POSCOMP habilitados. A disponibilidade no domínio público depende da implantação e das famílias autorizadas.

| Janela | Primeira visita | Consulta | Novos resultados | Na prova | Ao voltar |
| --- | --- | --- | --- | --- | --- |
| 320 × 568 | [Estante](telas/entrada-320.webp) | [Grafo](telas/grafo-320.webp) | [Foco](telas/proxima-320.webp) | [Q48](telas/questao-320.webp) | [Continuar](telas/retorno-320.webp) |
| 390 × 844 | [Estante](telas/entrada-390.webp) | [Grafo](telas/grafo-390.webp) | [Foco](telas/proxima-390.webp) | [Q48](telas/questao-390.webp) | [Continuar](telas/retorno-390.webp) |
| 768 × 1024 | [Estante](telas/entrada-768.webp) | [Grafo](telas/grafo-768.webp) | [Foco](telas/proxima-768.webp) | [Q48](telas/questao-768.webp) | [Continuar](telas/retorno-768.webp) |
| 844 × 390 | [Estante](telas/entrada-844.webp) | [Grafo](telas/grafo-844.webp) | [Foco](telas/proxima-844.webp) | [Q48](telas/questao-844.webp) | [Continuar](telas/retorno-844.webp) |
| 1440 × 900 | [Estante](telas/entrada-1440.webp) | [Grafo](telas/grafo-1440.webp) | [Foco](telas/proxima-1440.webp) | [Q48](telas/questao-1440.webp) | [Continuar](telas/retorno-1440.webp) |

## Por que mudar o carregamento

Para exibir 14 capas, a entrada recebia também as referências de 589 questões. Agora a estante recebe o caminho da primeira questão, os números publicados e os dados das capas. Busca e retorno pedem os detalhes necessários à tarefa. A busca usa como referência a versão estável da última linha. Se ela desaparecer, os resultados anteriores continuam visíveis e o aluno pode atualizar a lista. A retomada valida caminho e versão no mapa de uma única edição. O histórico permanece neste navegador.

| Resposta local | JSON em bytes | Gzip em bytes |
| --- | ---: | ---: |
| Coleção completa anterior | 120.666 | 19.156 |
| Índice da estante | 7.795 | 1.807 |
| Mapa do ENADE 2021, bacharelado | 7.485 | 1.803 |
| Busca por “grafo”, primeira página | 4.046 | 1.132 |

**93,5% a menos no JSON da estante** e 90,6% a menos na simulação gzip. A busca por “grafo” em si ficou maior, de 1.013 para 4.046 bytes de JSON, porque traz os primeiros 12 links e assuntos. A entrada com sugestões e essa primeira busca passam de 122.041 para 12.235 bytes de JSON somados. Ficam de fora JavaScript, estilos, fontes, imagens, cabeçalhos HTTP, outras rotas e cache. O tamanho do pacote inicial passou de 454,43 para 454,44 kB. A medição não estima a velocidade percebida.

As 14 edições mantiveram seus mapas, capas, lacunas e links. Nas páginas carregadas até o fim, “grafo” trouxe 29 questões, “algoritmo” 107, “árvore” 37 e “Dijkstra” quatro. Conferimos a ordem e todos os campos das referências com a coleção completa. A consulta “ENADE 2021” não retornou enunciados nessa base. As duas modalidades são encontradas pelo índice de edições, separadamente da busca textual.

## Reprodução

Com Node 24, o [ambiente do projeto](../../HANDOFF.md), uma API local de teste e o build atual, rode na raiz, ajustando a porta da API.

```sh
node docs/reviews/indice-da-entrada/conferir.mjs 4574
node --expose-gc docs/reviews/indice-da-entrada/escala.mjs
```

O [primeiro programa](conferir.mjs) faz leituras locais sem credenciais. O [segundo](escala.mjs) chama as projeções de produção sobre objetos sintéticos, sem banco ou rede. Resultados do ensaio de 16/12/2026 com 200 cursos, 2.000 edições e 80 mil questões, após três aquecimentos e 20 execuções medidas.

| Modelo | Bytes JSON | Gzip em bytes | Mediana | p95 |
| --- | ---: | ---: | ---: | ---: |
| Referências completas | 15.606.412 | 2.522.945 | 45,0 ms | 86,4 ms |
| Estante compacta | 1.140.412 | 169.676 | 11,9 ms | 28,5 ms |
| Hipótese de 20 edições | 11.416 | 2.055 | 0,1 ms | 0,2 ms |

O tempo inclui projeção e serialização na máquina de teste. Não inclui PostgreSQL, construção do índice de busca, download ou renderização. O último cenário recorta duas trilhas no ensaio. A interface ainda não pagina a estante.

## O que ainda trava a expansão

1. Acima de centenas de cursos, servir primeiro as famílias e as edições visíveis. Manter a busca global independente do que já foi exibido. Um corte simples nas primeiras 20 edições ocultaria destinos válidos. Medir consultas, memória e p95 de ponta a ponta, incluindo retorno ao mesmo curso e restauração do foco.
2. Nesta versão, o menu de escolha de provas e Salvas ainda pedem a coleção completa ao abrir. A [rodada seguinte](../salvas/README.md) limitou Folhear à trilha consultada. Salvas ainda cruza as versões no navegador. A busca continua percorrendo o índice textual em memória e devolvendo todos os números por edição. Não há garantia de consistência entre duas buscas se a publicação mudar. Um cursor ausente resulta em 409.
3. Preservar a [ADR-020](../../ADR-020-enem-and-pnd-licenciaturas.md) no planejamento de cores, dias, línguas, retificações e itens equivalentes do ENEM. Nenhum conteúdo novo foi importado.

## Validação desta revisão

Build local, 415 testes de unidade e integração, 146 no navegador em desenvolvimento e 45 sobre o build de produção passaram. As cinco janelas chegaram à questão, retornaram pelo botão e não requisitaram a coleção integral. O teste de cursor inválido usa uma falha simulada. O teste da API cobre o 409 real. Continuam pendentes rede móvel e aparelho físico, testes com estudantes e revisão visual externa.

[API](../../API.md) · [Prova automatizada da busca](../../../tests/production/landing.spec.ts) · [Matriz de telas](../primeiro-acesso/MATRIZ.md) · [Revisão independente](../leitura-original/GEMINI.md)
