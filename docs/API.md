# Contrato da API

REST JSON, prefixo `/api`, sem CORS entre origens; a web usa proxy na mesma origem. A curadoria usa papel explícito e endpoints separados para questões e fontes oficiais. A importação de PDFs ocorre somente por ferramenta local; o treino parcial é sem cronômetro e o simulado completo permanece pendente.

| Método e caminho | Entrada | Retorno / regra |
| --- | --- | --- |
| GET /health | nenhuma | 200 `{status:"ok",database:"ok"}` após consulta real ao banco |
| GET /service-status | nenhuma; público, sem sessão/banco | 200 `{notice:null}` ou `{notice:{message,startsAt,endsAt}}`, datas ISO; no-store; aviso expirado não é retornado. Ver [operação](SERVICE-MESSAGES.md) |
| POST /session | JSON; cookie opcional | 201 `{mode:"guest"}` ou `{mode:"account",email}`; cookie HttpOnly/SameSite Strict de 30 dias; sessão válida existente é reutilizada |
| GET /auth/me | cookie | 200 com modo e e-mail da própria conta quando autenticada; 401 se expirado |
| POST /auth/register | cookie anônimo; JSON `{email,password}` | 201 conta; preserva respostas da identidade atual e rotaciona token; duplicata 409 |
| POST /auth/login | cookie anônimo; JSON `{email,password}` | 200 conta e novo token; não mescla respostas anônimas; credenciais incorretas 401 genérico |
| POST /auth/logout | JSON; cookie opcional | 200 `{mode:"guest"}`; revoga token corrente e emite nova identidade anônima vazia |
| GET /catalog | cookie; `q` até 120, `topic` até 80, `area` canônica ou `unclassified`, `year` 2000–2100; `limit` 1–50 (padrão 20), `offset` 0–1.000.000 | 200 catálogo paginado com totais, filtros globais, resumo e sugestões; contrato abaixo |
| GET /questions | cookie; `q` até 120 caracteres, `topic` até 80 | 200 lista de `{id,title,topic,origin,demonstration,versionNumber,answered}`; somente ponteiros publicados atuais, ordenados por id, máximo 50; substring literal sem distinção de maiúsculas |
| GET /questions/:id | cookie | 200 `{id,title,topic,subject,prompt,origin,authorCredit,demonstration,versionNumber,options:[{id,text}],presentation,images,reading,reviewOrigin,provenance,answer}`; gabarito/explicação ausentes até haver resposta desta sessão |
| GET /question-images/:sha256.webp | cookie opcional | 200 `image/webp` do recorte. Sem sessão: só o recorte da versão atual de questão oficial publicada em imagem, de família servida (ADR-019), com `Cache-Control: public, max-age=86400`, para que uma retirada chegue aos caches em um dia. Com sessão: também os de outra versão publicada, de discursiva e, para a curadoria, de rascunho, com `private, max-age=31536000, immutable`, pois o nome é o hash. Sem sessão e sem ser público: 401. Bytes conferidos pelo SHA-256 a cada leitura (409 se divergirem) |
| GET /page-maps/:sha256.json | a mesma do recorte | Protótipo ([ADR-024](ADR-024-exam-page-map.md)). 200 com a posição de palavras, figuras e alternativas no recorte, sem texto. O nome é o hash do mapa e vem em `images[].map` da questão, quando existe. Permissão e cache são os do recorte que ele descreve; mapa desconhecido: 404 |
| PUT /questions/:id/answer | cookie; `{optionId,baseRevision}` | 200 `{optionId,revision,correct,correctOptionId,explanation,explanationCredit,answerKey?}`; valida alternativa da versão, persiste antes de confirmar |
| POST /study-results | cookie, `{eventIds: string[]}` (1 a 1000 IDs decimais) | 200 `{items:[{id,title,questionNumber,first,last}]}`. Tentativas `{letter,correct}` em ordem dos eventos de estudo da identidade, só versões publicadas e famílias ativas. |

O cabeçalho opcional `X-Study-Event: 1` no PUT devolve também `eventId`. A tela envia os IDs da própria seleção. Não se incluem eventos reconstruídos do histórico.

`answer` é `null` antes da resposta; depois possui o mesmo formato do retorno de PUT. O servidor deriva o dono do histórico do token: IDs de identidade enviados pelo cliente não concedem acesso a dados. Nenhum endpoint retorna respostas de outra sessão.

A primeira resposta usa `baseRevision:0`; cada alteração usa a última revisão confirmada pelo servidor. Repetir a mesma operação após perda da resposta HTTP retorna o mesmo resultado se ainda corresponder à revisão vigente. Gravação antiga ou concorrente divergente retorna 409, sem sobrescrever os dados; recarregar a questão permite reconciliar. Alternativa e revisão são validadas antes da escrita. Revisão aceita é inteiro seguro de 0 até 1.000.000.

E-mail é normalizado por trim/lowercase, limitado a 254 caracteres e validado no servidor. Senha tem de 8 a 128 caracteres Unicode. Ao criar ou trocar senha (cadastro, Meu perfil, conta criada ou senha provisória do admin), o servidor também recusa as senhas comuns de `data/security/common-passwords.txt`, sequências, menos de 4 caracteres distintos e trechos de 4 ou mais letras do nome, do e-mail, do prontuário, "enade" ou "cadernocc" (`apps/api/src/password-policy.ts`). O login aceita qualquer senha já cadastrada. Não há confirmação de e-mail nem recuperação de senha. A sessão autenticada recebe apenas modo/e-mail, nunca hash ou identificador de dono. Cadastro/login exigem sair se já houver conta autenticada (409).

Erros esperados têm `{message:string}`: 400 entrada inválida, 401 sessão ausente/expirada, 403 origem de navegador não autorizada, 404 versão inexistente/não publicada, 409 conflito de revisão/cadastro ou sessão já autenticada, 415 escrita sem JSON, 429 excesso de tentativas (Retry-After), 503 capacidade de autenticação ocupada. Erros inesperados usam 500 genérico do Nest. A UI preserva a seleção após erro; não anuncia salvamento antes do 200. Escritas exigem Content-Type application/json; corpo limitado a 16 KiB (64 KiB em /api/curation). Requisições de escrita que declarem Origin devem corresponder a APP_ORIGIN. Clientes fora do navegador precisam proteger seus próprios tokens.

Este contrato documenta a fatia entregue. OpenAPI gerado, upload/processamento de PDFs acompanhado pela interface e contratos de tentativa/finalização ainda não foram implementados. Extração assistida via CLI e fila privada já existem. Limite de autenticação é por processo (10/e-mail, 50/IP em 15 min), não compartilhado entre réplicas. Veja ADR 002 para concorrência e limitações operacionais.

### Catálogo paginado

`GET /catalog` devolve `{items,total,answeredTotal,hasOfficial,sources,limit,offset,facets,summary,suggestions}`. Cada item contém `{id,title,topic,origin,demonstration,versionNumber,answered,area,year,modality,course,questionNumber}`. Ano, modalidade, curso (`course`, a área do caderno) e número vêm da prova associada; sem prova, são nulos. Área só é preenchida quando `topic` corresponde exatamente à lista canônica de 18 áreas de `question-areas.ts`; assuntos livres continuam preservados e entram em `area=unclassified`, sem classificação automática.

`facets` contém `{areas:[{name,count}],unclassified,topics:[string],years:[number]}`. Considera todo o acervo publicado atual, independentemente dos filtros ou da página. Áreas têm ordem fixa e incluem contagem zero; anos vêm em ordem decrescente. `summary:{total,answered,official,author,demonstration}` também é global; `author` exclui demonstrações. `suggestions` traz até três itens globais ainda não respondidos, na mesma ordem do catálogo, para a página inicial.

`total` e `answeredTotal` referem-se à seleção filtrada inteira, não à página. Respostas/contagens/sugestões pertencem somente à identidade da sessão. Todas as listas e agregados excluem versões privadas e versões publicadas anteriores que já não são o ponteiro atual. A consulta usa um único snapshot PostgreSQL e não devolve enunciado, gabarito ou explicação. Busca usa substring literal em título/enunciado, sem distinguir maiúsculas; `%` e `_` não são curingas. Paginação ordenada por ID da versão; offset além do fim recua à última página, ou zero na seleção vazia. O catálogo é vivo: publicações entre consultas podem mudar a seleção, ao contrário de uma futura tentativa de simulado fixada.

Filtros desconhecidos, parâmetros repetidos/estruturados, áreas fora da lista e números ambíguos retornam 400. Strings vazias de busca/assunto/área/ano removem o filtro. `/questions` mantém seu contrato legado de lista com limite 50; a interface do banco e o início usam `/catalog`.

A web usa páginas de 20 e registra a seleção em `/questoes?q=...&topic=...&area=...&year=...&page=2`, omitindo valores vazios e a primeira página. Aplicar filtros volta à página 1; voltar/avançar no navegador e recarregar restauram a seleção. Abrir questão mantém esse endereço; respostas continuam no servidor. O endereço não guarda alternativa ainda não confirmada nem abre automaticamente uma questão após reload.

### Treinar a busca

`GET /catalog/disciplines` é público. O servidor compartilha o índice por 60 s. A visão individual da disciplina continua sem cache. Lista apenas grupos com questões oficiais publicadas de famílias ligadas. Cada entrada traz `id`, `name`, `count`, `families` e `areas` com nome e contagem. O índice usa o escopo e o slug da área em `apps/api/src/disciplines.ts`. Para ligar outra taxonomia, conferir o significado das áreas com a curadoria e incluir as chaves explícitas. Nomes iguais em cursos diferentes não criam equivalência.

