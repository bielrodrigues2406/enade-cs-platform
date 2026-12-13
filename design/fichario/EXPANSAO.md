# Como receber novas provas

**Direção de Gabriel, 13/12.** Concluir o design antes da produção de conteúdo em massa. Concorrência não elimina uma categoria. A ordem abaixo é proposta de investigação. Nenhuma família nova foi publicada aqui.

| Frente | Primeiro experimento | O que precisa ser verificado antes de publicar |
|---|---|---|
| ENADE nacional | Encontrar qualquer curso, depois comparar bacharelado e licenciatura no mesmo ano | Catálogo do Inep, edições compartilhadas, formato por ano, assuntos e direitos |
| Pós-graduação | POSCOMP em Computação, investigar Exame ANPEC em Economia e EUF em Física | Editais dos organizadores, uso por programa, provas liberadas, alternativas e pesos. Não prometer equivalência de seleção |
| OAB | Primeiro piloto profissional sugerido. Abrir uma edição de 1ª fase por disciplina e revisar erros por assunto | Fonte OAB/FGV, direitos, tipo de caderno, anulações, data da norma e atualização jurídica. Na 2ª fase separar peça, questões e espelho, com rascunho privado e revisão humana |
| ENEM, PND e concursos | Navegar por dia e caderno ou por órgão, cargo, especialidade e banca | PDF oficial, situação da publicação, recursos e gabarito final. ENEM sem comentário até liberação. Não generalizar a quantidade de itens |
| Inglês e outros idiomas | Investigar compreensão escrita e áudio com transcrição acessível | Licença de cada texto e áudio, nível, variedade linguística, direitos e privacidade de gravações |
| Certificações | Começar com objetivos públicos, itens autorais e amostras autorizadas | Programa, versão, data de validade e permissão. Excluir itens sigilosos e bancos vazados |
| Ingresso internacional | Investigar SAT, ACT e exames nacionais estrangeiros por país e instituição | Idioma, ano, formato adaptativo, calculadora, acessibilidade e licença. Não simular nota oficial sem modelo validado |
| Raciocínio e inteligência | Exercícios de lógica com explicação e figuras acessíveis | Limitar a treino. Não reproduzir testes restritos, estimar QI ou emitir diagnóstico |

## Contrato proposto para a equipe

1. Cadastrar categoria, família, nome curto e completo, organizador, crédito, idioma, fontes oficiais permitidas e situação editorial. Trilha associa família e curso ou especialidade. Edição identifica ano, modalidade, fase, dia e caderno quando aplicáveis. Preservar IDs e URLs, inclusive em renomeações.
2. Declarar capacidades por edição. Usar dados para decidir se há mapa, tempo, áudio, discursivas, gabarito, comentário e revisão. Ocultar passos vazios. Uma família sem cursos não deve ganhar um curso fictício.
3. Oferecer prévia para a curadoria com paleta validada, tipografia comum e arte opcional. Publicação global exige permissão, registro de mudanças e reversão. A escolha local atual altera só o navegador e pode voltar ao padrão. Marca azul e cores de acerto e erro são independentes.
4. Hoje há cadastro técnico em `apps/api/src/exam-families.ts`, categoria em `track-catalog.ts`, espelho no banco, trilhas e ativação por `EXAM_FAMILIES`. Antes de criar um painel, mapear essas validações e ler ADR-017/018/019/020. A interface sozinha não habilita uma prova.
5. Critérios de piloto incluem demanda observada, fonte pública, direitos, custo por item revisado e retorno ao estudo. Levantar tempo de conferência, recorte, acessibilidade, comentário e segunda revisão. Apresentar custo real por questão ao Gabriel antes de escalar. Não confundir acesso público com autorização de redistribuição.

## Decisão a testar após a [rodada de leitura](../../docs/reviews/leitura/README.md)

A família dá uma pista visual na estante. A trilha determina o contexto do aluno. A edição define o que é possível fazer. Não exigir arte, curso artificial ou uma nova rota por país.

### O que investigar primeiro

