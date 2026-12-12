# Caderno — protótipo de leitura

Uma pessoa escolhe uma prova ou um assunto, resolve uma questão de cada vez, identifica o raciocínio que precisa rever e pode retomar depois. As séries são seleções, não exames completos. O objetivo desta prévia é avaliar o percurso até a revisão no celular e no computador. Não há integração com o perfil de produção.

## Escopo

- ENADE de Ciência da Computação, bacharelado, 2021. Seleção das questões 9, 10, 16, 20, 27, 32, 34 e 35.
- ENEM 2023, caderno 1 azul do primeiro dia. Questões 46 a 49.
- Cinco séries de três questões autorais. As respostas desses treinos não representam o gabarito de uma edição real.
- Rotas diretas para os exemplos em `/#enade-2021/34`, `/#enem-2023/46` e `/#questoes`.
- Cada questão inclui uma explicação didática produzida por IA. A demonstração usa as letras atribuídas aos gabaritos do Inep no protótipo. Revalidar as correspondências de edição e posição antes de qualquer publicação. Os comentários precisam de revisão pedagógica antes da integração ao produto.

## Procedência

As capas e os recortes do ENADE vêm do repositório bielrodrigues2406/enade-cs-platform, em data/exam-covers e data/question-crops/enade-2021-bacharelado-exam. Os oito WebP foram verificados pelo manifesto SHA-256 do projeto. A leitura fluida usa texto de data/question-reports com ajustes de transcrição, referências abreviadas, código reformatado e grafo redesenhado. O botão Original abre o recorte sem esses ajustes.

O ENEM usa recortes do repositório nicks-souzax/recorte-questoes-enem-2023, pasta questoes, e a capa da primeira página. Os links da interface apontam para os cadernos e gabaritos do Inep.

- https://download.inep.gov.br/enade/provas_e_gabaritos/2021_PV_bacharelado_ciencia_computacao.pdf
- https://download.inep.gov.br/enade/provas_e_gabaritos/2021_GB_bacharelado_ciencia_computacao.pdf
- https://download.inep.gov.br/enem/provas_e_gabaritos/2023_PV_impresso_D1_CD1.pdf
- https://download.inep.gov.br/enem/provas_e_gabaritos/2023_GB_impresso_D1_CD1.pdf

O progresso usa a chave local da versão 3, preservando as quinze posições dos treinos anteriores. Antes de ampliar as séries, migrar os índices numéricos para identificadores permanentes da API.

## Limite da demonstração

A versão para revisão inclui três leituras originais, vínculos editoriais fixos, quatro leituras guiadas de Humanas, o experimento de busca em vetor e os dois passos do grafo. Toda explicação é material de demonstração. A navegação por fragmento de URL, a montagem de HTML com conteúdo local e o armazenamento por índice não são contratos para a API. Nunca conectar HTML do banco ou de um PDF a esses templates. Aplicar renderização segura no porte.

As imagens de exemplo do ENEM foram obtidas no [espelho de recortes](https://github.com/nicks-souzax/recorte-questoes-enem-2023/tree/52718968f1e4aaa9c0b79c8f0ef6ac8de87d4468), arquivos `questoes/questao_46.png` até `questoes/questao_49.png` e `paginas/pagina_01.png` redimensionada para 750 pixels de largura e WebP. O espelho não é autoridade de gabarito. Para o produto, gerar de novo pelo PDF oficial, verificar permissão de uso e registrar a revisão independente. As capas numeradas e recortes do ENADE são objetos reutilizados do próprio repositório. As fontes acompanham os arquivos OFL no diretório do site.
