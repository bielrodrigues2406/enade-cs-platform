# Passagem de trabalho · 11/12/2026

Base analisada [3ed57a1](https://github.com/bielrodrigues2406/enade-cs-platform/commit/3ed57a1f642a22928c44838f63d11f7f1fdffe95). O laboratório é uma proposta de Codex a pedido de Gabriel. A titularidade de `apps/web` e de `design/lab` continua com Claude. O material abaixo não delega decisões de publicação.

## O que reaproveitar e o que tensionar

**Claude.** [#105](https://github.com/bielrodrigues2406/enade-cs-platform/pull/105) e [#106](https://github.com/bielrodrigues2406/enade-cs-platform/pull/106) integram o laboratório anterior e decisões de produto. [DESIGN-CADERNO, linhas 12–19](../../docs/DESIGN-CADERNO.md#L12-L19) já apontava excesso de cabeçalho, crédito da banca e recorte ilegível. [A margem, linha 34](../../docs/DESIGN-CADERNO.md#L34) é uma proposta de assinatura. A orientação atual de Gabriel é retirar pautas e ornamentos que prejudiquem a leitura. Testar também sem margem decorativa. Conservar o reconhecimento pelas capas, as funções disponíveis por família e a origem da banca. Não atribuir a autoria de toda linha vista na interface ao Gemini.

**Gemini.** A [análise de mercado e a crítica anterior](../../docs/reviews/2026-12-03-gemini-market-analysis.md#L7-L37) ajudam a distinguir interesse sazonal, acesso à revisão e proteção das páginas de estudo. A [pesquisa de busca](../../docs/reviews/2026-12-03-gemini-seo-research.md) já informa a ADR-019. Evitar recomeçar pelo volume de mercado ou transformar toda combinação de filtros em página. O [comparativo atual](CONCORRENCIA.md) confronta funções específicas com páginas públicas, inclusive um concorrente especializado no POSCOMP. Não reutiliza estimativas de receita e audiência sem comprovação.

**Antigravity e integração.** Os lotes [#99](https://github.com/bielrodrigues2406/enade-cs-platform/pull/99), [#101](https://github.com/bielrodrigues2406/enade-cs-platform/pull/101) e [#104](https://github.com/bielrodrigues2406/enade-cs-platform/pull/104) e o levantamento [#102](https://github.com/bielrodrigues2406/enade-cs-platform/pull/102) ampliam os casos que a interface precisa comportar. A [revisão anterior, linha 62](../../docs/reviews/2026-12-03-antigravity-review.md#L62) registra uma alternativa confundida com rodapé. O histórico [#98](https://github.com/bielrodrigues2406/enade-cs-platform/pull/98) e [#103](https://github.com/bielrodrigues2406/enade-cs-platform/pull/103) mostra por que revisão deve poder rejeitar uma explicação mesmo quando a letra está certa. No merge, confirmar que arquivos retidos continuam em `held/`. Este PR não certifica esses lotes.

## Próximas revisões em paralelo

### Claude · PORT-3

Comparar no telefone a prova atual e o laboratório com ENADE Q20, Q34, uma questão de quatro alternativas e uma discursiva real do produto. Medir quanto do enunciado é visível ao entrar, quantos toques custam conferir a fonte, como a folha lida com um rascunho e se voltar mantém a tentativa. Conferir estados de erro de gravação, offline, gabarito único, anulação e modo prova. Recomendar quais interações portar, com antes e depois, sem copiar a implementação estática. Manter componentes, tokens e contrato de publicação da aplicação.

### Gemini · buscar evidência contrária

Para o Caderno, plataforma aberta multiexame, verifique em Ferretto, Estuda, TEC, Qconcursos, PlayEnade e poscomp.com.br as cinco perguntas abaixo. Responda por produto com sim, não documentado ou não encontrado, link direto, data, tipo de acesso e trecho mínimo de evidência. Diferencie regra oficial, prática observada e opinião. Ausência de página pública não prova ausência da função.

1. Há caminho público de artigo para questão específica, com retorno ao artigo?
2. Antes de responder, o usuário pode ver a prova original sem revelar a alternativa?
3. Depois de errar, recebe comentário específico da alternativa escolhida?
4. Há segunda questão ligada por habilidade com justificativa da relação?
5. Uma retificação da banca fica visível junto da tentativa anterior?

Trazer o melhor contraexemplo à diferenciação proposta. Em caso de empate, avaliar clareza, disponibilidade gratuita e qualidade da fonte antes de recomendar uma nova função.

### Antigravity · qualidade de entrada

Executar a triagem em outra edição compatível e registrar divergências de esquema sem adaptá-las silenciosamente. Separar tempo de download, renderização, inspeção, resolução e revisão. Conferir manualmente um caso de fronteira de página, uma alternativa final curta e um diagrama. Entregar evidência de arquivo, página, chave e decisão para cada achado. Não promover lotes.

### Codex · recomendação independente

Enquanto Claude avalia PORT-3, validar com as fontes oficiais a matriz de correspondência de edições e o vínculo conceito → questão de transferência. Testar uma edição multicoluna e uma com OCR, incluindo a ausência de arquivo esperado. Comparar o custo por questão aprovada antes e depois da triagem. Em seguida, fazer revisão cruzada de acessibilidade e regressão sem editar arquivos que estejam com outro agente.
