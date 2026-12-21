# Abrir uma questão em rede lenta

> Registro anterior à decisão de 21/12. [Veja a versão atual, sem consulta antes da confirmação](../questao-sem-pista/README.md).

[Celular · 390 × 844 · 13 s](questao-390.mp4) · [Computador · 1440 × 960 · 14 s](questao-1440.mp4) · [Outras telas](../estudo-20/README.md)

Na Q34 do ENADE 2021, o original começa 204 px mais alto no celular. O cabeçalho deixou de repetir a prova e o ano. O texto extraído do PDF abre a pedido. Quem já abriu o texto ou o gabarito mantém a escolha e o foco quando o Angular assume. A Q35 abre com o gabarito fechado.

[Antes em 390 px](preview-34.webp) · **Depois** [320](ssr-320-34.webp) / [390](ssr-390-34.webp) / [768](ssr-768-34.webp) / [1440 px](ssr-1440-34.webp) · [Gabarito no app](app-390.webp)

Gravações do [app em dbe06cd](https://github.com/bielrodrigues2406/enade-cs-platform/tree/dbe06cd39d3df57137ab58b6d27342bf9dc97d58), com Chromium, build de produção, API e acervo local. Atrasei a sessão até abrir o gabarito. Textos, imagens e respostas vieram do servidor. As quatro capturas da prévia são sem JavaScript.

O Orca no Linux anunciou a expansão, a alternativa C ao descer uma linha e o título da Q35 ao avançar. O axe passou nas prévias de curso, edição e questão nas quatro larguras. Faltam VoiceOver e TalkBack em aparelhos físicos.

## Piloto separado, sem publicação

[Retrato](giro-390.webp) · [Paisagem](giro-844.webp) · [Depois de Esc](giro-esc.webp)

No [leitor em ef280ee](https://github.com/bielrodrigues2406/enade-cs-platform/tree/ef280ee788a823c233ac1f20f1b9e3fc6e926b2c), girar o celular com a figura aberta preserva a alternativa B e o foco. Esc volta a “Ampliar original”. As capturas do piloto simulam o estado de conferência e as figuras do [#145](https://github.com/bielrodrigues2406/enade-cs-platform/pull/145). A ativação depende da revisão editorial e da decisão D31.

Amostra sorteada com corpo de 18 px em 390 px · [Q31](piloto-31.webp) / [Q5](piloto-5.webp) / [Q23](piloto-23.webp). Também conferi [código na Q20](piloto-20.webp). Esta extração ainda não traz uma tabela estruturada.

Em teste separado com uma questão sintética, o Banco e o treino usaram a API e o PostgreSQL sem interceptação. A seleção persistiu ao reabrir e quando o original voltou após a retirada da leitura.

## Validação

- Prévia isolada com 459 testes de unidade e integração e 94 E2E de produção aprovados. Pacote inicial de 476,54 kB, acréscimo de 1,39 kB.
- Leitor isolado com 158 E2E em desenvolvimento e 91 de produção aprovados. A simulação incompleta de Discursivas ainda gerou erro no console nessa base. A correção do [#146](https://github.com/bielrodrigues2406/enade-cs-platform/pull/146) eliminou o erro ao repetir os testes em conjunto.
- [16 aberturas com até 850 ms de atraso adicional nas imagens](leituras.tsv). CLS máximo de 0,00052, sem transbordamento horizontal. Nos testes do piloto, a Q22 mantém o original. A Q20 e a Q34 usam a leitura abaixo de 768 px.

Na composição local passaram os 101 testes de produção e os 17 testes de desenvolvimento selecionados de leitura e mensagens. Pacote inicial de 476,90 kB. Teste sobre `971c503` com `ac42680`, `de79b13`, `6486dd8`, `922d320`, `59efdb2`, `95e4049`, `177db84`, `ae84343`, `ef280ee` e `dbe06cd`. [Ensaios anteriores](../leitura-20/README.md).