`GET /catalog` e `GET /catalog/practice` aceitam `discipline=computacao`, por exemplo, com os filtros de área, assunto, prova e ano. A disciplina restringe às oficiais. ID inválido ou combinação com geradas retorna 400. O Banco devolve `discipline` com o nome do filtro. Se a busca simples corresponder a uma disciplina publicada, `disciplineMatch` sugere abrir o grupo no acervo inteiro sem alterar o resultado literal.

Ao abrir uma disciplina em todas as provas na primeira página sem outros filtros, `GET /catalog` inclui `overview`. A distribuição conta questões e edições por área, ano e trilha. `recurring` usa um assunto idêntico publicado em pelo menos duas edições. Os números descrevem o acervo disponível.

O histórico usa a sessão atual e só as versões vigentes. Junta `answer_event` e itens respondidos de provas e treinos concluídos. O treino de erros já grava eventos. `recent` compara as letras por posição nas cinco questões mais recentes. `next` prioriza o erro mais antigo com pelo menos 24 horas, depois uma questão sem resposta. Não envia gabarito, enunciado ou anotação.

`GET /catalog/practice` recebe os filtros do Banco sem paginação e sem geradas. Retorna `active` (tentativa em andamento ou nulo) e até 30 oficiais elegíveis em `items` com `id, family, year, number, cover`. Alterna famílias, com prioridade para inéditas e variedade de edições dentro de cada uma. A capa pode ser nula.

`POST /practice` aceita `catalogIds` com 1 a 30 versões distintas na ordem mostrada, `size` igual ao comprimento e `source: "OFFICIAL_ONLY"`. Sem `focus`. Revalida publicação, área e trilha quando informadas. Seleção desatualizada ou reuso do mesmo `requestId` com outra ordem retorna 409. A tentativa guarda `fromCatalog` e os itens, sem os termos buscados.

## Curadoria de questões

Todas as rotas abaixo exigem sessão válida e JSON nas escritas. `/curation/access` retorna `{canCurate:false}` para sessões sem papel; as demais retornam 403. O papel é concedido/revogado por UUID somente via ferramenta administrativa local, nunca por corpo de cadastro ou e-mail.

| Método e caminho (prefixo /api) | Entrada | Retorno |
| --- | --- | --- |
| GET /curation/access | cookie | `{canCurate:boolean}` |
| GET /curation/questions | `limit` (1–50, padrão 20), `offset` (0–1.000.000) | `{items,total,limit,offset}`; uma última versão por questão lógica, pendentes primeiro e ordem natural estável; página fora do fim volta à última. Total/página no mesmo snapshot. Parâmetros inválidos retornam 400 |
| GET /curation/versions/:id | cookie de curadoria | detalhe editorial, incluindo opções/gabarito não públicos |
| POST /curation/questions | conteúdo autoral ou oficial | 201 nova questão e rascunho versão 1/revisão 1 |
| PUT /curation/versions/:id | conteúdo e baseRevision | 200 rascunho atualizado; somente DRAFT/REJECTED |
| POST /curation/versions/:id/submit | `{baseRevision}` | 200 IN_REVIEW |
| POST /curation/versions/:id/review | `{baseRevision,decision,note,checklist?}` | 200 PUBLISHED/REJECTED; autor/último editor recebem 403 |
| POST /curation/questions/:questionId/versions | `{baseCurrentVersionId}` | 201 clone em rascunho; versão atual divergente/outra aberta retornam 409 |

Conteúdo: `{title,topic,prompt,authorCredit,explanation,options:[{id,text}],correctOptionId}`. Limites: título 160; assunto 80; enunciado 6000; crédito 160; explicação 4000; 2–5 alternativas, IDs distintos de 1–64 caracteres alfanuméricos/underscore/hífen, textos até 1000. Gabarito deve pertencer às opções. `origin` aceita AUTHOR_CREATED (padrão) ou OFFICIAL. `explanationCredit` identifica a autoria do comentário; para autorais, usa o crédito autoral quando omitido. Para oficiais, esse campo é obrigatório e `authorCredit` é fixado no servidor com o crédito da família da prova (Inep no ENADE e na PND, SBC no POSCOMP; ver "Famílias de provas"). IDs de autoria, estado, revisão e permissão são derivados no servidor, não concedidos pelo corpo.

Detalhe: conteúdo, `id` (versão), `questionId` (identidade lógica), `sequence`, `revision`, `origin`, `editorialStatus`, `currentVersionId`, `isAuthor`, `canReview`, `demonstration` e `reviewNote` (última devolução, ou null). A fila retorna o resumo desses campos. Revisão usa decisão PUBLISH/REJECT e parecer de 10–2000 caracteres; publicação exige checklist `{content:true,answer:true,credit:true}`. Para oficiais, também exige `source:true`, conferindo transcrição, página e número original com a prova/gabarito. Estado/revisão inválidos retornam 409, entrada inválida 400. Um texto devolvido deve ser editado e novamente submetido.

Respostas de estudo continuam vinculadas ao ID da versão aplicada. Publicar v2 muda o catálogo, mas `GET /questions/:id-da-v1` mantém conteúdo/feedback da v1. Conteúdo pendente continua inacessível ao estudante por todas as rotas públicas. Textos são interpolados, nunca executados como HTML. Veja ADR 003 para locks, auditoria e limites.


## Procedência oficial

Conteúdo OFFICIAL exige `provenance:{examSourceId,keySourceId,page,questionNumber,keyPage}`. Prova e gabarito devem estar VERIFIED, com mesma família, curso, edição, área e modalidade; o gabarito precisa ser definitivo. Páginas são inteiros de 1 até o total do respectivo PDF; número original de 1 a 1000. Origem, prova e número original da questão lógica são imutáveis; a mesma prova/número não cria outra questão (409). Uma nova versão pode corrigir o vínculo do gabarito, preservando os resultados anteriores.

Criar, editar e publicar conferem os arquivos arquivados. Arquivo ausente/corrompido retorna 409 sem avançar estado editorial. Versões oficiais não podem ser demonstrações. A API não verifica automaticamente se o texto, alternativa correta ou comentário foram transcritos com fidelidade; isso é responsabilidade da revisão independente: humana pela curadoria, ou por agente pela ferramenta `publish:assisted` (ADR-011), que não tem rota HTTP.

Questão em imagem (ADR-010/011): `presentation` é `TEXT` ou `IMAGE`. Em `IMAGE`, `images:[{url,width,height,page}]` traz os recortes da prova na ordem de leitura (200 dpi), as alternativas são as letras A–E e `prompt`/`options[].text` são transcrição automática de apoio. `reviewOrigin` é `HUMAN` ou `ASSISTED` (conferida por agentes, sem revisão humana); a interface mostra o rótulo correspondente.

Leitura conferida (ADR-021): `GET /questions/:id` e cada `PracticeQuestion` trazem `reading:{status,blocks,options,figures}`. `status` é `NONE` (os três arrays vazios; a interface usa o recorte, como antes) ou `CONFERRED`. `blocks` e `options[].blocks` são blocos de texto puro (`paragraph`, `list`, `code`, `table`, `assertions`, `figure`), nunca HTML; `figure.image` indexa `figures:[{url,width,height,page}]`, recortes justos a 300 dpi que exigem sessão. Com `CONFERRED`, as letras de `reading.options` são os IDs de `options`, na mesma ordem. Blocos, alternativas e figuras vêm de uma única consulta, sem misturar duas publicações. Item retirado (`withdrawn`) e versão com outras letras recebem `NONE`. A leitura é da questão lógica e não muda versão, alternativas, recortes nem gabarito. Só entra pela ferramenta `publish:readings`, sem rota HTTP. A prévia pública e a questão pública ainda não trazem `reading`.

No estudo, `provenance` é null para autorais ou `{exam:{id,title,officialUrl,sha256,year,area,modality,examFamily,pageCount},page,questionNumber}` para oficiais. Antes de confirmar uma resposta, o DTO não inclui IDs, URLs ou hashes do gabarito nem comentário. Depois, `answerKey:{id,title,officialUrl,sha256,page,finality}`, `explanationCredit` e `reviewNote` acompanham o feedback confirmado. `topic` é a área (lista fixa); `subject` é o assunto específico ou null. `reviewNote` é a ressalva de conteúdo escrita pelo conferente (D15), ou null; só aparece depois da resposta para não sugerir a alternativa. `finality` é `DECLARED` (o Inep declara definitivo), `ONLY_PUBLISHED` (único gabarito publicado, sem essa indicação; D10) ou `null` (conferência humana anterior a esse campo). A URL do Inep é pública; esse comportamento separa o feedback da plataforma, não impede consultar documentos externos.

## Registro de fontes

Todas as rotas exigem papel de curadoria. A importação local usa `npm run import:source -- --help`; não há POST de criação/upload pela API.

| Método e caminho (prefixo /api) | Entrada | Retorno / regra |
| --- | --- | --- |
| GET /curation/sources | cookie de curadoria | até 100 documentos por edição decrescente, título e ID |
| GET /curation/sources/:id | cookie de curadoria | metadados e capacidade de conferência |
| GET /curation/sources/:id/file | cookie de curadoria | PDF como attachment; tamanho, assinatura e SHA-256 revalidados |
| PUT /curation/sources/:id | `{baseRevision,title,kind,year,area,modality}` | edita IMPORTED/REJECTED, retorna IMPORTED e exige nova conferência; VERIFIED retorna 409 |
| POST /curation/sources/:id/review | `{baseRevision,decision,note,checklist?}` | VERIFY → VERIFIED ou REJECT → REJECTED; revisão própria 403, estado/revisão divergente 409 |