| Frente | Evidência consultada em 13/12 e hipótese de valor | Custo e condição de avanço |
|---|---|---|
| Economia | A [ANPEC](https://www.anpec.org.br/novosite/br/exame) descreve seleção anual para mestrados, conjuntos de itens V/F e regras de pontuação. Permitir revisar cada proposição. | Alto. Registrar unidade de pontuação, omissão e regra por edição antes de simular. Não converter as proposições em A–E. |
| Administração | O [Teste ANPAD](https://www.testeanpad.org.br/) separa instituições usuárias, estrutura, exemplos, espelho individual e gabaritos. Buscar pelo programa pode ser mais natural que pela sigla. | Alto. Confirmar permissão de cada amostra. Nenhum espelho de candidato deve ser coletado. |
| Matemática | A [SBM](https://www.profmat-sbm.org.br/ingresso/) distingue o acesso ao PROFMAT do exame de qualificação. Verificar se a pessoa procura o ingresso ou a prova interna. | Médio a alto. Separar finalidades e conferir fórmulas, diagramas e direitos de publicação. |
| Direito | O [portal da FGV](https://oab.fgv.br/) lista edições. A [46ª](https://oab.fgv.br/home.aspx?key=649) pede seccional antes de exibir os materiais. Testar a descoberta pela disciplina ou edição. | Alto. Vincular o documento, sua abrangência e regra temporal específica. O seletor de seccional não comprova que o caderno muda por UF. |

Priorizar entrevistas com concluintes de Direito e candidatos a pós-graduação. Pedir a prova que tentaram encontrar, observar a busca e a primeira questão que desejam rever. Medir sucesso, tempo e desistência com consentimento, sem registrar termos nem textos. Não há estimativa de demanda ou licença concluída. Usar como comparação de custo o tempo de revisão de um item ENADE existente. Manter EUF, CFC e demais frentes da tabela anterior em investigação.

### Descoberta e escala

- Buscar por nome, sigla, sinônimos locais, curso, especialidade e organizador. Na lista vertical, agrupar por família e mostrar uma linha por trilha. Exibir o país quando houver ambiguidade. Aceitar variações de acento sem mudar o nome original. Testar A–Z como alternativa à digitação.
- Separar índice leve de trilhas da carga de edições. Para milhares de ofertas, propor busca paginada por cursor estável, com contagem e facetas calculadas no servidor. Solicitar edições ao abrir a trilha, e mapa ao abrir a edição. Não carregar todos os enunciados para filtrar no celular.
- Guardar a âncora da lista por ID e contexto. Tentativas permanecem ligadas à pessoa, à trilha e à versão do item. Um caderno compartilhado pode servir a várias trilhas sem fundir históricos. Nunca reutilizar o último destino de outra conta. Uma URL pública continua canônica nas renomeações.
- Extensões de classificação são opcionais. Concurso pode ter órgão, banca, cargo e especialidade. Um certificado pode ter versão e vigência. País, idioma do documento e idioma da interface são campos independentes. A categoria serve à descoberta e não concede acesso.

### Prévia administrativa proposta

| Rascunho de família | O que conferir |
|---|---|
| Identificação | Categoria, nome completo, sigla, organizador, país, idiomas, crédito e fonte oficial com direitos e data de conferência. |
| Estrutura | Curso ou especialidade opcional, modalidade, edição, fase, tipo de caderno, duração, seções, tipos de item, pontuação e capacidades. |
| Prévia isolada | Alternar 320 e 1440, com e sem paisagem, nome longo, nenhuma edição, um caderno e muitos anos. Mostrar o nome institucional com a tipografia do Caderno e o selo de rascunho apenas na administração. |
| Cor | Selecionar pares já verificados para fundo, tinta, ação e foco. Exigir contraste 4,5:1 para texto normal e 3:1 para controles. Marca, erro e acerto independentes. A escolha pessoal local é reversível e não altera a prévia institucional. |
| Publicação | Separar rascunho, conferência, aprovação e publicação. O servidor valida permissão, versão, origem e capacidade por edição. Uma imagem ou cor nunca habilita conteúdo. Registrar autor, data, motivo e reversão. |

### OAB e contrato editorial

Na 1ª fase, entrar por disciplina ou edição e identificar o tipo do caderno antes de comparar. Conservar a numeração impressa de cada tipo. Só ligar itens equivalentes por mapeamento revisado. Guardar cada gabarito com URL, data, versão, situação preliminar ou definitiva e decisão de anulação por item. Uma alteração posterior mantém a resposta original e torna explícita a regra usada na nota. Excluir anuladas da recomendação de erro. Simulado somente com estrutura e critério daquela edição conferidos.

Uma explicação jurídica deve distinguir a norma aplicável na data do exame de uma atualização posterior. Registrar artigo, fonte, intervalo de vigência, responsável e revisão. Se a norma mudar, retirar a sugestão de revisão atual até reconferência. Na 2ª fase prever seleção de área, rascunho privado da peça e das respostas, espelho por critério e conferência humana. Não corrigir automaticamente a peça com um gabarito de alternativas.

Proposta de contrato por versão do item, sem API nova nesta entrega. Cada bloco opcional (explicação geral, justificativa vinculada ao ID da alternativa, passos, trecho conferido, região da imagem com página e hash, referência, conceito, relação entre itens) tem origem, versão, estado editorial, revisor e data. Sem bloco aprovado, omitir a seção. Sem evidência visual validada, manter a página original e apenas o comentário disponível. Nunca inferir equivalência de duas questões pelo título. ENEM segue ADR-020 inclusive na ausência de comentários autorizados.

Primeira hipótese de retorno a testar: depois de refazer, oferecer “Comparar com minha primeira resposta” apenas quando houver duas tentativas comparáveis da mesma versão. Mostrar escolha e gabarito de cada momento. Se a API preservar apenas o estado atual, não simular histórico. Não enviar reflexões à telemetria.
