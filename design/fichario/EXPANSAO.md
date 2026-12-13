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
