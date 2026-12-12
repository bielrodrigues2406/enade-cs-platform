# Acervo de provas · laboratório Angular

[Filmes e decisões de design](../videos/README.md) · [Estudo Retratos](../retratos-angular/) · [Critérios de captura do acervo](../ACERVO.md)

Aqui se experimenta a navegação **depois** de escolher “Todas as provas” na abertura do Caderno. O HTML começa direto no acervo para encurtar o teste. A aplicação publicada, seus serviços e sua página inicial permanecem intactos. É uma amostra local de descoberta, leitura, resolução e retorno. A integração em produção requer outra revisão.

## Rodar a demonstração

Na pasta `design/caderno-estudo/acervo-angular`, em Linux com Node 24.24.0 e npm, execute

```sh
npm ci
npm run build
npm test
```

Abra `dist/Caderno-Acervo.html` em um navegador moderno. Fontes, ilustrações, capas, dados e Angular estão incorporados. A consulta ao PDF de origem exige internet. O leitor externo pode ignorar a âncora de página. Ajustes de privacidade podem limitar os favoritos em `file://`. Para uma origem estável, rode `python -m http.server 8000 --bind 127.0.0.1 --directory dist` e abra [o acervo local](http://127.0.0.1:8000/Caderno-Acervo.html).

Apenas as questões salvas ficam em `localStorage`, sob a chave `cc:acervo:locais:v1`. Os marcadores funcionam em memória se a escrita falhar. As tentativas deste acervo são efêmeras. O laboratório [Retratos](../retratos-angular/) trata a persistência de uma sequência de estudo. A busca e os filtros deste experimento rodam no dispositivo.

### Percursos de verificação

| O que testar | Resultado esperado |
| --- | --- |
| ENEM → 2023 → 2º dia → Matemática → 136 | A prévia leva à página da prova. Voltar conserva o ano e a área. |
| 1º dia → Espanhol → 01 | A referência aponta para a página 4. As primeiras cinco posições mudam de idioma e o total visível continua 90. |
| Humanas → 46 → A → confirmar → comentário C | A marcação original continua A. O destaque passa de “caminhos” a “a avó bordando”. Avançar permite ler 47 e 48. |
| ENADE → Enfermagem | Cinco edições com destino em PDF. Ao voltar, o termo de busca se conserva. |
| ENADE → Ciência da Computação → 2021 → Componente específico → 20 | Ampliar a prova e fechar com Esc. Responder A. Trocar o valor 15 por 9 reduz a busca binária de duas visitas para uma. |
| POSCOMP → 2024 → Matemática → 05 | Ao confirmar, ligar dois vértices forma um ciclo. Remover a aresta recupera a árvore. |
| Banco → grafo → POSCOMP → Com resolução | Uma questão. Salvar, voltar, recarregar e abrir Salvas. |
| Concursos → Língua portuguesa → B | “Ainda que” substitui “Embora”. Avançar leva a Raciocínio lógico. Os treinos são autorais. |

O teste usa Chromium via Playwright. `CHROME` seleciona outro executável compatível. Para repetir a matriz com movimento reduzido e gerar as capturas de referência em separado, rode

```sh
for size in "320 568" "360 740" "390 844" "430 932" "768 1024" "1440 900"; do
  node tests/fluxo.mjs $size || exit 1
done
CAPTURAS=1 npm test
```

Os testes verificam comportamento, estado de controles, favoritos após recarga, teclado, diálogo e largura do painel principal. A verificação de largura não identifica todo recorte interno. Inspecione o texto, as margens e os quadros da gravação. Para a próxima rodada, teste com teclado virtual, VoiceOver, Safari de iPhone e Android de entrada.

### Regravar os filmes

O navegador recebe eventos de toque reais via automação. Um relógio de captura avança as animações CSS. As pausas de leitura e o círculo translúcido de toque pertencem ao roteiro. O tempo de reprodução não mede desempenho do dispositivo. Requer FFmpeg com libx264 e um build concluído.

```sh
for id in 01-enade 02-enem 03-questoes 04-concursos; do
  DPR=3 node tests/gravar.mjs "$id" || exit 1
  ffmpeg -y -i "resultados/$id.mp4" -vf 'scale=780:1688:flags=lanczos,format=yuv420p' -c:v libx264 -preset fast -crf 23 -an -movflags +faststart "resultados/$id-git.mp4"
done
```

Use `DPR=1` para conferir o roteiro rapidamente. Os originais usam 390 × 844 pixels CSS com densidade 3, H.264 e 30 quadros por segundo. As cópias para revisão no Git usam 780 × 1.688. O vídeo 00 usa o gravador do projeto irmão.

## De onde vêm os dados

Os JSONs necessários ao build já estão em [src](src/). Há 96 documentos e 18 com índices por questão. Os outros 78 são destinos de prova inteira. O arquivo [volumes.json](src/volumes.json) contém identificador, família, ano, recorte da edição, URL, nome de capa e hash quando disponível. [referencias.json](src/referencias.json) contém identificador do documento, número, primeira página, área, prévia de até 150 caracteres mais reticências e idioma. Prévia truncada é texto de descoberta. Para conferir o enunciado, abra a prova.

- **ENEM.** Cadernos azuis impressos da aplicação regular de 2021, 2023 e 2024. As seis capas reproduzem a primeira página de cada PDF. Os arquivos usados na extração vieram deste [espelho da aplicação regular](https://github.com/Coral-math/Provas-e-gabaritos-Enem/tree/4931a7a5bdc977d263cd81a6e19044385873b54d). O catálogo aponta ao Inep. Em 2021 os trechos textuais foram suprimidos por problemas de codificação. O item 46, o recorte do bordado e os comentários das questões 46 a 48 vieram do estudo Retratos. A transcrição em [retratos.ts](src/retratos.ts) mantém os créditos.
- **ENADE.** [Fontes por curso](../../../data/enade-2027-sources.json), [provas e documentos](../../../data/official-sources.json) e [relatórios de extração](../../../data/question-reports/). As capas de Computação são de 2017 e 2021. O recorte da Q20 é da página 29 do bacharelado em 2021. O filtro de indexação restringe a amostra aos itens objetivos.
- **POSCOMP.** [Metadados e procedência](../../../data/poscomp-sources.json). Há duas URLs da SBC e um espelho para a prova de 2025. A Q05 de 2024 está na página 2. A árvore e a aresta adicional fazem parte da explicação criada para o exercício.
- **Concursos.** Três exercícios criados para o laboratório. A ilustração de Brasília localiza a família. Ela não atribui uma banca, um edital ou uma data fictícia à atividade.
- **Arte.** As quatro paisagens originais de abertura foram geradas para este estudo e reunidas em [atlas.webp](src/assets/atlas.webp). Servem à navegação. Nenhuma delas reconstrói prova, fórmula ou figura oficial. As fontes Manrope e Source Serif 4 acompanham [as licenças](src/assets/OFL.txt) [OFL](src/assets/OFL-serif.txt). Antes de distribuir em produção, revisar as condições de uso de cada fonte documental e os créditos de terceiros.

Para repetir a extração com Python 3 e PyMuPDF 1.26.6, monte um diretório com `2021-1.pdf`, `2021-2.pdf` e os demais pares de 2023 e 2024. No espelho acima, dentro de cada ano e de “Aplicação regular”, os nomes terminam em `D1_CD1.pdf` e `D2_CD7.pdf`. Confira os hashes de origem antes de substituir a amostra. A regeneração escreve os dois arquivos JSON, mantendo as imagens já existentes.

```sh
python tools/indexar.py /caminho/para/pdf ../../../data
python tools/auditar.py --csv fila.csv
```

A auditoria funciona sem PyMuPDF e sem os PDFs. Ela verifica chaves únicas, páginas positivas, idioma, coberturas numéricas de ENEM e POSCOMP, capas referenciadas e destinos HTTPS. Agrupa as prévias idênticas para inspeção humana. Não valida o conteúdo dos links externos nem infere gabarito ou equivalência entre provas. Um grupo repetido pode ter textos motivadores iguais com perguntas diferentes. O CSV é uma fila temporária para quem fizer a revisão.

## Organização técnica

| Arquivo | Responsabilidade |
| --- | --- |
| [acervo.ts](src/acervo.ts) | Montagem do índice, busca normalizada, vínculo de atividades e separação dos autorais. |
| [acervo.component.ts](src/acervo.component.ts) | Seleção, pilha da navegação, restauração da rolagem, favoritos, leitura e cálculo do caminho da busca. |
| [acervo.component.html](src/acervo.component.html) e [estilos](src/acervo.component.css) | Componentes visuais do estudo, evidência no texto, diagrama SVG e interação por toque. |
| [build.mjs](build.mjs) | Empacotamento offline após compilação AOT. A produção deve carregar só os recursos necessários à rota. |
| [fluxo.mjs](tests/fluxo.mjs) e [gravar.mjs](tests/gravar.mjs) | Regressões da jornada e roteiro dos filmes. |

A estante desta amostra acomoda três anos por vez. Os botões e as trocas de dia pressupõem pares completos de cadernos do ENEM. Para o catálogo real, paginar os anos, listar explicitamente aplicações e cores, desabilitar combinações ausentes e preservar a identidade de cada versão no link. Substituir a pilha local por rotas profundas com restauração de busca e posição. A tela larga ainda é uma coluna de leitura com uma abertura em duas colunas. Essa decisão precisa ser testada antes de desenhar um ambiente de trabalho de desktop.
