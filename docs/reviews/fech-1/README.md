# FECH-1 · 19/12/2026

> Histórico da primeira visita, antes da revisão. Estas medidas não cobrem a volta do visitante com cookie em `Path=/`. Veja [o leque corrigido, o retorno e as novas medições](../lapidacao/).

[Celular, 390 × 844](fluxo-390.mp4) · [Computador, 1440 × 960](fluxo-1440.mp4) · [Medições](medicoes.json) · [PR #140](https://github.com/bielrodrigues2406/enade-cs-platform/pull/140)

Gravações do Angular de produção em Chromium com a API local, 520 questões oficiais e conta de teste. Três trechos com cortes. A primeira sessão aguarda de propósito para mostrar a capa antes do leque. Os intertítulos são da edição do vídeo.

1. Da entrada, procurar “árvore AVL” e abrir a questão 9 do ENADE 2017.
2. Em uma conta de teste, marcar A na questão 34 de 2021, ler a correção e avançar.
3. Abrir outra janela com a sessão e o armazenamento do mesmo dispositivo, tocar em “Continuar” e voltar à questão 35.

## Como conferir

- Compilar com `npm run build`. Servir `dist/web/browser` pela API com ENADE, PND e POSCOMP habilitados e acervo publicado. Em frente à API, usar a mesma origem com gzip para HTML, CSS, JS e JSON.
- Lighthouse 13.0.1, perfil móvel padrão, categoria Performance. Três cargas com cache frio por versão. Conferir que a sessão abriu, que o LCP é uma capa e que nenhuma requisição falhou. A versão sem compressão e o domínio público não fazem parte dessa comparação.
- LCP mediano de 6,65 s na base e 2,43 s no PR. Os 4,8 kB de CadernoAbertura atendem ao título. A fonte completa continua disponível e carrega mais tarde para outros textos.
- Repetir com toque e movimento normal, depois teclado e movimento reduzido. O CLS registrado é o maior intervalo acumulado por documento, inclusive nas navegações sem recarga. O fechamento de T3 ainda depende do piloto de leitura.