Metadados: `{id,title,officialUrl,kind,year,area,modality,examFamily,course,sha256,byteSize,pageCount,status,revision,canReview,note,isFinal,acquisitionMethod,retrievalUrl}`. Tipos EXAM/ANSWER_KEY/RESPONSE_STANDARD/EXAM_MAP; modalidades BACHARELADO/LICENCIATURA/CST/COMUM/POS_GRADUACAO/DOCENTE; título até 200 e área até 120 caracteres; edição de 2002 até o ano atual. URL, hash, tamanho, páginas, identidade do importador, família e curso são imutáveis. VERIFIED congela também os metadados editoriais. Parecer tem 10–2000 caracteres. Identidades privadas de importação/revisão não são retornadas.

VERIFY exige checklist `{origin:true,edition:true,integrity:true}` e, para ANSWER_KEY, `final:true`. A pessoa importadora e a última editora não podem conferir a própria fonte; importação administrativa sem ator não simula revisão. As escritas serializam sessão, papel e fonte, registrando eventos. Arquivo faltante ou alterado bloqueia conferência e download (409). Reimportação idêntica recupera o arquivo sem alterar o estado de uma fonte existente. Consulte ADR 004 para limites de armazenamento e operação.


## Caderno de erros

MAS-2: cada item inclui `reflection` (texto pessoal ou `null`), sem dados de outro proprietário.
`GET /api/review/:version/reflection` exige sessão e uma resposta própria já salva; retorna
`{text, revision}` (vazio/revisão 0 quando ainda não há nota), ou 404 sem resposta própria.
`PUT` aceita apenas `{text, revision}`: texto até 600 caracteres e revisão inteira de
0 a 999999. Só permite resposta incorreta do estudo livre. A gravação retorna o texto
confirmado e a próxima revisão; repetição idêntica da revisão anterior é idempotente.
Conflito entre abas ou resposta já corrigida: 409. Identidade vem da sessão.

`GET /api/me/preferences` e `PUT /api/me/preferences` exigem conta (401 para visitante).
Retornam `{mascotEnabled: boolean}`; o PUT aceita exatamente esse campo booleano.
A preferência é confirmada no servidor antes de a interface anunciar o salvamento.

`GET /api/review?topic=&offset=0` exige sessão válida (anônima ou conta). `topic` é correspondência exata de até 80 caracteres; `offset` aceita inteiro decimal de 0 a 1.000.000. Valores repetidos, negativos ou fracionários retornam 400. A página tem 20 itens; não há parâmetro de tamanho. Offset além do total retorna lista vazia. A leitura não muda respostas nem concede acesso por IDs de pessoa enviados no query.

Retorno:

```ts
{
  summary: { answered, correct, incorrect, demonstration, ready },
  topics: [{ topic, answered, incorrect }],
  total, offset, pageSize: 20,
  items: [{
    id, questionId, title, subject, topic, origin, authorCredit, demonstration,
    versionNumber, answeredAt, currentVersionId, reviewAt, ready, reflection
  }]
}
```

Os números são inteiros e representam questões lógicas distintas, considerando a resposta salva mais recente entre versões publicadas. Em empate de horário, prevalecem sequência de versão mais alta e ID. `correct + incorrect = answered`; demonstrações são um subconjunto de `answered`. Questões não respondidas e versões pendentes não entram na amostra. Não é contagem de tentativas nem de acertos iniciais.

Resumo e assuntos incluem todo o histórico elegível da pessoa. `total` e `items` incluem apenas respostas incorretas no assunto filtrado, ordenadas por horário crescente e ID. Contagens e página usam o mesmo snapshot de consulta; mudanças de respostas podem alterar a paginação em leituras seguintes. Não depende do limite de 50 itens do catálogo público.

`id` identifica a versão respondida; `questionId`, a questão lógica. `currentVersionId` permite informar uma publicação mais recente sem substituir o gabarito histórico. O DTO não inclui alternativas, explicação ou alternativa correta; a resolução e a alteração usam as rotas de estudo existentes. Corrigir uma resposta só retira o item após PUT confirmado. Veja ADR 005 para limites de interpretação e concorrência.


## Obtenção de documentos

A migration 006 mantém o contrato de revisão e acrescenta, somente no DTO de curadoria, `acquisitionMethod:DIRECT|MIRROR|LOCAL` e `retrievalUrl:string|null`. MIRROR identifica uma cópia HTTPS em raw.githubusercontent.com fixada em commit completo. LOCAL identifica arquivo recebido localmente, sem afirmar download direto. Esses campos são imutáveis, assim como URL oficial e hash; não são alteráveis pelo PUT de metadados. Os DTOs públicos de estudo continuam limitados à referência da fonte, sem novas informações de gabarito antes da resposta.

COMUM representa caderno compartilhado e exige a mesma modalidade entre prova/gabarito. EXAM_MAP pode ser conferido como documento, mas não substitui EXAM ou ANSWER_KEY no vínculo da questão. Publicação e conferência independente continuam exigidas. O arquivo local passa por `pdfinfo` e hash no CLI; não há endpoint de upload ou de importação pública. Veja ADR 006.

## Questões importadas para conferência

Todas as rotas abaixo exigem uma conta com papel de curadoria. A fila é privada e separada das versões editoriais e das questões de estudo. Importar não confere fontes nem publica conteúdo. Veja [ADR 009](ADR-009-question-intake.md).

| Método e caminho (prefixo /api/curation/imports) | Entrada | Retorno / regra |
| --- | --- | --- |
| GET / | `offset=0&limit=25&state=HOLD` opcionais | `{items,total,offset,limit,counts:{PENDING,HOLD,DRAFTED}}`; limite 1–50, offset 0–1.000.000; contagens globais independem do filtro |
| GET /:id | UUID do item | conteúdo editável, evidência original, extração mais recente, análise assistida, pendências, fontes e histórico |
| PUT /:id | `{baseRevision,content,resolvedFlags,note,keySourceId?,pages?}` | atualiza a conferência com nota e retorna detalhe; revisão divergente ou item encaminhado retorna 409 |
| POST /:id/draft | `{baseRevision,fidelityConfirmed:true}` | `{versionId,questionId}`; cria apenas DRAFT, com os mesmos requisitos oficiais da criação manual; retry da promoção já concluída recupera o resultado |

Estados: PENDING = para conferir; HOLD = pendências registradas; DRAFTED = rascunho editorial criado. Uma análise `CONTENT_CHECKED` continua assistida e não representa aprovação humana. `NOT_REVIEWED` e `MANUAL_REQUIRED` conservam a necessidade de análise/conferência.

`content` contém `{title,topic,prompt,options:[{id,text}],correctOptionId,explanation,explanationCredit,keyPage}`. A fila aceita texto incompleto para correção, com até cinco alternativas A–E. Limites: título/crédito 160, assunto 80, enunciado 24.000, alternativa/explicação 4.000 e nota 8–2.000 caracteres. A promoção aplica os limites e requisitos mais estritos do editor oficial. Não se alteram a prova nem a identidade numérica do item.

`flags` preserva alertas originais; `resolvedFlags` registra os resolvidos com justificativa. A extração original e o gabarito extraído continuam disponíveis para comparação. `unresolvedCount` na lista exclui alertas já resolvidos. A associação posterior de gabarito e a correção das páginas preservam o texto editado, validam o documento e registram a nota de conferência. Sem prova/gabarito definitivo conferidos, páginas válidas, fidelidade confirmada e conteúdo elegível, a promoção é bloqueada. Discursivas, anuladas e itens exclusivamente de outros cursos não viram questões de Ciência da Computação por resolver um alerta.

O CLI `npm run import:questions -- --file RELATORIO.questions.json [--review ANALISE.json] [--actor UUID]` é a única entrada de relatórios. Hashes devem corresponder às fontes catalogadas e arquivadas. Reimportar o mesmo conteúdo não duplica itens; conteúdo já editado ou encaminhado é protegido de sobrescrita. IDs de pessoas, cookies e detalhes privados de contas não aparecem no DTO.

## Treino parcial — contrato SIM-P1

Todos os endpoints exigem cookie válido; escritas JSON e validação fechada de campos. Nenhum aceita ownerId. IDs de tentativa/requestId são UUID; position inteiro 1–30. Outro proprietário recebe 404, sem revelar a existência da tentativa.

| Método | Entrada | Resposta |
| --- | --- | --- |
| GET /practice | `track?` | `{sizes:[3,10,20,30],areaSizes:[3,5,10,20,30],minutesPerQuestion:4,defaultSize:20,total,unseen,areas:[{name,slug,count,unseen}],officialOnly,generated,errors:{total,ready},active:AttemptSummary|null,recent:AttemptSummary[]}`; áreas da trilha e até 5 tentativas concluídas; `errors` são os erros do estudo livre e os prontos para revisão (1 dia depois) |
| POST /practice | `{requestId,size,area:null|string,timed?,source?,track?}` ou `{requestId,area:null,focus:"ERRORS"}` ou `{requestId,area:null,focus:"RETRY",retryOf}` | 201 `PracticeView`; mesma chave/configuração é retry; chave divergente ou outra ativa 409; conteúdo insuficiente 409 sem criar tentativa. Com área, o tamanho é 3/5/10/20/30 ou todas as da área; `timed` dá 4 min por questão. `ERRORS` monta o treino com os erros prontos (acertar tira a questão do caderno ao finalizar); `RETRY` com as erradas e em branco de `retryOf` finalizado; o tamanho vem da seleção (até 30) e seleção vazia é 409 |
| GET /practice/:id | UUID | 200 `PracticeView` somente da sessão |
| PUT /practice/:id/items/:position | `{optionId:string|null,marked:boolean,baseRevision:number}` | 200 `{position,optionId,marked,revision}`; base inicial 0; retry idêntico retorna revisão já aplicada; conflito/finalizada 409 |
| POST /practice/:id/finish | `{}` | 200 `PracticeView` finalizado; repetição/concorrência devolvem o mesmo resultado |

