# Fontes das capas de família

O Codex escreveu [gerar.cjs](gerar.cjs) para o Caderno em 13/12/2026. Três desenhos procedurais originais, sem modelo de imagem, prompt de imagem, fonte tipográfica, fotografia, marca ou material externo. A direção visual foi um campus à beira d’água, um observatório na serra e uma escola entre árvores. São capas de família, independentes das folhas de rosto oficiais.

O script desenha cada matriz de 1440 × 480 em SVG. A semente 1972 rege os traços e o grão aplicado aos pixels antes da redução. A ordem é ENADE, POSCOMP, PND. A textura consome números da mesma sequência. O Sharp exporta WebP de 576 e 1152 px com qualidade 83 e 76.

## Verificação

Em Linux x64 com Node 24.22.3, na raiz do repositório, execute:

```sh
npm ci --prefix design/capas
npm test --prefix design/capas
```

O teste reconstrói os três SVG e os seis WebP em memória, compara os bytes e imprime o SHA-256 de cada arquivo. Para atualizar as matrizes e os WebP após editar o desenho, use `npm run build --prefix design/capas`. As dependências ficam fora do aplicativo. A reprodução foi verificada com Sharp 0.35.5, libvips 8.18.7 e libwebp 1.6.0.

## Licença

A arte foi criada para este projeto. Não incorpora imagens de terceiros. O repositório ainda não declara licença aberta para essas obras. A decisão sobre redistribuição cabe ao titular do projeto. A licença Apache-2.0 do Sharp é da ferramenta.
