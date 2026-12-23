# ADR 018 — Trilhas: curso, áreas e conteúdo por exame

Status: implementada. Banco, API, SEO no servidor e importação por curso no PR #75 (`MULTI-2`, Claude); interface no PR #77 (`MULTI-2B`, Antigravity). Pedido de Gabriel em 02/12/2026: "não devemos esquecer dos outros ENADEs; arquitetura completa e boa". Complementa a [ADR-017](ADR-017-multi-exam-architecture.md). A migration 035 trouxe família e formato da prova; esta decisão traz o curso, a taxonomia e o recorte de conteúdo de que o seletor de exame (D22, PR 2b) precisa.

## Contexto

- A 035 gravou `course_slug` nas fontes oficiais, sempre `computacao`, mas nada além disso conhece o curso:
  - as 18 áreas estão fixas em `apps/api/src/question-areas.ts`;
  - questões autorais e geradas não têm curso;
  - catálogo, treino, provas, desempenho e caderno de erros misturam todo o acervo.
- Com POSCOMP e PND no banco, o estudante precisa estudar um exame por vez. Com um segundo curso do ENADE, as áreas de Computação deixam de valer para todo o acervo.
- **Formação Geral (FG) é a mesma para todos os cursos do ENADE no mesmo ano.** Uma questão de FG publicada a partir de um caderno de Computação serve a quem estuda para o ENADE de qualquer curso.

## Decisão

1. **Curso (`exam_course`)** é a área de conhecimento dona de uma taxonomia: `computacao` agora; `matematica`, `medicina` e outros ao abrir. Cadernos diferentes do mesmo curso continuam distinguidos pela área do caderno e pela modalidade da fonte (`source_document.area` e `modality`). Exemplos: Ciência da Computação, Sistemas de Informação, Licenciatura e o caderno comum de 2005–2011.
2. **Trilha (`exam_track`)** é o que o estudante escolhe: uma família oferecida para um curso, com endereço público estável, nome e descrição. Exemplos: `/enade/computacao`, `/poscomp`, `/pnd/computacao`. O endereço é `/<família>` ou `/<família>/<curso>`; o banco recusa outro formato.
3. **Área (`question_area`)** pertence a um curso (Algoritmos, Redes…) ou a uma família (Formação Geral do ENADE). O nome da área continua sendo o `topic` das questões. Uma área de família não pode repetir o nome de uma área de curso, para que cada `topic` tenha um único dono.
4. **Pertencimento.** Uma questão está numa trilha quando:
   - **a área dela é de uma família** (FG do ENADE): está em todas as trilhas dessa família, de qualquer curso. Se for oficial, a prova precisa ser dessa família;
   - **senão:** o curso da questão é o da trilha e, se for oficial, a prova é da família da trilha.

   A regra fica numa função do banco, `track_contains(trilha, família, curso, topic)`, usada por todas as rotas. Consequências:
   - questão oficial fica no exame dela: o ENADE de Computação não aparece no POSCOMP;
   - autoral e gerada valem para todas as trilhas do curso: uma gerada de Algoritmos serve ao ENADE, ao POSCOMP e à PND de Computação, sempre identificada como gerada;
   - FG atravessa os cursos do ENADE.
5. **Curso da questão (`editorial_question.course_slug`).** A oficial herda o curso da prova, e o banco preenche. Autoral e gerada declaram o curso (padrão `computacao`). O curso não muda depois de criado.
6. **Sem trilha, nada muda.** As rotas do aluno aceitam `track` opcional; sem ele, mostram todo o acervo das famílias ligadas, como hoje. A web atual continua funcionando até o PR 2b.
7. **Família desligada** (`EXAM_FAMILIES`, ADR-017): as trilhas dela não existem para a API pública nem para o SEO.
8. **SEO no servidor.** O endereço de uma trilha com conteúdo recebe no HTML servido título, descrição, canonical e Open Graph próprios. `robots.txt` e `sitemap.xml` saem das trilhas. A página em si é do PR 2b.

**Adendo de 21/12/2026 (PUB-CURSOS):** Sistemas de Informação, Engenharia de Computação, Análise e Desenvolvimento de Sistemas, Redes de Computadores e Gestão da Tecnologia da Informação continuam no curso `computacao`, com a mesma taxonomia de áreas. O caderno é identificado pela área da fonte, que passa a entrar no endereço público da edição e no título da questão ([ADR-019, item 1](ADR-019-public-question-pages.md)). Abrir uma área irmã nova é acrescentá-la, com slug fixo, em `apps/api/src/exam-courses.ts`.

## Contrato

Banco (migration 036) e API: [API.md, "Trilhas, cursos e áreas"](API.md#trilhas-cursos-e-áreas-migration-036-adr-018).

## Como abrir um curso

1. Reserve uma migration no quadro e, nela, cadastre:
   - o curso (`exam_course`);
   - as áreas do curso (`question_area`: slug, nome, posição);
   - a trilha de cada família que oferece o curso (`exam_track`);
   - o formato da prova (`exam_blueprint` e blocos), conferido nas provas do curso.
2. No catálogo `data/official-sources.json`, os documentos levam `family` e `course`. Importe com `npm run import:source -- --family ENADE --course <slug> …`.
3. Conferência e publicação seguem como hoje. A área de cada questão precisa ser do curso ou da família (FG).

Nenhuma mudança de código é necessária. Com a primeira questão publicada, a trilha passa a `available: true` e entra no seletor e no `sitemap.xml`.

## Alternativas consideradas

- **Curso igual à área de avaliação do Inep** (Ciência da Computação, Sistemas de Informação, ADS…): seriam cinco trilhas de computação com a mesma taxonomia e o mesmo acervo autoral, e a identidade do caderno já existe na fonte. Reavaliar se um curso de computação precisar de taxonomia própria.
- **Taxonomia em TypeScript**, como `EXAM_FAMILIES`: seria uma lista por curso, e cada filtro SQL precisaria receber a lista. No banco, a regra fica numa função testada e única.
- **Trilha calculada a partir do conteúdo:** os endereços mudariam conforme o acervo, e nome e descrição não teriam onde ficar.
- **Formato do ENADE valendo para a família inteira** (curso nulo em `exam_blueprint`): não conferimos se o formato de 2026 vale para todos os cursos, então cada curso cadastra o seu.

## Fora deste incremento

- Biblioteca, Núcleo e Flashcards por curso: os arquivos de `data/` ganham `course`, e as rotas passam a filtrar por trilha. Hoje são de Computação.
- Curso escolhido pela curadoria nas questões autorais (hoje, padrão `computacao`).
- `exam_occurrence`, para cadernos permutados (ADR-017, Fase 2).

## Divisão com o PR 2b

- **Claude (`MULTI-2`):** banco, API, SEO no servidor e importação por curso.
- **Antigravity (PR 2b):**
  - seletor de exame no topo;
  - páginas das trilhas a partir de `GET /api/tracks/:id`;
  - `track` nas chamadas das telas;
  - rotas legadas;
  - acabamento "Caderno Editorial".
