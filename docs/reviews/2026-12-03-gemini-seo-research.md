# Pesquisa do Gemini: SEO das páginas de questão e auditoria de fontes (03/12/2026)

Proveniência: resposta do Gemini aos dois prompts de [COLLABORATION §9](../COLLABORATION.md#9-pesquisa-externa-com-o-gemini), enviada por Gabriel em 03/12/2026.
- **Parte 1:** auditoria das fontes da [análise de mercado](2026-12-03-gemini-market-analysis.md).
- **Parte 2:** regras do Google para a página pública por questão da [ADR-019](../ADR-019-public-question-pages.md).

Os trechos citados e as URLs vêm do Gemini. O Claude conferiu por conta própria o que está marcado abaixo. O restante segue como afirmação do Gemini.

## Leitura crítica (Claude, 03/12/2026)

### Parte 2 — o que muda na ADR-019

| Tema | O que o Gemini afirma | Conferência | Efeito na ADR-019 |
| --- | --- | --- | --- |
| Dados estruturados | FAQ, Course Info, Learning Video e outros tipos deixaram de gerar resultado enriquecido. `QAPage` exige respostas enviadas por usuários. Education Q&A exige cartões didáticos (`Flashcard`). | **Confere.** As fontes independentes estão no fim deste documento. Não houve fonte primária para a retirada de "Practice problems". | Só `BreadcrumbList`, igual à trilha visível na página. Nenhum tipo de questão ou quiz. |
| Resposta atrás de "ver resposta" | Conteúdo em acordeão ou aba que alterna visibilidade não é texto oculto abusivo. Marcação só nos dados estruturados, sem texto visível, é proibida. O Googlebot não clica para carregar conteúdo. | **Confere** com as políticas de spam e as diretrizes de dados estruturados que o Claude conhece (até meados de 2026). | O gabarito vai num `<details>` presente no HTML do servidor e no DOM da web. Nunca é carregado só no clique e nunca fica só no JSON-LD. |
| Canonical | Canonical autorreferente no HTML do servidor, sem troca por JavaScript. Duplicata usa `rel=canonical` e não `noindex`. O sitemap lista só URLs canônicas. | **Confere** com a documentação de canonicalização. | Mantém o item 7. A web não altera o canonical. A edição de licenciatura mantém suas páginas, com canonical para a de bacharelado quando o texto é igual. |
| Questão em imagem | Usar `<img>` com `alt`, texto em volta e transcrição no HTML. Não usar `background-image`. | **Confere.** | A prévia do servidor traz o recorte em `<img>` com `width` e `height`, e a transcrição em texto. |
| SPA e renderização | Preferir HTML do servidor ou hidratação à renderização só no cliente. A renderização dinâmica por user-agent é paliativo. | **Confere.** | O servidor entrega o mesmo HTML a qualquer visitante, com uma prévia da página no corpo. Não há HTML por user-agent. |
| Sitemap | Limites de 50 MB e 50 mil URLs. `priority` e `changefreq` são ignorados. `lastmod` só vale para mudança real. Extensão de imagem com até 1.000 por URL. | **Confere.** | Índice com um arquivo por trilha. `lastmod` vem da publicação da versão atual. Sem `priority` nem `changefreq`. |
| Conteúdo fino | Muitas páginas são aceitas se forem úteis. O risco está em páginas vazias e em texto de IA em massa sem revisão. | **Confere** com a política de abuso de conteúdo em escala. | Reforça a decisão (b): a explicação assistida por IA fica fora do HTML indexável. Também reforça que só entram questões oficiais publicadas. |
| Core Web Vitals | LCP até 2,5 s, INP abaixo de 200 ms, CLS abaixo de 0,1. | **Confere.** | `width` e `height` em toda imagem. A prévia do servidor pinta antes do JavaScript. |

**Onde a leitura diverge da recomendação.** O Gemini sugere Angular SSR com hidratação ou geração estática. A ADR-019 escolhe um HTML de prévia gerado pela API, pelos motivos abaixo. Esses motivos estão registrados na ADR.
- O `App` ainda concentra as telas em sinais soltos (revisão do #77, achado 6).
- Componentes leem `window` e `localStorage` na inicialização.
- A prévia cobre os robôs que não executam JavaScript e não muda a web.

A migração para Angular SSR fica como evolução possível, não como pré-requisito.

### Parte 1 — o que muda na análise de mercado

- **17 áreas do Edital 160/2026: lista confirmada.**
  - Duas fontes independentes trazem a mesma lista: a notícia do Inep citada pelo Gemini e a leitura primária do `PAN-ENADE1` (#78).
  - O edital seleciona **elaboradores e revisores de itens** e não define as áreas avaliadas do ENADE 2027.
  - A portaria ou o edital do ENADE 2027 ainda não saiu. É a mesma ressalva feita à frase "confirmou as 17 áreas de avaliação" em `docs/ENADE-2027-EXPANSION.md` §2.
- **ENADE 2023: 406.294 inscritos; 1.155 IES privadas (85,7%) e 192 públicas.** Confirmado na apresentação do Inep, segundo o Gemini.
- **Preços de concorrentes:**
  - Os de páginas oficiais foram mantidos com data de acesso. Seguem sem captura própria do projeto.
  - Medway e MedCof foram retirados: não há página oficial de preço.
- **MP 1.370/2026: convertida na Lei nº 15.527/2026**, que institui o ENAMED.
- **Cursos de Medicina:** 107 com conceito 1 e 2. Os 99 sob supervisão do MEC receberam medidas cautelares.
- **Plano de Monitoramento 2026–2027:** IES com CI e IGC 4 podem ampliar vagas em até 50%; com CI e IGC 5, em até 70%.
- **"90% de aceitação" da MAIA:** dado do próprio Gran, publicado em blog. Não é medição independente.
- **Números descartados:**
  - "15% a 30% de questões clínicas obsoletas": sem fonte;
  - "conversão de doações de 0,3% a 0,8%": sem fonte.

  Não devem ser citados como referência.

## Fontes independentes da conferência do Claude

- [Google Search Central — Simplifying the search results page (12/06/2025)](https://developers.google.com/search/blog/2025/06/simplifying-search-results)
- [Google Search Central — Update on our efforts to simplify the search results page (11/2025)](https://developers.google.com/search/blog/2025/11/update-on-our-efforts)
- [Search Engine Land — Google to no longer support FAQ rich results](https://searchengineland.com/google-to-no-longer-support-faq-rich-results-476957)
- [Search Engine Roundtable — Google drops FAQ rich results](https://www.seroundtable.com/google-drops-faq-rich-results-41298.html)
- [Search Engine Land — practice problems among the features to be removed](https://searchengineland.com/google-to-remove-more-search-features-including-practice-problems-nutrition-facts-nearby-offers-and-more-464255) (fonte secundária)

## Texto original (Gemini)

Transcrito como enviado. Só os títulos das partes foram marcados como títulos.

Gabe, abaixo estão as respostas separadas para os dois blocos. Tudo o que não pôde ser verificado em fonte primária ou página oficial está marcado explicitamente como "não encontrado" ou "sem fonte", e os preços sem página oficial própria foram retirados da tabela.

### Parte 1: Auditoria de Fontes do Relatório de 03/12/2026

| Afirmação | Status | URL | Data de acesso | Trecho citado |
|---|---|---|---|---|
| 1. As 17 áreas do Edital Inep nº 160/2026 (14 bacharelados e 3 cursos superiores de tecnologia) | Confirmada | Inep - Notícia Edital 160/2026 | 03/12/2026 | "Ao todo, a seleção contempla 17 áreas, sendo 14 de bacharelado: agronomia, biomedicina, educação física, enfermagem, engenharia florestal, farmácia, fisioterapia, fonoaudiologia, medicina veterinária, nutrição, odontologia, serviço social, turismo e zootecnia; e três de cursos superiores de tecnologia: estética e cosmética, gastronomia e radiologia." |
| 2a. Publicação oficial das áreas avaliadas e calendário do ENADE 2027 | Não publicado (não encontrado) | Inep - Notícias ENADE | 03/12/2026 | Não encontrado. Até 03/12/2026, o portal do Inep exibe apenas o Edital nº 160/2026 de seleção de elaboradores/revisores de itens (publicado em 21/10/2026), sem portaria ou edital de áreas avaliadas e calendário do ENADE 2027. |
| 2b. Data de publicação do edital do ENADE 2025 | Confirmada (30/05/2025) | Inep - Edital ENADE 2025 | 03/12/2026 | "O Instituto Nacional de Estudos e Pesquisas Educacionais Anísio Teixeira (Inep) publicou, no Diário Oficial da União (DOU) desta sexta-feira, 30 de maio [de 2025], o Edital nº 57, que apresenta as diretrizes [...] do Exame Nacional de Desempenho dos Estudantes (Enade) 2025." |
| 2c. Data de publicação do edital do ENADE 2026 | Confirmada (27/04/2026) | Inep - Notícias ENADE | 03/12/2026 | "Inep publica diretrizes e cronogramas do Enade 2026, que orientarão as ações das IES. 27/04/2026 - O edital detalha os prazos para inscrições, aplicação das provas teóricas, avaliação da prática para as licenciaturas e divulgação dos resultados, divididos por modalidade do Exame." |
| 3. Inscritos no ENADE 2023 e divisão entre IES públicas e privadas | Confirmada (406.294 inscritos; 1.155 IES privadas e 192 públicas) | Inep - Apresentação ENADE 2023 | 03/12/2026 | "406.294 INSCRITOS. Bacharelados: 379.533 inscritos. Tecnológicos: 26.761 inscritos. [...] 1.155 IES Privadas (85,7%) [...] 192 IES Públicas (14,3%)." |
| 4. Preço QConcursos (Ilimitado Avançado: R$ 59,90 mensal; 12x R$ 34,90 anual ou R$ 376,92 à vista) | Confirmada | QConcursos - Assinatura Avançado | 03/12/2026 | "Anual. 12 meses de acesso. 12x R$ 34,90 ou R$ 376,92 à vista. [...] Semestral. 6x R$ 45,80 ou R$ 247,32 à vista. [...] Mensal. R$ 59,90/mês." |
| 4. Preço Tec Concursos (Padrão R$ 39,90/mês; Avançado R$ 79,80/mês; promo Black 2026 anual 12x R$ 31,90 e 12x R$ 49,90) | Confirmada | Tec Concursos - Assinar e Blog Black 2026 | 03/12/2026 | "Padrão. R$ 39,90 a cada 30 dias. [...] Avançado. R$ 79,80 a cada 30 dias." / Black 2026: "1 ano por 12x de R$ 31,90, ou R$ 382,90 à vista" (Padrão) e "1 ano por 12x de R$ 49,90, ou R$ 598,80 à vista" (Avançado). |
| 4. Preço Gran Questões (Básico 12x R$ 9,90/R$ 19,80; Premium 12x R$ 19,90/R$ 39,80; Ilimitada 12x R$ 59,90/R$ 149,90) | Confirmada | Gran Questões - Assinatura | 03/12/2026 | "Básico [...] 12x R$ 19,80 50% OFF. 12x R$ 9,90. [...] Premium [...] 12x R$ 39,80 50% OFF. 12x R$ 19,90. [...] Assinatura Ilimitada [...] 12x R$ 149,90 60% OFF. 12x R$ 59,90." |
| 4. Preço Estratégia Concursos (Básica anual 12x R$ 109,90; Premium anual 12x R$ 219,90) | Confirmada | Estratégia Concursos - Assinaturas | 03/12/2026 | "Valor da Assinatura Básica Anual: 12x R$ 109,90. [...] Valor da Assinatura Premium Anual: 12x R$ 219,90." |
| 4. Preço Estratégia MED (Banco Semestral + Sprint ENAMED/ENARE: 12x R$ 287,12 ou R$ 3.100,95 à vista; Extensivo 12m retirado por ser fonte secundária) | Corrigida (mantido apenas produto com página oficial) | Estratégia MED - Banco Semestral + Sprint | 03/12/2026 | "Banco de Questões Semestral + Sprint ENAMED / ENARE. de: 12x R$ 382,83 por R$ 287,12 ou R$ 3.100,95 à vista." (Os valores do Extensivo 12m haviam sido extraídos de comparativos de terceiros e são retirados). |
| 4. Preço SanarFlix (Mensal R$ 64,90; Anual 12x R$ 49,90; Bianual R$ 46,90/mês) | Confirmada | SanarFlix - Assine | 03/12/2026 | "Especialista. 12 meses de acesso (plano anual) R$ 49,90/mês. [...] Mestre. 24 meses de acesso (plano bianual) R$ 46,90/mês. [...] Visitante. 1 mês de acesso (plano mensal) R$ 64,90/mês." |
| 4. Preço MedQ (Mensal R$ 297; Anual 12x R$ 74,75 ou R$ 897 à vista) | Confirmada | MedQ - Planos | 03/12/2026 | "Mensal. R$ 297/mês. [...] Plano anual por: De R$ 1.297 por apenas 12x R$ 74,75 ou R$ 897 à vista." |
| 4. Preços Medway e MedCof (R$ 8.997 e R$ 9.597) | Sem página oficial própria (retirados) | Não encontrado em página oficial de preços | 03/12/2026 | Não encontrado nas páginas oficiais de Medway e MedCof (haviam sido citados a partir de comparativo de terceiros em resiprova.com). Retirados da tabela. |
| 4. Preço Passei Direto (Anual R$ 19,90/mês ou R$ 238,80 à vista; Mensal App Store R$ 59,90) | Confirmada | Passei Direto - Oferta Premium e App Store | 03/12/2026 | "O valor de R$19,90/mês é referente ao plano anual, cobrado de forma recorrente" / "ou R$238,80 à vista." / App Store: "Plano Mensal R$ 59,90." |
| 4. Preço Responde Aí (Anual 12x R$ 25,90/mês) | Confirmada | Responde Aí - Planos | 03/12/2026 | "Anual. via pix ou cartão em até 12 vezes s/ juros! R$ 25,90 /mês." |
| 4. Preço Estuda.com (Estuda Questões 12x R$ 28,75; plano completo 12x R$ 44,90) | Confirmada | Estuda.com - Planos | 03/12/2026 | "Estuda Questões [...] De R$750,00 por: 12x de R$ 28,75. [...] De R$878,40 por: 12x de R$ 44,90." |
| 4. Preço Triunfa Med (Mensal R$ 49,90; Anual R$ 449,90) | Confirmada | Triunfa Med - Curso ENAMED | 03/12/2026 | "Premium PRO, R$ 49,90/mês ou R$ 449,90 no anual (R$ 37,49/mês)." |
| 5a. MP 1.370/2026 | Confirmada e atualizada (convertida na Lei nº 15.527/2026) | Planalto - MPV 1.370/2026 e Congresso Nacional | 03/12/2026 | "MEDIDA PROVISÓRIA Nº 1.370, DE 19 DE JUNHO DE 2026 [...] Convertida na Lei nº 15.527, de 2026 [...] Fica instituído o Exame Nacional de Avaliação da Formação Médica – Enamed, com a finalidade de aferir a proficiência dos estudantes de graduação em Medicina e avaliar os cursos de graduação em Medicina." |
| 5b. Sanções do MEC a 99 cursos de Medicina após o ENAMED | Confirmada (com nuance: 107 cursos com notas 1 e 2, 99 sob supervisão do MEC sofreram medidas cautelares) | MEC - Notícia Fies/Enamed e G1 - Decisão STJ | 03/12/2026 | MEC: "As outras 99 formações obtiveram conceito Enade nas faixas 1 e 2 [...] o que resultou em medidas cautelares a serem tomadas pela pasta." G1: "13 faculdades teriam que reduzir pela metade o número de vagas e também ficariam suspensos do Fies [...] 33 faculdades teriam que reduzir em 25% [...] 45 faculdades não poderiam mais aumentar o número de vagas." |
| 5c. Plano de Monitoramento 2026-2027 (aumento de +50% a +70% de vagas para conceito 4 ou 5) | Confirmada | MEC - Plano de Monitoramento 2026-2027 (PDF) | 03/12/2026 | "Concessão de autonomia para aumento de vagas: prevê a possibilidade de que as IES aumentem em até 50% o número de vagas em cursos de graduação já reconhecidos, sem necessidade de autorização do MEC, desde que tenham CI e IGC igual ou maior a quatro. Para as que tiverem CI e IGC iguais a 5, podem aumentar em até 70%." |
| 5d. "90% de aceitação" da MAIA (Gran Questões) | Confirmada (dado autodeclarado pelo Gran em blog institucional) | Blog Gran Cursos Online | 03/12/2026 | "Em sua data de lançamento, as questões comentadas por IA já possuíam um nível de 90% de aceitação das respostas." (Publicado em 26/03/2026). |
| 5e. "15% a 30% de questões clínicas obsoletas" | Sem fonte | Não encontrado | 03/12/2026 | Não encontrado. Foi estimativa analítica sem estudo empírico primário citado; deve ser descartada como número de referência. |
| 5f. "Conversão de doações de 0,3% a 0,8%" | Sem fonte | Não encontrado | 03/12/2026 | Não encontrado. Foi estimativa analítica sem benchmark primário publicado para o Brasil; deve ser descartada como número de referência. |

### Parte 2: SEO Técnico para Páginas de Questão do Caderno CC (Dezembro de 2026)

**1. Dados estruturados para questões de prova (ativos vs. descontinuados em 2025-2026)**

Recomendação objetiva: Não implemente Practice problems (Quiz de exercícios), FAQPage, Course Info nem Learning Video, pois foram descontinuados pelo Google entre junho de 2025 e maio de 2026. Para uma página pública de questão oficial sem fórum aberto de respostas submetidas por usuários, não use QAPage nem force Education Q&A (que exige explicitamente eduQuestionType: "Flashcard"). Use apenas BreadcrumbList e WebPage (ou LearningResource apenas para semântica geral, sem expectativa de rich result), e só adote QAPage se no futuro o Caderno CC permitir que usuários enviem e votem em resoluções na própria página.

Regra oficial do Google: Em junho/setembro de 2025, o Google descontinuou o suporte de resultados enriquecidos para Book Actions, Course Info, Claim Review, Estimated Salary, Learning Video, Special Announcement e Vehicle Listing. Em janeiro de 2026, removeu a documentação e o suporte do tipo Practice problems (Quiz para exercícios). Em maio de 2026, descontinuou o recurso de resultado enriquecido FAQ (FAQPage). Permanecem ativos em dezembro de 2026: (a) Education Q&A, expandido para português em abril de 2025 e válido em todas as regiões onde a Pesquisa Google está disponível (incluindo Brasil), porém restrito a páginas de cartões didáticos onde todas as perguntas usam eduQuestionType: "Flashcard" e a pergunta é imediatamente visível no HTML (não presa em PDF); (b) QAPage, válido globalmente, mas exige exatamente uma Question sob mainEntity e permite uso apenas quando usuários podem enviar respostas alternativas (proibido para páginas com resposta única editorial sem contribuição de usuários); e (c) LearningResource, documentado como complemento na página inicial para MathSolver (ou em conjunto com CreativeWork em paywall), não como rich result autônomo de questão de prova.

Prática observada em concorrentes: Inspeção direta do JSON-LD bruto nas páginas de questão de QConcursos, Tec Concursos, Passei Direto e Estuda.com: não encontrado (acesso direto ao HTML fonte bloqueado nesta ferramenta). No índice de busca, páginas individuais como Passei Direto operam como páginas de pergunta com respostas de usuários (o que se alinha ao requisito de QAPage), enquanto QConcursos exibe comentários de usuários na página.

Opinião: Forçar eduQuestionType: "Flashcard" em uma questão de múltipla escolha do ENADE/POSCOMP viola a semântica da diretriz e gera risco desnecessário de ação manual de dados estruturados. Em dezembro de 2026, o ganho real de SEO para questões de prova vem de HTML limpo, título/enunciado indexáveis e velocidade, não de rich results educacionais que o Google vem encolhendo.

Fontes (acesso em 03/12/2026): Google Search Central Blog - Simplifying the search results page (12/06/2025, atual. 08/09/2025); Google Search Central Blog - Update on our efforts (05/11/2025); Google Search Documentation Updates (atual. 02/12/2026); Education Q&A Structured Data (atual. 16/09/2026); QAPage Structured Data (atual. 16/09/2026); MathSolver / LearningResource (atual. 16/09/2026).

**2. Resposta oculta atrás de "ver resposta" vs. cloaking vs. só nos dados estruturados**

Recomendação objetiva: Mostrar o gabarito atrás de um elemento interativo legítimo de interface (como `<details>`/`<summary>` ou acordeão "Ver gabarito" já presente no DOM) é aceito pelo Google e não configura cloaking nem texto oculto malicioso. Por outro lado, nunca coloque o gabarito ou a explicação apenas no JSON-LD se o texto não existir para o usuário na página (ou se só for carregado via requisição após o clique, impedindo o Googlebot de vê-lo).

Regra oficial do Google: As políticas de spam do Google definem explicitamente que acordeões, abas (accordion or tabbed content that toggle between hiding and showing additional content) e tooltips que alternam visibilidade para melhorar a experiência do usuário não configuram abuso de texto oculto, e cloaking exige intenção de exibir conteúdo diferente para motores de busca e humanos para manipular rankings. Já as diretrizes gerais de dados estruturados proíbem expressamente marcar conteúdo invisível ao leitor: "Don't mark up content that is not visible to readers of the page. For example, if the JSON-LD markup describes a performer, the HTML body must describe that same performer." Além disso, na indexação mobile-first, o Googlebot não clica em botões para disparar carregamento sob demanda de conteúdo que não esteja no DOM inicial.

Prática observada em concorrentes: O QConcursos exibe o enunciado e alternativas no HTML público, deixando gabarito e comentários em abas/interações na página; já o Estuda.com oculta a resposta atrás de cadastro obrigatório ("Cadastre-se grátis e veja a resposta correta!").

Opinião: Usar `<details><summary>Ver gabarito oficial</summary>...</details>` renderizado no HTML do servidor resolve os dois mundos: o aluno não toma spoiler visual ao abrir a questão e o Googlebot lê o gabarito oficial no DOM sem precisar simular clique, mantendo total paridade entre usuário e rastreador.

Fontes (acesso em 03/12/2026): Spam Policies for Google Web Search (atual. 23/11/2026); General Structured Data Guidelines; Prepare for mobile-first indexing.

**3. Questão compartilhada em múltiplas modalidades/edições e versões editoriais (canonical vs. noindex)**

Recomendação objetiva: Crie uma única URL canônica por questão (ou por ocorrência principal) com `<link rel="canonical">` autorreferencial entregue diretamente no HTML do servidor (nunca alterado via JavaScript no cliente). Se a mesma questão existir sob outra rota (por exemplo, um caderno compartilhado entre BCC e Engenharia de Computação ou uma variação editorial menor), use rel="canonical" apontando para a URL principal e não misture noindex com rel="canonical". Reserve noindex apenas para páginas que nunca devem aparecer na busca (como rotas de simulado ativo, filtros combinados ou rascunhos).

Regra oficial do Google: O Google recomenda explicitamente usar `<link rel="canonical">` (incluindo canonical autorreferencial na própria página canônica) e desaconselha usar noindex para resolver duplicidade interna: "We don't recommend using noindex to prevent selection of a canonical page within a single site, because it will completely block the page from Search. rel='canonical' link annotations are the preferred solution." Para SPAs ou páginas com JavaScript, o Google determina que o rel="canonical" deve ser especificado no HTML fonte e que o JavaScript não deve alterá-lo. Além disso, o sitemap deve listar apenas as URLs canônicas, e os links internos devem apontar consistentemente para elas.

Prática observada em concorrentes: Plataformas como QConcursos e Tec Concursos (que gera URLs como tecconcursos.com.br/questoes/1223247) usam um identificador único global por questão independentemente de quantos cadernos ou filtros a referenciem. A verificação direta da tag canonical no HTML bruto desses sites: não encontrado.

Opinião: Modelar a URL da questão por um identificador canônico estável (com metadados de todas as provas/modalidades onde ela apareceu listados na própria página, em vez de clonar a página para cada curso do mesmo caderno compartilhado) elimina a duplicidade na raiz e concentra todos os sinais de busca em uma única URL.

Fontes (acesso em 03/12/2026): How to specify a canonical URL with rel="canonical" and other methods (atual. 10/07/2026).

**4. Questão em imagem (fórmula, figura, tabela): indexação, alt text, transcrição, MathML e LaTeX**

Recomendação objetiva: Nunca publique o enunciado ou alternativas apenas como imagem. Embuta figuras, diagramas e recortes oficiais usando a tag HTML padrão `<img>` (nunca CSS background-image), com alt descritivo e conciso, nome de arquivo semântico, texto circundante relevante e transcrição textual fiel da tabela ou legenda no HTML da página. Para fórmulas matemáticas, renderize em HTML/MathML ou KaTeX com texto acessível no DOM; não confie em código LaTeX cru nem em OCR de imagem para ranquear buscas por enunciado.

Regra oficial do Google: O Google indexa imagens nos formatos BMP, GIF, JPEG, PNG, WebP, SVG e AVIF, desde que descobertas via elementos HTML `<img>` (o Google não indexa imagens inseridas via CSS background-image). O Google usa o atributo alt, o nome do arquivo e, crucialmente, o texto HTML próximo à imagem e o conteúdo textual da página para entender o assunto da imagem. Quanto a arquivos matemáticos, o Google lista .tex (TeX/LaTeX) entre os tipos de arquivo planos indexáveis, e aceita LaTeX ou AsciiMath como string de entrada na marcação MathSolver; porém, documentação oficial específica sobre indexação de MathML em páginas HTML comuns na busca web: não encontrado.

Prática observada em concorrentes: Não encontrado (não foi possível inspecionar o DOM de fórmulas de concorrentes nesta sessão).

Opinião: Como estudantes pesquisam questões colando trechos do enunciado ou termos de tabelas/diagramas no Google, transcrever tabelas em HTML semântico (`<table>`) e fornecer texto alternativo e legenda descritiva para gráficos/autômatos/circuitos do ENADE e POSCOMP é o que garante captura de tráfego orgânico, além de acessibilidade real.

Fontes (acesso em 03/12/2026): Image SEO Best Practices (atual. 02/03/2026); File Types Indexable by Google (atual. 03/02/2026); Math Solver Structured Data (atual. 18/12/2025).

**5. Renderização de JavaScript em SPA Angular em 2026**

Recomendação objetiva: Não dependa de client-side rendering (CSR) puro para o corpo das questões. Já que o seu backend Node/NestJS entrega HTML com título e descrição para as trilhas, evolua para SSR (Angular SSR com hidratação) ou SSG/pré-renderização nas rotas públicas de questão, entregando o enunciado completo, alternativas, `<link rel="canonical">` e links internos já no HTML inicial. Evite "dynamic rendering" (servir HTML diferente por user-agent).

Regra oficial do Google: O Google Search consegue renderizar JavaScript de páginas client-side, mas a documentação oficial alerta explicitamente que existem limitações no processamento de JavaScript na Busca e que páginas CSR podem sofrer problemas de conteúdo não aparecer no HTML renderizado (além de outros buscadores poderem ignorar JS). O Google classifica dynamic rendering apenas como solução paliativa não recomendada e recomenda oficialmente: "Instead, we recommend that you use server-side rendering, static rendering, or hydration as a solution." Documentação oficial do Google dedicada especificamente a Angular em 2026: não encontrado (as diretrizes tratam frameworks JS de forma agnóstica sob SSR/static rendering/hydration).

Prática observada em concorrentes: Páginas de questão do QConcursos, Passei Direto e Estuda.com entregam o enunciado textual diretamente no HTML indexável (o Passei Direto utiliza Next.js com SSR/hidratação, visível na rota de assets /nextjs/).

Opinião: Como questões oficiais do ENADE, PND e POSCOMP mudam raramente após a publicação do gabarito definitivo, páginas estáticas (SSG) ou HTML renderizado no servidor com cache HTTP agressivo (CDN/Nginx) no seu stack NestJS + Angular entregam indexação instantânea, LCP excelente e custo mínimo de CPU.

Fontes (acesso em 03/12/2026): Dynamic Rendering as a workaround (atual. 10/12/2025); Fix Search-Related JavaScript Problems (atual. 18/12/2025).

**6. Sitemaps: limites, índice por edição, lastmod e sitemap de imagens**

Recomendação objetiva: Estruture um arquivo de índice de sitemaps (/sitemap.xml) apontando para sitemaps filhos segmentados por exame/edição (ex.: sitemap-enade-computacao.xml, sitemap-poscomp.xml, sitemap-pnd.xml), mantendo cada arquivo bem abaixo de 50.000 URLs e 50 MB descompactados. Preencha `<lastmod>` apenas quando houver alteração substancial real na questão (como correção editorial, inclusão de gabarito definitivo ou revisão de transcrição), ignore `<priority>` e `<changefreq>`, e adicione tags `<image:image><image:loc>` dentro do próprio sitemap das questões para as figuras/diagramas oficiais.

Regra oficial do Google: Todo sitemap (em qualquer formato) é limitado a 50 MB (não compactado) ou 50.000 URLs; acima disso, deve ser dividido com um arquivo de índice de sitemaps. O Google ignora `<priority>` e `<changefreq>`, e usa `<lastmod>` somente quando o valor é consistentemente verificável e reflete a última modificação significativa do conteúdo principal, dados estruturados ou links (não alterações triviais como ano de rodapé). Para imagens, é permitido tanto criar um sitemap separado quanto embutir a extensão xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" no sitemap principal, com limite de até 1.000 tags `<image:image>` por `<url>`; `<image:loc>` aceita URLs hospedadas em outro domínio (como CDN).

Prática observada em concorrentes: Estrutura interna de sitemaps de QConcursos, Tec Concursos, Passei Direto e Estuda.com: não encontrado.

Opinião: Dividir o índice de sitemaps por exame e edição não é necessário por limite de volume no estágio atual do Caderno CC, mas é excelente operacionalmente porque permite monitorar a taxa de indexação de cada prova separadamente no Google Search Console.

Fontes (acesso em 03/12/2026): Build and Submit a Sitemap (atual. 27/11/2026); Sitemaps de imagem (atual. 20/02/2026); Image SEO Best Practices (atual. 02/03/2026).

**7. Conteúdo fino/duplicado e estrutura de URL/schema dos concorrentes**

Recomendação objetiva: Milhares de páginas de questões oficiais com enunciado completo, alternativas, gabarito oficial, metadados estruturados (prova, ano, área, componente/eixo, taxa de acerto ou contexto da prova) e link para o PDF oficial do Inep/SBC não são automaticamente punidas por spam se servirem utilidade real ao estudante. O risco real é canibalização e baixa diferenciação frente a sites que já indexam o mesmo enunciado público com comentários; evite gerar páginas vazias, enunciados truncados ou explicações rasas geradas em massa sem revisão.

Regra oficial do Google: A política de scaled content abuse (abuso de conteúdo em escala) penaliza a criação de muitas páginas cujo propósito principal é manipular rankings sem agregar valor ao usuário, independentemente de o conteúdo ser gerado por automação, humanos ou IA. A documentação sobre IA generativa reforça que combinar conteúdo de outras fontes sem agregar valor viola as políticas de spam e recomenda revisão factual humana antes de publicar conteúdo assistido por IA.

Prática observada em concorrentes (URLs reais verificadas; schema JSON-LD bruto no HTML não encontrado por restrição de inspeção direta):
- QConcursos: padrão /questoes-de-concursos/questoes/<hash>, exemplo real https://www.qconcursos.com/questoes-de-concursos/questoes/08ebee25-cb. Tipo de schema no HTML bruto: não encontrado.
- Tec Concursos: padrão /questoes/<id-numerico>, exemplos reais citados em caderno oficial do próprio TEC: www.tecconcursos.com.br/questoes/1223247 e www.tecconcursos.com.br/questoes/1343253 (fonte: Caderno público TEC). Tipo de schema no HTML bruto: não encontrado.
- Passei Direto: padrão /pergunta/<id>/<slug-do-enunciado>, exemplo real https://www.passeidireto.com/pergunta/194587697/questao-03-enade-2021-a-computacao-em-nuvem-cloud-computing-pode-ser-definida-co. Tipo de schema no HTML bruto: não encontrado.
- Estuda.com: padrão /questoes/<disciplina>/<slug-prova-assunto-id> sob subdomínio app.estuda.com, exemplo real https://app.estuda.com/questoes/matematica/enem-ppl-2025-estatistica-15412060. Tipo de schema no HTML bruto: não encontrado.

Opinião: Como o enunciado oficial do Inep/SBC é idêntico em todos os sites, seu diferencial de valor para não cair na vala comum de páginas thin/duplicadas é oferecer o que quase ninguém oferece aberto: enunciado limpo + recorte fiel da página original + gabarito definitivo sem paywall + padrão de resposta oficial (nas discursivas) + navegação contextual para a prova inteira e questões do mesmo eixo temático.

Fontes (acesso em 03/12/2026): Spam Policies for Google Web Search (atual. 23/11/2026); Guidance on using generative AI content (atual. 01/12/2026); March 2024 core update and new spam policies.

**8. Limites atuais de Core Web Vitals (LCP, INP e CLS)**

Recomendação objetiva: Garanta que as páginas de questão (especialmente em mobile 4G) fiquem abaixo dos limites de status "Bom" do Google: LCP até 2,5 s, INP menor que 200 ms e CLS menor que 0,1. Em páginas com imagens de questões (gráficos, circuitos, tabelas recortadas), declare explicitamente width e height em toda `<img>` para zerar CLS e use SSR/SSG para manter LCP baixo mesmo em celulares modestos.

Regra oficial do Google: Os limites oficiais vigentes em dezembro de 2026 para uma boa experiência do usuário em Core Web Vitals são: LCP (Largest Contentful Paint) dentro dos primeiros 2,5 segundos do início do carregamento da página; INP (Interaction to Next Paint) inferior a 200 milissegundos; e CLS (Cumulative Layout Shift) inferior a 0,1.

Prática observada em concorrentes: Dados públicos de CrUX/CWV de concorrentes específicos: não encontrado.

Opinião: Por não carregar scripts pesados de AdSense, pop-ups de paywall nem widgets de chat, o Caderno CC tem vantagem estrutural natural em LCP, INP e CLS frente a QConcursos e Passei Direto, desde que você evite hidratar bundles pesados do Angular antes de pintar o enunciado e reserve o espaço das imagens antes do carregamento.

Fontes (acesso em 03/12/2026): Understanding Core Web Vitals and Google search results (atual. 10/12/2025).
