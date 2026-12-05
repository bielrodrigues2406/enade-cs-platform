# Laboratório Caderno

Protótipo navegável da direção de design aprovada por Gabriel em dezembro de 2026. É a referência
do porte para o Angular em `apps/web`: comportamento, movimento, textos e estados das telas. **Não é
produção.** Não entra no build nem no bundle, e sai do repositório quando o porte terminar.

É HTML, CSS e módulos ES sem build, com rotas por hash. Os dados são reais: as 520 questões oficiais
do ENADE Computação e do POSCOMP, lidas da API local, e os cadernos do ENEM, lidos da listagem oficial do
Inep. A única simulação é `site/js/expansion-sim.js`, com as 17 áreas do ENADE 2027 do dossiê PAN-ENADE1,
que aparece rotulada no sumário "Todas as provas".

## Rotas

| Rota | Tela |
| --- | --- |
| `#/variacao/apresentacao` | Página inicial aprovada: intenção na dobra, capas oficiais em leque que pousam na estante, "Isso já caiu?" e o sumário "Todas as provas" |
| `#/curso/enade-computacao`, `#/curso/poscomp` | Página de um curso: o mesmo modelo, com leque, estante e busca só do curso |
| `…?q=assunto` | As duas acima, abertas na busca já preenchida |
| `#/enem` | Página do ENEM: o mesmo modelo, com os cadernos oficiais de 1998 a 2026 (cada capa abre o PDF do Inep) e a seção das cores |
| `#/prova/<exame>/<edição>/<questão>` | Prova completa |
| `#/inicio` | Home com conta |
| `#/`, `#/variacao/oficial`, `#/variacao/caderno` | Variações anteriores da página inicial, mantidas para comparação |

## Como rodar

1. Suba a API local com as famílias do laboratório (`EXAM_FAMILIES=ENADE,PND,POSCOMP`) na porta 4391,
   com o banco já importado.
2. Gere os arquivos que ficam fora do git:

   ```bash
   LAB_DATABASE_URL=postgres://… python3 design/lab/tools/build_data.py   # site/data/data.js
   python3 design/lab/tools/build_covers.py                               # site/covers/*.webp (PDFs em .local/sources)
   npm install --no-save @fontsource-variable/archivo@5.3.0
   bash design/lab/tools/copy_fonts.sh                                     # site/fonts/*.woff2
   python3 -I design/lab/tools/build_enem.py --cafile <autoridades.pem>    # site/data/enem.js e site/covers/enem-*.webp
   ```

   `build_enem.py` baixa um PDF por vez e o apaga depois de tirar a capa. O `--cafile` precisa ter o
   intermediário do Inep que `download.inep.gov.br` não envia (ADR-020); a verificação nunca é desligada.

3. Sirva: `python3 design/lab/tools/serve.py` e abra `http://127.0.0.1:4500/#/variacao/apresentacao`.

`build_covers.py` precisa de `pdftoppm` e `convert`, os mesmos do CI; `build_enem.py` também de `pdfinfo` e `pdftotext`.

## Testes e vídeos

Com o laboratório no ar, a partir de `design/lab/tests`:

```bash
node lab-test.cjs              # todos os cenários; ou um: intro, scale, enem, vitrine, landing, shell, …
node lab-video.cjs intro-1440  # grava cenas em design/lab/video (mp4, precisa de ffmpeg)
```

`LAB_URL` aponta outro endereço; `LAB_SHOTS` e `LAB_VIDEO`, outras pastas de saída. Os testes usam o
Playwright do projeto e cobrem 1440, 768 e 390 px, teclado e movimento reduzido.

## Onde está cada coisa

| Arquivo | Responsabilidade |
| --- | --- |
| `site/js/main.js` | Rotas por hash e rolagem: página nova no topo, voltar devolve a posição |
| `site/js/landing-intro.js` | Página inicial e página de curso (mesmo modelo) |
| `site/js/cover-flight.js` | Leque de capas e o voo até a estante, ligado à rolagem |
| `site/js/vitrine.js` | Estante de capas por curso e o acender da busca |
| `site/js/landing-vitrine.js` | Busca "Isso já caiu?": campo, escopo, atalhos |
| `site/js/search-copy.js` | Textos da busca, incluindo "Caiu em N questões do …" |
| `site/js/exam-index.js` | Sumário "Todas as provas": uma linha por exame, com filtro |
| `site/js/enem.js`, `enem-page.js` | Dados dos cadernos do ENEM e a página `#/enem` |
| `site/js/open-prova.js` | Transição da capa para a prova (View Transitions) |
| `site/js/overlay.js`, `switcher.js` | Painéis e seletor de exame e curso |
| `site/js/exam.js`, `question.js` | Prova e questão |
| `site/css/*.css` | Um arquivo por tela, sobre os tokens de `base.css` |

## Comportamentos que o porte deve manter

- Rota nova abre no topo. Voltar no histórico devolve a posição. Trocar de curso pela busca abre o curso
  na busca, com o mesmo assunto e o foco no campo.
- Painel aberto fecha na hora quando a rota muda, sem devolver o foco a um elemento que já saiu da tela.
- Com várias prateleiras, a que não tem resultado vira uma linha. Sozinha, na página de um curso, ela
  fica com as capas apagadas, e a contagem aponta onde o assunto caiu.
- O filtro do sumário casa pelo começo das palavras, no curso, na área e no exame: "enf" acha Enfermagem,
  "enem" acha a linha do ENEM, "astronomia" não acha Gastronomia.
- Enquanto o ENEM não tem questões, cada capa diz no rótulo que abre o PDF do Inep em nova aba.
- Com movimento reduzido, o leque não voa e a capa abre a prova sem transição.