`AttemptSummary` = `{id,state,size,area,kind,focus,source,track,createdAt,finishedAt,answered}` (o detalhe traz também `deadlineAt,pausedAt,remainingMs`). `PracticeView` acrescenta `{items,summary}`. Datas ISO; state IN_PROGRESS ou COMPLETED. Cada item = `{position,question:PracticeQuestion,answer:{optionId,marked,revision},result?:PracticeFeedback}`.

`PracticeQuestion` = `{id,title,topic,subject,origin,authorCredit,demonstration,versionNumber,prompt,options:[{id,text}],presentation,images,reviewOrigin,provenance}`. Presentation/images/provenance usam o contrato de estudo existente. Nunca inclui answer do estudo livre, correctOptionId ou explanation.

Somente após finalizar, `summary` contém `{total,correct,incorrect,unanswered,official,author,demonstration,byTopic:[{topic,total,correct,incorrect,unanswered}]}` e cada `result` = `{correct:boolean|null,correctOptionId,explanation,explanationCredit,answerKey?}`. `correct=null` indica não respondida. `answerKey` usa o contrato de estudo, inclusive finality e o aviso D10. Antes do final, summary=null e result ausente. Respostas do treino não alteram /review ou /questions/:id/answer.

O treino parcial sem foco aceita quatro valores de `source`. A origem integra a chave de repetição do pedido. Pedir outra origem com o mesmo `requestId` devolve 409. Com `focus`, deixe a origem fora do pedido.

| Valor | Origens publicadas elegíveis | Contagem em GET /practice |
| --- | --- | --- |
| `OFFICIAL_ONLY` | `OFFICIAL` | `officialOnly` |
| `OFFICIAL` ou omitido | `OFFICIAL` e `AUTHOR_CREATED` | raiz, para compatibilidade |
| `GENERATED` | `AI_GENERATED` | `generated` |
| `MIXED` | as três | raiz + `generated` |

Cada conjunto informa `total`, `unseen` e `areas`. A interface pede `OFFICIAL_ONLY` para “Só oficiais”, inclusive por área. A migration 042 preserva os valores anteriores. Uma quantidade maior que o conjunto escolhido devolve 409, sem completar com outra origem.

A seleção usa uma versão atual por questão lógica, somente PUBLISHED, duas a cinco alternativas e gabarito pertencente à versão; apresentação IMAGE também exige recorte vinculado; tamanho exato sem repetição. area=null mistura assuntos; área deve pertencer à lista canônica de 18 áreas, por correspondência exata de topic. A disponibilidade e a seleção usam a mesma regra. Ordem escolhida aleatoriamente no início e preservada no banco. Uma tentativa ativa por proprietário e requestId por criação permitem retomada/retry sem duplicação. Ver ADR-007 para estado, locks e limites.

A web usa `/treino?attempt=UUID&item=2`, sem resposta ou identidade na URL. Navegação por item atualiza o endereço; reload recupera a tentativa pelo servidor. O componente preserva a gravação pendente após erro/409: edição, saída e finalização só são liberadas após ACK ou reabertura com descarte confirmado da seleção local. A folha de respostas é recolhível no mobile. O conjunto atual de três demos não habilita nenhum tamanho; conteúdo revisado ainda precisa ser publicado/ampliado.


### Desempenho e perfil da pessoa

| Método | Entrada | Resposta |
| --- | --- | --- |
| GET /me/progress | cookie | `{areas:[{area,published,firstAttempts,firstCorrect}],errors:{total,ready},active}`. Conta a primeira resposta a cada questão (estudo livre ou treino/prova finalizados); `published` usa a mesma seleção do treino. Só áreas com questões |
| GET /me/exams?track=&program= | cookie | `{exams:[{path,right,wrong}]}`: por prova publicada, os números das questões que a pessoa acertou ou errou na última resposta (estudo livre ou treino/prova finalizados). Só entram provas com resposta; o gabarito não é enviado |
| GET /me/exams/marks?path= | cookie | Protótipo ([ADR-025](ADR-025-open-booklet.md)). `{marks:[{number,letter,answer}]}` da prova publicada em `path`: a letra marcada e a certa, só das questões que a pessoa já respondeu. 404 se a prova não tiver página pública |
| GET /me/profile | conta | `{email,name,enrollment,createdAt}`; visitante 401 |
| PUT /me/profile | `{name,enrollment?,email?,currentPassword?}` | `{email,name,enrollment}`; omitir `enrollment` preserva o já salvo; trocar e-mail ou alterar/remover prontuário já preenchido exige `currentPassword` (403 se errada, limite de tentativas do login); prontuário ou e-mail de outra conta 409 |
| POST /me/password | `{currentPassword,newPassword}` | 200 `{status:"CHANGED"}`; encerra as outras sessões da conta, mantém a atual |

## Papéis e administração (ROLE-1, D14)

| Método e caminho (prefixo /api) | Entrada | Retorno |
| --- | --- | --- |
| GET /access | cookie | `{roles:("ADMIN"\|"PROFESSOR")[]}`; vazio para visitantes e contas sem papel |
| GET /admin/users | cookie de admin; `q` até 120, `page` | `{total,page,pageSize,items:[{id,email,name,enrollment,createdAt,roles,answers,activeSessions}],invitations:[{email,role,createdAt,claimedAt,claimedName,claimedEnrollment}]}`; com `claimedAt`, a pessoa já se cadastrou e o papel espera a confirmação do admin |
| POST /admin/roles | `{email,role}` | 200 `{status:"GRANTED"}` se a conta existe (também confirma um convite reivindicado); `{status:"INVITED"}` se ainda não existe: o cadastro só reivindica e o admin confirma |
| POST /admin/accounts | `{email,password,name?,enrollment?,role?}` | 201 `{id,email,role}`; cadastro manual pelo admin, com papel opcional já concedido; e-mail ou prontuário existente 409 |
| PUT /admin/accounts/:id | `{name,enrollment,email?,adminPassword?,reason?}` | 200 `{id,email,name,enrollment}`; revalida ADMIN na transação; mudar e-mail exige `adminPassword` (403 se incorreta); bloqueia edição de outro ADMIN (409); prontuário ou e-mail duplicado 409 |
| POST /admin/accounts/:id/reset-password | `{newPassword,adminPassword,reason?}` | 200 `{status:"PASSWORD_RESET",revokedSessions}`; exige `adminPassword` (403 se incorreta), encerra todas as sessões da conta e preserva histórico de estudo; bloqueado para contas ADMIN (409) |
| POST /admin/accounts/:id/revoke-sessions | `{reason?}` | 200 `{status:"REVOKED",revokedSessions}`; encerra sessões ativas (mantém a sessão atual se o admin revogar as próprias outras sessões; bloqueia outro ADMIN com 409) |
| POST /admin/accounts/:id/delete | `{adminPassword,reason?}` | 200 `{status:"DELETED"\|"ANONYMIZED"}`; exige `adminPassword` (403 se incorreta); remove sessões, respostas, simulados e dados pessoais (LGPD), anonimizando o registro apenas quando houver autoria institucional em aulas/curadoria; bloqueado para ADMIN (409) |
| GET /admin/activity | cookie de admin; `category` (ACCESS, SECURITY, ACCOUNT, ROLE, CONTENT, CLASS), `q` até 120 (e-mail, assunto ou IP), `page` | `{total,page,pageSize:10,retentionDays,summary:{logins,failedLogins,blocked,suspiciousIps},items:[{id,at,category,action,actorEmail,actorName,subject,detail,ip}]}`; resumo das últimas 24 h; IP só em ACCESS e SECURITY |
| POST /admin/roles/revoke | `{email,role}` | 200 `{status:"REVOKED"}`; remove papel e convite. Admin não remove o próprio ADMIN (409) |

Sem o papel, as rotas `/admin/*` respondem 403. Professores e administração também usam `/curation/*` (cadastrar questões); publicar continua exigindo outra pessoa na revisão (sem participação prévia na edição daquela versão). Toda atribuição, convite e remoção fica em `role_event`. O primeiro administrador, a recuperação de senha administrativa e a exclusão de contas administrativas são feitos no servidor: `npm run admin:role -- grant <e-mail>`, `npm run admin:role -- reset-password <e-mail> [nova-senha]` e `npm run admin:role -- delete-account <e-mail>` (ou `node dist/admin/admin-role.mjs ...` na imagem); a conta precisa existir. `ADMIN_EMAILS` não concede mais papéis: o cadastro público não confirma a titularidade do e-mail.

O cadastro aceita `name` (2–120) e `enrollment` (prontuário IFSP, ex.: `PE3012345`), opcionais. Prontuário repetido responde 409.


## Importação de provas (IMP-1, só administração)

| Método e caminho (prefixo /api) | Entrada | Retorno |
| --- | --- | --- |
| POST /imports | `multipart/form-data`: `exam` e `key` (PDF até 10 MB), `year`, `modality`, `examUrl`, `keyUrl` (links do Inep) | 201 `{id,state:"PROCESSING"}`; a extração roda em processo separado (`scripts/import-exam.mjs`) |
| GET /imports | cookie de admin | lotes recentes com totais de questões confirmadas e excluídas |
| GET /imports/:id | cookie de admin | lote (`state` PROCESSING, READY, FAILED ou PUBLISHED; `failure`; `issues`; `pageCount`; `pageSizes`) e itens com `boxes`, `answer`, `keyAnswer`, `answerNote`, `status`, `area`, `subject`, `warnings`, `revision` |
| GET /imports/:id/pages/:n | cookie de admin | PNG da página em 100 dpi para o editor de caixas |
| PUT /imports/:id/items/:key | `{boxes,status,area,subject,answer,answerNote,revision}` (`answer` A–E, ANULADA ou null; diferente da letra lida exige `answerNote` de 5–500) | 200 `{revision}`; caixas em pontos do PDF dentro da página; confirmar exige área, caixa e gabarito A–E; revisão antiga, discursiva ou anulada respondem 409 |
| POST /imports/:id/publish | `{}` | 200 `{published,alreadyPublished}`; recorta as caixas confirmadas em 200 dpi e publica com revisão `IMPORT` registrando quem confirmou |

