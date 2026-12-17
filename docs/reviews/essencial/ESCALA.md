> Arquivo histórico anterior ao INT-1. As decisões e solicitações desta rodada não regem a revisão atual.

# Do curso ao caderno impresso

Proposta de produto e engenharia, 15/12/2026. Base 7aa013c. Nenhuma migração, importação ou liberação de família foi feita nesta rodada.

## Dimensionamento

| Recorte | Resultado | Limite da medida |
|---|---:|---|
| [ENADE, índice do Inep](https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enade/provas-e-gabaritos) | 21 páginas anuais entre 2004 e 2026 | 2020 e 2024 não aparecem na sequência consultada. Isso por si só não informa se houve aplicação. |
| [Planilha de índices](https://github.com/bielrodrigues2406/enade-cs-platform/blob/275df248b8e41b6a06a1760db88e8122e707f68b/docs/reviews/essencial/enade.csv) | 517 links intitulados Prova ou Prova 1 | Há blocos comuns como Formação Geral, além de URLs repetidas. Não equivale a 517 cursos. |
| Incluindo Prova 2 a Prova 5 | 609 referências, 603 URLs distintas somadas por ano | O índice de 2009 repete endereços. Versões de acessibilidade não entram nessa contagem. |
| ENADE, ordem de grandeza | Cerca de 20 mil posições como hipótese de planejamento | Cenário simples de 517 × 40 = 20.680. Há formatos de tamanhos diferentes, questões comuns e documentos separados. Não usar como contagem de itens, estimativa de inéditas ou número para a vitrine. |
| [ENEM regular](https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos), 1998–2025 | 3.753 posições objetivas por percurso | 11 × 63 + 17 × 180. Sem redação, uma língua por candidato. Para 2026, mais 180 no mesmo cenário, total de 3.933. |
| ENEM regular, com as duas línguas | Estimativa de 3.833 até 2025, ou 4.018 até 2026 | Acrescenta cinco itens por edição a partir de 2010. A simplificação de contar 185 já em 2009 na ADR-020 acrescentaria cinco. Revalidar nos PDFs antes do inventário final. |
| Microdados 2009–2025 | 7.303 na soma anual de itens distintos, 1.100 códigos de prova somados | Soma das 17 linhas da [ADR-020](../../ADR-020-enem-and-pnd-licenciaturas.md), com várias aplicações. Um código não é necessariamente um PDF. Não somar às posições regulares nem chamar a soma de itens únicos no período. |

Método do CSV. No índice do ENADE, seguir os endereços anuais indicados nas abas. Em cada HTML, remover tags internas dos textos das âncoras, decodificar entidades HTML e retirar espaços nas pontas. Contar títulos inteiros que coincidam com `Prova( [1-5])?`. Calcular em separado a contagem restrita a `Prova` ou `Prova 1` e os endereços distintos do conjunto maior. Guardar o SHA-256 do HTML da página consultada. Os hashes podem mudar com a navegação institucional. O levantamento não confere o conteúdo nem a disponibilidade de cada PDF.

Verificações adicionais no [índice de 2009](https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos/2009), [2010](https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos/2010) e [2026](https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos/2026). Os índices abriram. O servidor de arquivos retornou 503 para os três PDFs de conferência. Separar aplicação, modalidade e idioma continua necessário para um total certificado.

## O que já existe

A [ADR-017](../../ADR-017-multi-exam-architecture.md), a [ADR-018](../../ADR-018-tracks-courses-areas.md) e a [auditoria de manutenção](../../CQ2-MAINTAINABILITY-AUDIT.md) orientam a evolução. A arquitetura já tem suporte parcial à expansão. Recomendo continuar com o monólito modular e PostgreSQL. Separar a fila de processamento de documentos da interação com o aluno é mais urgente que distribuir os serviços.

- [035](../../../migrations/035_multi_exam.sql) tem exam_family, source_document, exam_blueprint e blocos por faixa de anos. As restrições de ano começam em 2002, bloqueando ENEM de 1998 a 2001. O formato FORMAT ainda fixa 45 questões em 2026. Revisar antes de reutilizar esse fluxo. Os 200 itens máximos de uma edição comportam os dois dias regulares do ENEM, mas duração e dia ainda precisam de modelagem.
- [036](../../../migrations/036_exam_tracks.sql) tem curso, área, trilha e caminho estável. A posição única global limitada a 999 precisa de revisão antes de milhares de trilhas. Edição e trilha têm cardinalidades diferentes. Um novo ano não consome outra posição de curso.
- **Atualização de 17/12/2026.** A [entrada](../../../apps/web/src/landing.component.ts) agora usa `GET /api/collection/index`, páginas de 12 referências na busca e um mapa por edição para validar o marcador. A API completa permanece disponível. [Medições e scripts](../indice-da-entrada/README.md) mostram 7.795 bytes de índice em 14 edições e 1.140.412 bytes em 2.000 edições sintéticas. Próximo passo é carregar as estantes por demanda sem restringir a descoberta global, reduzir a dependência da coleção em Salvas e no menu e medir a experiência de ponta a ponta.
- O banco já tem questões versionadas, importação, originais, imagens, respostas discursivas e publicação assistida. Preservar os contratos atuais e criar adaptadores por formato. Não repetir os dados das inscrições em cada nova família.

## Identidade e contrato proposto

1. Família → trilha → edição → aplicação → fase ou dia → caderno. Dar busca direta por sigla, curso, banca, cargo e alias. Quem digita “ENADE Computação 2021” vê primeiro as edições, depois ocorrências no texto. Um idioma de navegação, uma língua escolhida na prova e uma adaptação de acessibilidade são propriedades diferentes.
2. Associar o item oficial a um identificador externo com domínio da fonte e versão interna estável. No ENEM conferir CO_ITEM. A ocorrência proposta em exam_occurrence vincula a versão a documento, página, número impresso, aplicação, língua, permutação das alternativas e estado do gabarito. Proteger a chave de posição também quando a língua estiver ausente. Um item compartilhado não aumenta a quantidade estudada ao mudar a cor. Itens diferentes de Inglês e Espanhol podem compartilhar o número.
3. Aceitação mínima para o mapa. No exemplo de 2025 da ADR-020, 70 azul e 85 amarela devem abrir a mesma questão, com página, ordem e cor corretas. Ao retornar ao mapa, manter o caderno escolhido. Não gerar página pública para variantes sem referência canônica aprovada. Gabaritos provisórios, definitivos, anulações e retificações recebem versão e vigência. Congelar a versão usada em cada tentativa. Sinalizar uma retificação com opção de recalcular preservando o registro anterior.
4. Para ENADE, resolver Formação Geral compartilhada antes de agregar por curso. Diferenciar questões objetivas, discursivas e blocos de escolha. Uma planilha de conferência por curso deve registrar cobertura de cada posição com documento, hash, página, tipo, edição, situação e revisor. Só agregar após verificação dos gabaritos e equivalências. Divergência não vira acerto nem erro.
5. Para concurso, permitir órgão, banca, cargo, especialidade e edital. Para a OAB, separar número de exame de ano civil e versão da legislação do comentário. Primeira fase por tipo e disciplina com anuladas fora da pontuação ordinária. Segunda fase requer peça, respostas, espelho por item e revisão jurídica. A prévia visual não cria registro publicado. Exigir parecer antes do conteúdo. Para provas internacionais, armazenar país, localidade, termos de licença, formato e acomodação de tempo por aplicação. Evitar assumir múltipla escolha A–E em todos os casos.

## Roteiro de implantação

| Entrega | Primeiro teste antes de habilitar |
|---|---|
| Cadastro de família em rascunho | Prévia de índice, curso e mapa a 320 e 1440. Paleta AA, marca azul fixa, arte opcional e cor pessoal local separada. O servidor valida origens, permissão, licença e publicação mesmo que a prévia seja alterada. |
| Índice leve, sem substituir as rotas existentes | Medir bytes, consultas, memória e p95 com 200 cursos e 2.000 edições sintéticas fora da produção. Orçamento inicial de JS inferior a 500 kB. Verificar que uma página de curso não transfere questões de outros cursos. |
| Ocorrências e gabaritos em paralelo ao modelo atual | Ensaio reversível com duas cores, duas línguas, duas aplicações, uma anulada e uma retificação. Testar equivalência de histórico, SSR e autorização. Aprovar o contrato ENEM-MOD1 antes da migration. |
| Processamento assíncrono | Trabalhador com fila persistente e chave idempotente por hash, versão do extrator e operação. Repetir um lote interrompido sem duplicação, com prévia e conferente independente. Medir concorrência, atraso e erros antes de separar outro serviço. |
| Explicações | Versão, origem, referência, revisor, justificativas por alternativa, passos, conceitos e evidência visual opcional ligada à versão da imagem. Ausência de evidência deixa o original intacto. ENEM começa sem explicações, libera por área conferida. |
| Redação e IA | Proposta e coletânea licenciadas, rascunho privado, revisões do texto, rubrica versionada, devolutiva por competência e direito a exclusão. Começar pela autoavaliação. Qualquer IA depende de consentimento por envio, retenção definida, custo, validação e indicação explícita. Texto, buscas e respostas fora dos logs. Não estimar nota oficial ou condicionar acesso aberto a sequência de dias. |

A cada etapa, manter as rotas antigas durante a transição, comparar a leitura dos dois modelos, acompanhar divergências, validar restauração do banco e ter uma opção de voltar à leitura antiga. Não importar conteúdo na etapa visual.
