# Ler e responder junto ao grafo

[Celular · 390 × 844 · 26 s](leitura-390.mp4) · [Computador · 1440 × 960 · 23 s](leitura-1440.mp4) · [Outras telas](../estudo-20/README.md)

**Prévia local.** Angular de produção em [9981062](https://github.com/bielrodrigues2406/enade-cs-platform/tree/998106267ddf42c5a9429e7e16293f3b726eaa95), Chromium e API local. O navegador simula só o campo de leitura conferida e os arquivos de suas figuras com a extração do [#145](https://github.com/bielrodrigues2406/enade-cs-platform/pull/145). O aviso de conferência nas telas demonstra esse estado futuro. O piloto ainda aguarda conferência editorial e a decisão D31. Nenhuma questão publicada foi alterada.

| Tela | O que observar |
| --- | --- |
| [320 px](itens-320.webp) | Afirmativas numeradas com recuo de continuação. |
| [390 px](junto-390.webp) | Na Q34 do ENADE 2021, o grafo, as cinco alternativas e o botão cabem juntos. |
| [Comparação](comparar-390.webp) | A e C diferem em B, C e G. Ao consultar B, mudam E e G. A resposta registrada continua A. A tabela exige listas com as mesmas chaves. |
| [Código](codigo-390.webp) | Na Q20, a indentação é preservada. Linhas largas rolam dentro do código. |
| [768 px](q34-768.webp) · [1440 px](leitura-1440.webp) | O original abre primeiro. O texto fica disponível a pedido. |

## Verificações

- [264 medições](larguras.tsv) em 320, 390, 768 e 1440 px com movimento reduzido, tamanho padrão e 125% com alto contraste. Corpo de 18 e 22,5 px. Nenhuma página excedeu a largura. São 32 questões com leitura simulada e a Q22 com o original, que preserva o sublinhado das chaves primárias.
- Lighthouse 13 no perfil móvel de 390 px deu 100 em acessibilidade nas Q20 e Q34. Orca no Linux anunciou o grafo e as alternativas e devolveu o foco ao fechar os dois visores. Faltam os leitores de tela em aparelhos móveis.
- A branch isolada ainda herda um problema nos nomes acessíveis do menu a 1440 px. Com o [#146](https://github.com/bielrodrigues2406/enade-cs-platform/pull/146) aplicado localmente, o axe passou nas 48 combinações de seis questões, quatro larguras e dois tamanhos.
- Em teste separado, o Banco e o treino usaram o servidor do #145 em `6ac48dd`, PostgreSQL e uma questão sintética, sem interceptação. A escolha persistiu ao reabrir e ao retirar a leitura. O original voltou no lugar do texto.

**Testes locais.** Passaram 436 testes de unidade e integração e 157 E2E de desenvolvimento. Após o ajuste de espaço do visor em `9981062`, passaram de novo os 12 E2E de imagem e leitura e os 91 E2E de produção. Pacote inicial de 475,15 kB. O teste de rascunho em Discursivas usava dados incompletos e deixava uma exceção no console mesmo passando. [79666d0](https://github.com/bielrodrigues2406/enade-cs-platform/commit/79666d003296ec5f4cf4679200ac1bdac1f345bf) corrige o teste em sua própria branch. A repetição passou sem a exceção.