É a única escrita aceita fora de JSON. Republicar não duplica questões; o lote fica PUBLISHED quando não resta item pendente.


## Prova completa da edição (SIM-1, ADR-014)

| Método e caminho (prefixo /api) | Entrada | Retorno |
| --- | --- | --- |
| GET /editions | — | `{minutes, editions}`; cada edição tem `cover` (miniatura pública da folha de rosto com url, width e height ou null), `area` (o curso do caderno), `examFamily`, `minutes`, `questionCount` (null quando variou na faixa), `objectives`, `general`, `discursive` e `missing` (números sem objetiva publicada). O `minutes` do topo (240) fica por compatibilidade; use o da edição. Edição sem formato cadastrado não aparece |
| POST /editions/:source/attempts | `{requestId}` (UUID) | 201 com a tentativa (`kind: "EDITION"`, `deadlineAt` pelo `minutes` do formato, `edition`, `discursive`); repetir o `requestId` devolve a mesma; 409 se já houver treino em andamento, se a edição não tiver formato ou se tiver mais objetivas publicadas que o `questionCount` do formato (teto 200) |

| POST /practice/:id/pause | `{}` | 200 com a tentativa pausada (`pausedAt`); gravação de resposta responde 409 enquanto pausada |
| POST /practice/:id/resume | `{}` | 200 com a tentativa retomada; o prazo efetivo (`deadlineAt`) anda o tempo pausado |

O tempo restante (`remainingMs`) é calculado no servidor. A tentativa usa as rotas de `/practice/:id` (itens, finalização e leitura). Depois do prazo, a leitura finaliza e a gravação responde 409. A finalização envia os rascunhos das discursivas da edição. O resumo inclui `byBlock` (`general`, `specific`, pela área Formação Geral, como antes). Quando o formato da edição define blocos por número de questão, inclui também `byBlueprintBlock: [{label,first,last,total,correct,incorrect,unanswered}]` na ordem da prova (POSCOMP: Matemática 1–20, Fundamentos da Computação 21–50, Tecnologia de Computação 51–70). `PUT /practice/:id/items/:position` aceita posições de 1 a 200.

## Famílias de provas e formato da edição (migration 035, ADR-017)

Sem rota HTTP nova. A migration 035 é a base do motor multiexame; as rotas por exame e o seletor ficam no PR 2b.

- **`exam_family`**: `id` (`ENADE`, `PND`, `POSCOMP`), `slug`, `name`, `full_name`, `author_credit` (Inep, Inep, SBC) e `official_url_prefixes`. A API espelha as linhas em `apps/api/src/exam-families.ts`; `tests/exam-families.test.ts` falha se as duas cópias divergirem. Famílias do catálogo (`data/official-sources.json`) mapeiam para a da plataforma: `ENADE` e `ENADE_LICENCIATURAS` → `ENADE`; `PND` → `PND`.
- **`source_document`** ganha `exam_family_id` (padrão `ENADE`) e `course_slug` (padrão `computacao`), ambos imutáveis. A URL oficial precisa começar por um prefixo da família (gatilho `validate_source_family`); o `CHECK` de URL passa a exigir só HTTPS e PDF. Modalidades ganham `POS_GRADUACAO` e `DOCENTE`; o ano mínimo cai para 2002. As fontes já importadas com URL `download.inep.gov.br/pnd/` passam para `PND`.
- **Proveniência** (`validate_official_provenance`): o `author_credit` da versão oficial é o da família da prova, e prova e gabarito precisam ter a mesma família e o mesmo curso.
- **`exam_blueprint`**: formato por família, curso, modalidade (null = todas) e faixa de anos, com `minutes`, `question_count` (null quando variou) e `option_count`. Faixas da mesma família, curso e modalidade não se sobrepõem; a linha da modalidade tem precedência sobre a geral (`exam_blueprint_for(family, course, modality, year)`). **`exam_blueprint_block`** guarda os blocos por número de questão, em ordem, sem sobreposição e dentro do `question_count`.

| Formato | Anos | Tempo | Objetivas | Alternativas | Blocos |
| --- | --- | --- | --- | --- | --- |
| `enade-computacao-2004-2025` | 2004–2025 | 240 min | varia | 5 | — (byBlock pela área) |
| `enade-computacao-2026` | 2026– | 240 min | 45 | 4 | Formação Geral 1–15, Componente específico 16–45 |
| `pnd-computacao-2025` | 2025– | 240 min | varia | 4 | — |
| `poscomp-computacao-2022-2025` | 2022–2025 | 240 min | 70 | 5 | Matemática 1–20, Fundamentos da Computação 21–50, Tecnologia de Computação 51–70 |
| `poscomp-computacao-2026` | 2026– | 240 min | 70 | 4 | os mesmos três blocos |

