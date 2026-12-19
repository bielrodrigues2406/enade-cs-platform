# Caderno · revisão de 19/12/2026

[Ver no celular · 390 × 844](caderno-390.mp4) · [Ver no computador · 1440 × 960](caderno-1440.mp4)

Gravações de uma cópia local com as três alterações aplicadas juntas, em Angular de produção, Chromium e API local. A sessão inicial espera 750 ms para mostrar a troca da capa. Há cortes entre os três percursos. As respostas são de teste.

| Tempo aproximado | Percurso | O que conferir |
| --- | --- | --- |
| 0 s | [Entrada · #140](https://github.com/bielrodrigues2406/enade-cs-platform/pull/140) · `32aead7` | A capa abre no lugar e voa para a estante. “árvore AVL” leva à Q9 de 2017. |
| 12 s | [Gabarito · #143](https://github.com/bielrodrigues2406/enade-cs-platform/pull/143) · `b7c9d57` | Caderno 3103, Q37. Oculte o gabarito, filtre por ressalva e marque D. A folha compara B do Inep e D do Caderno. A contagem segue o Inep. |
| 27 s | [Flashcards](https://github.com/bielrodrigues2406/enade-cs-platform/tree/019f2ac) · `019f2ac` | O foco acompanha a resposta. A tecla 3 com Leitura aberta não avalia o cartão. Depois de Esc, a mesma tecla envia uma avaliação. |

[Leque](leque-390.webp) · [Q37 anterior](antes-390.webp) · [Folha a 320](folha-320.webp) · [Comparação a 390](letras-390.webp) · [Marcação a 768](marcada-768.webp) · [Comparação a 1440](letras-1440.webp)

## Entrada

Na primeira visita, a imagem da prévia permaneceu como maior pintura em 20 percursos. Usamos 320, 390, 412, 768 e 1440 px, com e sem redução de movimento, com sessão normal e com 200 ms de espera. Na troca, a diferença entre centros foi de até 1 px nas medidas arredondadas. Antes, o deslocamento horizontal chegava a 258 px.

| Lighthouse móvel | LCP em três cargas frias | Mediana |
| --- | --- | --- |
| 12.6.0 | 2446, 2437 e 2455 ms | 2,45 s |
| 13.0.1 | 2443, 2441 e 2455 ms | 2,44 s |

API local com gzip, perfil móvel padrão, 4G lento e CPU 4×. A margem para a meta de 2,5 s é pequena. Ainda falta medir no domínio publicado.

Na volta a 1440 px com cookie em `Path=/`, com e sem questão para retomar, o CLS do visitante passou de 0,394–0,533 para menos de 0,001. Com conta, ficou abaixo de 0,007.

## Leitura e teclado

- As duas divergências aparecem seis vezes. Testamos as seis nas quatro larguras, incluindo ocultar as fontes, marcar pelo texto e limpar com Espaço. [Resultados por caderno](gabarito.tsv).
- O Orca 48.1 no Chromium a 390 px anunciou a Q37, o índice, as alternativas, “Você marcou D. A contagem de acertos segue o Inep.”, a capa e a busca. [Trechos da saída de fala em português](orca.txt).
- A auditoria inicial encontrou rolagem lateral no treino, no simulado e em uma lição com texto a 125%. A correção restringe a largura da legenda à versão visível e permite quebrar títulos longos na Biblioteca. O contraste mínimo medido nas avaliações dos cartões passou de 4,31 para 5,23 em repouso.
- A validação cobre os fluxos descritos. Ainda falta conferir em iPhone com VoiceOver e em Android com TalkBack.

## Conferência após a gravação

O [ajuste do menu e de Salvas](https://github.com/bielrodrigues2406/enade-cs-platform/tree/c6b40219cf046ef302c8b756145b8527e2ae9d0e) preserva os nomes visíveis no comando por voz. Na saída do Orca, “Trocar de prova” aparecia duas vezes ao focar a família. Agora o título auxiliar só aparece na lateral recolhida. O teste de Discursivas também passou a exigir o número da questão simulada.

Os 16 testes direcionados de navegação e mensagens passaram no último ajuste. Na cópia conjunta anterior a esse ajuste, 91 testes de produção passaram. Ainda há alertas automáticos sobre nomes de capas e os indicadores “Novo” e “Aa”. O comando por voz em aparelho físico continua sem validação.