O formato do POSCOMP foi conferido nos editais e cadernos do inventário `POS-INV1` ([POSCOMP-INVENTORY.md](POSCOMP-INVENTORY.md#3-ajuste-necessário-na-migration-035-para-futura-migration-037)) e corrigido pela migration 037: a 035 semeava uma faixa única até 2026 com 5 alternativas. As edições 2002–2019 ainda não têm formato e entram por nova migration (não houve prova em 2020 e 2021). Prova completa (`EDITION`) e posição de item aceitam até 200 questões no banco.

**Publicador assistido** (`publish:assisted`, sem rota HTTP): a quantidade de alternativas vem do `option_count` do formato; edição sem formato não publica (409). Título e crédito vêm da família (`ENADE 2021 · Questão 9`, `PND 2025 · Questão 3`, `POSCOMP 2024 · Questão 51`); os títulos do ENADE não mudam, então nada já publicado é republicado. A fonte no banco precisa ter a família do documento no catálogo. Conferências com `reviewedAt` a partir de 03/12/2026 exigem `harness: {extractor, explainer?, reviewer}` (ex.: `claude-code`, `codex`, `antigravity`): o harness do conferente precisa ser diferente do extrator e do explicador, e o do explicador só aparece quando houver explicador. Conferências anteriores continuam válidas sem o campo.

**Famílias servidas** (`EXAM_FAMILIES`, salvaguarda 5 do ADR-017). A variável lista as famílias da instância, separadas por vírgula e sem distinguir maiúsculas (`ENADE,PND`). Ausente ou vazia, a instância serve todas; nome desconhecido impede a subida (`ConfigError`). Os compose de produção usam `ENADE,PND` como padrão, então o POSCOMP só aparece quando for ligado de propósito. Desligar uma família não apaga dados nem exige migration:
- `GET /api/exam-families` (pública) devolve `{families:[{id,slug,name,fullName,authorCredit}]}` só com as famílias ligadas, para o seletor de exame;
- questões oficiais da família desligada saem do catálogo, da lista de estudo, de `GET /questions/:id` (404), da seleção de treino, das edições (a prova completa não lista nem inicia: 409), da revisão de erros, das contagens de desempenho e da rota de imagens para alunos (404). Autorais e geradas não mudam; curadoria e professor continuam vendo o acervo;
- tentativa já iniciada continua: respostas, nota e resultado ficam registrados, mas cada item da família desligada volta com `withdrawn: true`, enunciado substituído pelo aviso de retirada, alternativas sem texto (os IDs ficam), apresentação `TEXT`, sem imagens e, no resultado, sem explicação nem nota de revisão. A interface ainda não trata `withdrawn` de forma própria (PR 2b).

**CLI** `npm run import:source` aceita `--family ENADE|PND|POSCOMP` (padrão ENADE) e informa qual organizadora a família exige quando a URL não confere. `bootstrap:content` usa a família do catálogo. O download do catálogo (`download-sources.mjs`) continua restrito ao Inep até o PR 3.

## Trilhas, cursos e áreas (migration 036, ADR-018)

Uma **trilha** é o que o estudante escolhe estudar: uma família de provas oferecida para um curso (`enade-computacao`, `poscomp`, `pnd-computacao`). Regras e motivos na [ADR-018](ADR-018-tracks-courses-areas.md).

**Rotas públicas** (sem sessão). Só aparecem trilhas de famílias ligadas em `EXAM_FAMILIES`:

| Método e caminho (prefixo /api) | Entrada | Retorno |
| --- | --- | --- |
| GET /tracks | — | `{tracks: Track[]}` em ordem de `position` |
| GET /tracks/:id | id da trilha | `TrackDossier`; 404 "Trilha não encontrada." se o id não tiver o formato de trilha, se não existir ou se a família estiver desligada |

`Track` = `{id, path, name, description, family:{id,slug,name,fullName,category,authorCredit}, course:{slug,name}, counts, years, available}`.
- `counts` = `{official, authored, generated, discursive, editions, fullExams}`:
  - `official`, `authored` e `generated` contam as objetivas que entram em treino (versão atual publicada e elegível);
  - `discursive` conta as discursivas publicadas;
  - `editions` conta as provas conferidas da família e do curso com ao menos uma questão publicada, objetiva ou discursiva (as mesmas de `TrackDossier.editions`);
  - `fullExams` conta as que viram prova completa (formato cadastrado e ao menos 10 objetivas).
- `years` = `{first, last}`: anos da primeira e da última dessas edições, ou `null` sem edição. A estante e a página inicial mostram o intervalo sem buscar o dossiê.
- `available` é verdadeiro quando a trilha tem ao menos uma questão **oficial** publicada, objetiva ou discursiva (`official + discursive > 0`). Autorais e geradas sozinhas não abrem uma trilha: o acervo autoral de Computação vale para todas as trilhas do curso, e o POSCOMP ficaria disponível sem nenhuma prova. O seletor e o `sitemap.xml` mostram só trilhas disponíveis.

`TrackDossier` = `{track: Track, pageTitle, areas, formats, editions, years}`, para a página da trilha. `pageTitle` é o mesmo `<title>` do HTML do servidor.
- `areas`: `[{slug, name, scope: "FAMILY"|"COURSE", official, authored, generated}]`. As áreas da família (FG do ENADE) vêm primeiro, depois as do curso, por posição; áreas sem questão entram com zero.
- `formats`: `[{id, yearFrom, yearTo, modality, minutes, questionCount, optionCount, blocks:[{label, first, last}]}]`, do mais recente ao mais antigo (`exam_blueprint` da família e do curso).
- `editions`: `[{id, year, modality, area, title, officialUrl, objectives, general, discursive, fullExam, minutes, questionCount, path}]`. São as provas conferidas da família e do curso com ao menos uma questão publicada, objetiva ou discursiva, do ano mais recente ao mais antigo. `objectives` conta as objetivas elegíveis; `general`, quantas delas são de área da família (FG no ENADE; zero nas demais). `fullExam` indica se a prova completa está disponível; `minutes` e `questionCount` vêm do formato (nulos sem formato). `path` é a página pública da edição (ADR-019), ou `null` quando ela não tem página: variante que dividiria o endereço, ou edição sem objetiva pública (só discursivas).
- `years`: o mesmo de `track.years`.

**Parâmetro `track`** (id da trilha, opcional) nas rotas do aluno:

| Rota | Com `track` |
| --- | --- |
| `GET /catalog?tracks=id1,id2` | União de 1 a 25 trilhas habilitadas, sem duplicar questões nem áreas comuns. Não combine com `track`. Sem os dois parâmetros, busca no acervo habilitado inteiro. |
| `GET /catalog?track=` | itens, totais, resumo, sugestões e facetas só da trilha; `area` precisa ser da trilha |
| `GET /practice?track=` | disponibilidade e áreas da trilha; `errors` só da trilha |
| `POST /practice` `{…, track}` | seleção dentro da trilha; `area` precisa ser da trilha; a tentativa guarda a trilha |
| `GET /editions?track=` | só as provas da trilha |
| `GET /me/progress?track=` | áreas, publicadas, primeiras respostas e erros da trilha |
| `GET /review?track=` | caderno de erros só com questões da trilha |
| `GET /discursive?track=` | só as discursivas da trilha |

- **Sem `track`** (ou `track=` vazio): como antes, todo o acervo das famílias ligadas. As áreas são as de todas as trilhas ligadas; hoje, FG mais as 17 de Computação, a mesma lista de 18 de antes.
- **Trilha desconhecida, de família desligada, repetida ou não textual:** 400 "Trilha inválida.".
- **Ao lado do nome, as áreas ganham `slug`:** nas facetas do catálogo (`facets.areas`), na disponibilidade do treino (`areas`, `generated.areas`) e no desempenho (`areas[].slug`).
- **Tentativas:** `AttemptSummary` e o detalhe ganham `track` (id ou `null`). Repetir o `requestId` com outra trilha responde 409. Continua valendo uma tentativa em andamento por pessoa, em qualquer trilha.
- **Edições:** cada edição de `GET /editions` traz `track`. `POST /editions/:source/attempts` não recebe trilha, porque a edição já pertence a uma.
- **Simulado no formato 2026** (`/formats/enade-2026`): pertence à trilha `enade-computacao`. A web só o oferece nela.

**Pertencimento.** Uma questão está numa trilha quando a área dela é da família da trilha (FG do ENADE vale para todos os cursos do ENADE), ou quando o curso dela é o da trilha. Nos dois casos, uma questão oficial precisa ser de prova da família da trilha. A regra está em `track_contains(trilha, família, curso, topic)`.

**Banco:**
- `exam_course(slug, name)`.
- `exam_track(id, exam_family_id, course_slug, path, name, description, position)`: caminho `/<slug da família>` ou `/<slug da família>/<curso>`, único; uma trilha por família e curso.
- `question_area(exam_family_id | course_slug, slug, name, position)`: exatamente um dos dois escopos. Slug, nome e posição são únicos no escopo. Nome de área de família não repete nome de área de curso.
- `editorial_question.course_slug`: na oficial, o banco copia o curso da prova; nas demais, o padrão é `computacao`. Imutável.
- `practice_attempt.track_id`: só no treino parcial.
- `source_document.course_slug` e `exam_blueprint.course_slug` passam a referenciar `exam_course`.

**SEO no servidor** (só quando a API serve a web, com `WEB_DIST`; código em `apps/api/src/seo.ts`, `site-pages.ts` e `public-page-html.ts`):
- `GET /robots.txt` libera `/api/question-images/`, bloqueia o resto de `/api/`, as telas de estudo pessoal (`/caderno`, `/treino`, `/conquistas`, `/perfil`) e as de equipe (`/curadoria`, `/administracao`) e aponta o sitemap.
- `GET /sitemap.xml` é um índice (ADR-019):
  - `/sitemaps/paginas.xml` lista `/`, `/gabarito-2026` e as trilhas disponíveis;
  - cada trilha com edição pública tem `/sitemaps/{id da trilha}.xml`, com as edições e as questões canônicas, o `lastmod` da última publicação e os recortes na extensão de imagens do Google;
  - o índice leva o `lastmod` de cada trilha. Sitemap de trilha sem edição pública responde 404.
  - Todas as rotas respondem a GET e HEAD com `Cache-Control: public, max-age=3600`.
- O HTML de um caminho de trilha disponível, de edição ou de questão pública (com ou sem barra final) sai com `<title>`, `description`, `canonical` (a partir de `APP_ORIGIN`), Open Graph, `BreadcrumbList` e uma prévia do conteúdo (`<div id="page-preview">`) logo depois do `<app-root hidden>`. A web troca a prévia pela página interativa. Na questão repetida, o canonical aponta para a primeira ocorrência.
- Qualquer outro caminho abaixo de uma trilha disponível responde 404 com `noindex` e sem prévia. Os demais caminhos mantêm o cabeçalho do `index.html`.
- As trilhas e o catálogo público ficam em cache por um minuto. Se o banco falhar, a página sai com o cabeçalho padrão e o erro não fica em cache.
- O título acompanha a navegação na web: trilha, edição e questão usam o `pageTitle` da API (o mesmo do servidor); o endereço inexistente, "Página não encontrada · Caderno"; as demais telas, o título do `index.html`.

## Páginas públicas de edição e de questão (SEO-Q1, ADR-019)

Leitura pública, sem sessão, como `GET /tracks`. Nenhuma das rotas cria sessão nem traz a explicação. Regras na [ADR-019](ADR-019-public-question-pages.md); código em `apps/api/src/public-catalog.ts` (catálogo) e `public-pages.ts` (leitura e rotas).

| Rota | Entrada | Resposta |
|---|---|---|
| GET /tracks/:trackId/editions/:segment | id da trilha; segmento `2021-bacharelado`, `2024`… | 200 `PublicEdition`; 404 "Página não encontrada." se o formato for inválido, a trilha estiver indisponível ou a edição não tiver página pública |
| GET /tracks/:trackId/editions/:segment/questions/:number | número oficial, 1–999 | 200 `PublicQuestion`; 404 se a questão não for pública ou tiver saído do ar |
| GET /collection/index | — | 200 `{tracks:[{id,editions:[{path, shortLabel, year, questionCount, cover, firstPath, numbers}]}]}` |
| GET /collection/edition | `path` exato da edição pública | 200 `{trackId, path, shortLabel, year, questionCount, cover, questions}`, 404 se ausente, repetido ou fora do catálogo |
| GET /collection | `track` opcional, ID de uma trilha pública | 200 `{tracks:[{id, editions:[{path, shortLabel, year, questionCount, cover, questions:[{versionId, number, topic, subject, hasResolution, path}]}]}]}`: questões públicas em ordem, 404 para trilha vazia, repetida ou fora do catálogo |
| GET /exam-covers/:sha256.webp | — | 200 `image/webp` da capa, com `Cache-Control: public, max-age=86400`; 404 "Capa não encontrada." se o nome não for de uma capa do manifesto ou se a edição dela não tiver página pública |
| GET /exam-booklets/:examSha256 | — | Protótipo ([ADR-025](ADR-025-open-booklet.md)). `{width,height,pages,questions:[{number,path,subject,areas,letters}]}`: as páginas do caderno e a posição, em frações da página, das questões publicadas e das letras. O endereço vem em `booklet` de `GET /collection/edition`. 404 se a prova não tiver página pública ou páginas geradas |
| GET /exam-pages/:sha256.webp | — | 200 `image/webp` de uma página do caderno, com as mesmas regras da capa |
| GET /search | `q` (até 80 caracteres e 8 termos), `track`, `resolved=1`, `page=1` e `after` opcionais | 200 `SearchResult`, 409 se o cursor saiu do resultado; 400 com a mensagem se a busca passar dos limites ou vier repetida; 404 "Trilha não encontrada." se `track` não for uma trilha do catálogo |

- A resposta de questão inclui `coverUrl` para o marcador do Fichário. É a URL pública da miniatura da edição ou `null` quando a capa falta ou a página já contém questões.
- **Segmento:** o ano, mais `-bacharelado` ou `-licenciatura` nessas modalidades. Caderno comum, docente, tecnologia e pós-graduação ficam só com o ano.
- **`PublicEdition`:** `{path, segment, label, shortLabel, year, modality, area, exam:{title,url}, answerKey:{title,url,finality}, questionCount, pageTitle, track:{id,path,name}, family:{id,name,fullName,authorCredit}, editionId, fullExam, minutes, firstImage, questions:[{number,path,canonicalPath,title,topic,excerpt}]}`, com as questões em ordem de número.
  - `label` é o nome completo ("ENADE Computação 2021 · Bacharelado"); `shortLabel`, o do caminho de navegação ("2021 · Bacharelado").
  - `firstImage` é `{url,byteSize}` do primeiro recorte da primeira questão publicada ou `null` se ela não usar imagem.
  - `editionId` é a prova em `/provas`; `fullExam` e `minutes` dizem se a prova completa está disponível e quanto dura, como no dossiê.
  - `excerpt` é o início do enunciado em uma linha de texto (até 110 caracteres, sem marcadores de código ou de figura), o mesmo da prévia.
- **`PublicQuestion`:** `{path, canonicalPath, pageTitle, number, versionId, title, topic, track, edition, family, prompt, presentation, reviewOrigin, options:[{id,letter,text}], images:[{url,width,height,page,byteSize}], source:{page}, position, total, previous, next}`. A partir de 21/12/2026 a questão omite `officialAnswer` e `edition.answerKey`. A correção informa a resposta após confirmar. Para consulta independente, use a folha da edição. A propriedade `edition` é o resumo sem a lista de questões. Os campos `previous` e `next` são `{number,path,title}` ou `null`.
- **`finality` do gabarito** (D10): `ONLY_PUBLISHED` aparece como "Gabarito publicado", com o aviso de que é o único publicado; `DECLARED` ou nulo, como "Gabarito definitivo". O rótulo não nomeia a instituição, para valer em todas as famílias.
- **O que entra:** a versão atual publicada de questão oficial, com a mesma seleção do treino (`eligible`), de família servida e de trilha disponível.
- **O que fica fora:** questões autorais, geradas, não publicadas e discursivas, e as variantes, que são edições que dividiriam o mesmo segmento na trilha.
- **`canonicalPath`:** igual a `path`, salvo quando a mesma questão aparece antes em outra edição.
  - Mesma questão: enunciado e alternativas normalizados iguais, na mesma família e no mesmo ano. Enunciado com menos de 40 caracteres não é comparado.
  - A primeira é decidida pela trilha, depois pela modalidade e, por fim, pelo número.
- **`/collection/index`** alimenta a estante pública. O vetor `numbers` preserva os números oficiais publicados e as lacunas. O primeiro caminho público é `firstPath`, ou `null` em uma edição vazia. A estante não baixa as versões nem os assuntos de todas as questões.
- **`/collection/edition`** entrega uma única edição do catálogo e acrescenta `trackId`. A aplicação envia o caminho da edição, por exemplo `?path=%2Fenade%2Fcomputacao%2F2021-bacharelado`. O servidor consulta o índice de caminhos públicos e jamais busca um endereço externo. O navegador confere a versão e a rota da questão antes de oferecer a retomada.
- **`/collection`** retorna só o mapa da trilha indicada em `?track=enade-computacao`, por exemplo, ao folhear uma prova. Sem o parâmetro, o mapa inclui todas as trilhas públicas. Salvas cruza os IDs no navegador para manter a lista pessoal fora da requisição. O filtro `resolved=1` de `/search` usa o mesmo critério de `hasResolution` antes das contagens e sugestões. ENEM permanece sem resolução (D26). O mapa usa o total oficial quando disponível e preserva lacunas. Não há enunciado na coleção. As trilhas e edições são as mesmas das páginas públicas. Os nomes e contagens das trilhas vêm de `GET /tracks`.
- **`cover`:** a página 1 do PDF oficial da prova, `{titlePage, images:[{url, width, height}]}` em 300 e 600 px de largura, ou `null` se a prova não tiver capa gerada.
  - `titlePage` falso quer dizer que a página 1 já é a questão 1 (POSCOMP 2026): a imagem existe, mas não serve de capa na frente do leque.
  - As capas ficam em `data/exam-covers`, com o manifesto, e são geradas por `npm run render:covers` a partir dos PDFs em `.local/sources` (ver docs/OFFICIAL-SOURCES.md). A capa é ligada à prova pelo SHA-256 do PDF; a API confere o hash de cada imagem ao ler o manifesto.
- **`/search` ("Isso já caiu?"):** onde um assunto caiu nas questões das páginas públicas.
  - `SearchResult`: `{query, track, partial, total, editions:[{path, numbers}], tracks:[{id, total}], suggestions:[{term, total}]}`. `query` é o texto sem espaços nas pontas, para a web descartar respostas de buscas antigas.
  - O texto da questão (enunciado sem as linhas de marcador, área e alternativas) e o buscado passam sem acento e em minúsculas. Saem as palavras de uma letra, as de ligação ("de", "para", "com"…) e a pontuação nas pontas da palavra; `+` e `#` ficam (C++, C#).
  - Cada termo vale no começo de uma palavra, e a questão precisa ter todos. Até duas letras, só a palavra exata (IP não acha "IPv6"). Terminado em "ão" ou "ões", com seis letras ou mais, acha também "-ivo" ("recursão" acha "recursiva", não "recursos"). Plural com cinco letras ou mais acha o singular.
  - `partial`: a última palavra tem até duas letras (uma sigla ou uma palavra ainda sendo digitada); a web mantém o resultado anterior em vez de mostrar "nada".
  - `total` e `editions` ficam no escopo de `track`; as edições seguem a ordem do catálogo, com os números em ordem. `tracks` conta o acervo inteiro, da trilha com mais questões para a com menos, para a web dizer onde mais o assunto caiu.
  - `suggestions`: assuntos para testar, de Computação, só os que acham questão no escopo. A resposta sem `q` traz só elas, exceto ao listar todas as questões com resolução em modo paginado.
  - Com `page=1`, a resposta ganha `page: {items, next}`. Cada item tem `label` da edição e `question` com os mesmos seis campos públicos de `/collection`. Vêm até 12 itens. A numeração em `editions` e os totais cobrem todos os resultados. Sem termo e com `resolved=1&page=1`, o recorte contém todas as questões com resolução no escopo.
  - Para continuar a mesma consulta, mantenha `page=1` e envie `after` com o valor opaco de `next` codificado na URL. O fim é `null`. A referência é a versão pública da última linha exibida. Se ela sair do conjunto, o servidor responde 409 e a interface oferece atualizar a busca. Referência vazia, repetida, acima de 512 caracteres ou desacompanhada de `page=1` resulta em 400. Não há sessão nem registro adicional da consulta.
  - Não há ordenação por relevância nem trecho do enunciado: a página inicial mostra onde caiu, e a questão abre na página dela.
- **Cache:** o catálogo (edições, números e canonicais) fica 60 s em memória. O índice da busca é refeito junto com ele. A questão é lida do banco a cada pedido. Uma retirada vale na hora para a questão e em até um minuto para a lista.

## Discursivas (DISC-1, ADR-013)

Qualquer sessão de estudo (visitante ou conta):

| Método e caminho (prefixo /api) | Entrada | Retorno |
| --- | --- | --- |
| GET /discursive | — | discursivas publicadas com `status` (`NEW`, `DRAFT`, `SUBMITTED`, `ASSESSED`) e `score` da autoavaliação |
| GET /discursive/:id | — | título, área, assunto, `criteria` (`{label,points}`), links do Inep, `promptImages`, `response`; `standardImages` só depois do envio |
| PUT /discursive/:id/response | `{body,baseRevision}` (até 6000 caracteres) | `{revision}`; 409 se a revisão mudou ou a resposta já foi enviada |
| POST /discursive/:id/submit | `{body,baseRevision}` (texto não vazio) | `{response,standardImages}`; o texto não muda mais |
| PUT /discursive/:id/assessment | `{levels}`, um 0/1/2 por item | `{levels,score}`; 409 antes do envio |

Na importação, `POST /imports` aceita `standard` (PDF) e `standardUrl`, sempre juntos; `GET /imports/:id/pages/:n?doc=standard` mostra o padrão; `PUT /imports/:id/items/:key` aceita `standardBoxes` e `criteria` nas discursivas.

## Turmas, aulas e presença (AULA-1, D13)

Professores e administração (403 para os demais):

| Método e caminho (prefixo /api) | Entrada | Retorno |
| --- | --- | --- |
| GET /classes | — | turmas com totais de pessoas e aulas e a próxima aula |
| POST /classes | `{name,editionYear}` | 201 `{id}` |
| GET /classes/:id | — | turma, `members` (presenças, se já tem conta pelo prontuário), `lessons` e `teachers` disponíveis; `suggestedTeacherId` é o professor da sessão, ou `null` para administração (inclusive com os dois papéis) |
| POST /classes/:id/members | `{text}` colado da planilha (nome, prontuário, e-mail opcional; tab, `;` ou `,`) | `{added,updated,skipped}`; prontuário identifica a pessoa na turma |
| POST /classes/:id/members/:member/remove | `{}` | `{removed:true}` |
| POST /classes/:id/lessons | `{startsAt,endsAt,room,subject,topic?,teacherId}` | 201 `{id}`; fim depois do início; professor com papel |
| GET /lessons/:id | — | aula e `roll` (lista da turma com a situação nesta aula) |
| PUT /lessons/:id/attendance | `{entries:[{memberId,status,note?}]}` (`PRESENT`, `ABSENT`, `LATE`, `EXCUSED`) | `{saved}`; só pessoas da turma da aula |
| GET /classes/:id/attendance.csv | — | CSV (UTF-8, `;`) no formato da planilha: P, F, A (atraso), J (justificada), total e % |
| GET /classes/:id/dashboard | — | painel PROF-1: `students` (presença, questões, acertos na 1ª tentativa, treinos concluídos, último estudo), `areas` (alunos, 1ªs tentativas e acertos por área), `lessonsWithRoll` e `backfilled` |

Aluno: `GET /my/lessons` → `{lessons}` das turmas em que o prontuário da conta está, com a própria situação de presença.

O painel conta só a primeira resposta de cada aluno a cada questão editorial (`answer_event`, migration 018, somente inserção; cada `PUT /questions/:id/answer` grava um evento). Respostas anteriores ao histórico entram como `BACKFILL` com a última escolha e são contadas em `backfilled`. A tela omite o percentual com menos de 10 respostas e marca presença abaixo de 75%.

## Estudo diário: meta, conquistas, ranking, flashcards e fichas (ENG-1, FLASH-1, LIB-1)

Detalhes do algoritmo e das regras em [FLASHCARDS.md](FLASHCARDS.md). Rotas de quem está na sessão (visitante ou conta):

| Método e caminho (prefixo /api) | Entrada | Retorno |
| --- | --- | --- |
| GET /me/engagement | — | `{goal, goalChosen, today, streak, best, days[28]{day,count,met,forgiven}, achievements[]{code,title,description,icon,tier,unlockedAt,isNew,progress}}`. Com `goalChosen: false`, `goal` é o valor inicial do seletor (5); `streak`, `best` e `met` são calculados com ele, mas a interface não os mostra e não há medalhas de meta ou sequência |
| PUT /me/goal | `{dailyTarget}` (1 a 50) | engagement atualizado |
| POST /me/achievements/seen | `{}` | `{status:"SEEN"}`; tira o "novo" das medalhas |
| GET /ranking | — | `{top[≤20]{position,name,days7,days30,me}, me{position|null,days7,days30}|null, visible, canJoin}`; só contas visíveis |
| PUT /me/ranking | `{visible}` | `{visible}`; 403 para visitante |
| GET /flashcards | — | `{reviewedToday, decks[]{deck,area,title,description,total,due,fresh,mastered}}` |
| GET /flashcards/session?deck= | baralho opcional | `{cards[]{id,deck,area,front,back,isNew,preview[4]}}`; vencidos primeiro, até 10 novos, máx. 30; `preview` em minutos por nota |
| POST /flashcards/:card/review | `{grade}` (1 errei, 2 difícil, 3 bom, 4 fácil) | `{dueInMinutes, stability, difficulty}`; 404 se o cartão não existe |
| GET /sheets | — | lista `[{slug,area,title,summary}]` |
| GET /sheets/:slug | — | ficha com `sections`, `pitfalls`, `references`; 404 se não existe |


### Simulado autoral no formato ENADE 2026 (SIM26-1)

Este modo combina questões históricas publicadas de Ciência da Computação, em cadernos de Bacharelado ou compartilhados; não importa nem representa uma prova oficial de 2026. Usa sessão anônima ou conta e a mesma tentativa das rotas `/api/practice/:id` (leitura, itens, pausa, retomada, conclusão e cancelamento).

- `GET /api/formats/enade-2026`: `{ format: { year: 2026, general: 15, specific: 30, discursive: 1, minutes: 240 }, counts: { general, specific, discursive }, missing: { general, specific, discursive }, available, lastResult }`. `lastResult` é null ou `{ attemptId, correct, total, finishedAt }` da última tentativa concluída pela pessoa. A disponibilidade exige os três blocos completos. Demos, versões não publicadas, fontes não verificadas, Licenciatura/PND e anos a partir de 2026 ficam de fora.
- `POST /api/formats/enade-2026/attempts`, corpo estrito `{ requestId: UUID }`: cria uma tentativa `kind: "FORMAT"`, `formatYear: 2026`, `size: 45`, com quatro horas no servidor. Posições 1–15 são FG e 16–45 específicas, em ordem sorteada dentro do bloco. Há exatamente uma discursiva específica. A mesma solicitação repete a mesma tentativa; configuração diferente ou outra tentativa ativa retorna 409. Sem quantidade suficiente, 409 e nenhuma tentativa parcial é gravada.
- A leitura de tentativa inclui `formatYear` e `discursive: [{ id, number }]`. As versões das objetivas, o vínculo da discursiva, os critérios e os recortes ficam fixos. Não há resposta correta, explicação, fonte de gabarito nem padrão discursivo antes da conclusão. O resultado reutiliza `summary.byBlock`; acertos objetivos e autoavaliação discursiva não são somados numa nota ENADE.
- `GET /api/practice/:id/discursive`: metadados da discursiva fixada, `promptImages` e `response: { body, revision, submittedAt, assessment }`. Antes de concluir, `standardImages: []`, `standardUrl: null`, `submittedAt: null`. Depois de concluir, o texto fica imutável, inclusive se estiver em branco, e o padrão é liberado. Uma resposta antiga do estudo livre não é reutilizada.
- `PUT /api/practice/:id/discursive/response`, corpo estrito `{ body: string, baseRevision: integer }`: até 6000 caracteres, revisão inicial zero. Salva com comparação de revisão; repetição exata é idempotente. Conflito entre abas, pausa ou conclusão retorna 409. Prazo vencido conclui com o texto já salvo e recusa a alteração.
- `PUT /api/practice/:id/discursive/assessment`, corpo estrito `{ levels: [0|1|2 por critério] }`: apenas após concluir. Retorna `{ levels, score }`, uma estimativa de autoavaliação, sem correção por IA.
- `GET /api/practice/:id/discursive/images/:sha256.webp`: exige o proprietário da tentativa; padrão apenas após concluir. URL de outro proprietário ou padrão ainda fechado retorna 404. As imagens usam `Cache-Control: private, no-store`.

A configuração e os 45 itens mais uma discursiva são conferidos também pela migration 029. Repetir uma tentativa não reaproveita o texto discursivo anterior nem concede acesso ao resultado de outra identidade.

## Núcleo por área (NUC-1)

Detalhes em [CORE-CONCEPTS.md](CORE-CONCEPTS.md). Rotas de quem está na sessão (visitante ou conta):

| Método e caminho (prefixo /api) | Entrada | Retorno |
| --- | --- | --- |
| GET /core | — | `{areas[]{slug,area,title,summary,history{editions[]{year,count},total},share,concepts,confidence,priority}}`; `share` e `priority` são `null` na Formação Geral |
| GET /core/:slug | — | área completa: `concepts[]{id,name,definition,example,level,questions[]{id,year,subject}}`, `facts`, `pairs`, `cues`, `traps[]{pattern,text}`, `references`, `deck`, `sheet`, `history`, `confidence`; `questions[].id` é a versão publicada neste banco; 404 se não existe |
| GET /core/:slug/lessons/:concept | — | lição do conceito (LIB-2): `{concept,body[],figure{src,alt}\|null,example{title,code,steps[],check},mistake,recall[]{q,a}}`; 404 se a área ou o conceito não tem lição |
| PUT /core/concepts/:id | `{level}` (0 não sei, 1 mais ou menos, 2 sei explicar, `null` apaga) | `{slug,level,confidence}`; 400 para nível inválido, 404 para conceito inexistente |

`GET /core/:slug` também traz `cover` (capa da área ou `null`) e, em cada conceito, `lesson` (`true` quando há lição) e `appearances[]{id,year,subject}`: todas as vezes que o conceito caiu, com `id` da versão publicada ou `null` quando a questão não está publicada neste banco. `questions[]` continua só com as publicadas. Detalhes das lições em [LIBRARY-LESSONS.md](LIBRARY-LESSONS.md).

`confidence` = `{value, self, rated, answers, attempts, cards}`; `answers` é `null` sem respostas na área e `cards` é `null` em área sem baralho.

## Questões geradas por IA (GEN-1)

Detalhes em [GENERATED-QUESTIONS.md](GENERATED-QUESTIONS.md).

- `GET /catalog` aceita `origin=generated`. Sem o parâmetro, o catálogo continua só com oficiais e autorais (itens, contagens, sugestões e facetas). Com ele, mostra apenas as questões `AI_GENERATED`. Qualquer outro valor devolve 400.
- `GET /questions/:id` funciona igual para as geradas; `origin` é `AI_GENERATED` e `authorCredit` traz "Gerada por IA (Claude) …".
- `GET /core/:slug` traz `generatedTotal` e, em cada conceito, `generated[]{id,title}` com a versão publicada.
- `GET /me/progress` ignora respostas a questões geradas.

## Novidades (NEWS-1)

Detalhes em [NEWS.md](NEWS.md). Rotas de quem está na sessão (visitante ou conta):

| Método e caminho (prefixo /api) | Entrada | Retorno |
| --- | --- | --- |
| GET /news | — | `{items[]{id,date,title,summary,action{label,destination}\|null,seen},unseen,autoOpen}`; mais recentes primeiro; `autoOpen` só é `true` com novidade não vista e pelo menos uma resposta da identidade |
| POST /news/seen | `{ids[]}` (1 a 50 ids existentes) | o mesmo de `GET /news`; repetir não muda nada; 400 para lista vazia ou id desconhecido |


### Folha de respostas de uma edição

`GET /api/tracks/:trackId/editions/:segment/answer-sheet` devolve `editionId` e `items` com `versionId`, `number`, `path`, `letters` e `answer`. É o mesmo gabarito público da página de cada questão. A ordem das opções determina as letras. Uma troca de versão durante a vida do cache ou a retirada de uma objetiva impede servir a folha antiga (404). O índice preserva a numeração original e as ausências.

A conferência é local. Esta operação não recebe marcações, não cria tentativas e não alimenta estatísticas. A página da edição continua identificando o PDF e a condição do gabarito. O recurso depende de edição pública com itens oficiais. Não serve de autorização para novos exames ou publicação de gabaritos.
