> Arquivo histórico anterior ao INT-1. As decisões e solicitações desta rodada não regem a revisão atual.

# Antes de multiplicar o acervo

A proposta é manter o monólito modular NestJS e PostgreSQL. O que o aluno precisa para abrir a estante é um índice de provas e um marcador de retomada. Carregar perguntas de cursos que não foram abertos desperdiça rede e dificulta a primeira renderização. A página pública deve continuar disponível por SSR e sem cadastro.

## O que já existe

- [Arquitetura](https://github.com/bielrodrigues2406/enade-cs-platform/blob/01ff59881b48175a74cf4755716288e2ae215909/docs/ARCHITECTURE.md) e [auditoria CQ-2 do Antigravity](https://github.com/bielrodrigues2406/enade-cs-platform/blob/01ff59881b48175a74cf4755716288e2ae215909/docs/CQ2-MAINTAINABILITY-AUDIT.md). O repositório também guarda pareceres do Gemini sobre mercado e SEO. Não encontrei nesses materiais um mandato para separar a aplicação em serviços.
- Famílias, cursos, trilhas, documentos, blocos, versões, opções, importação e eventos históricos já existem. A revisão editorial e o processamento de documentos já têm fluxos. Antes de criar outra fila, medir vazão, retentativas e capacidade de retomar os processos existentes.
- A migration 018 preserva eventos de resposta. BACKFILL é a última resposta conhecida ao migrar, sem garantia de ser a primeira tentativa. A 019 já oferece rascunho de discursiva, revisão, entrega e autoavaliação. Não há motivo para duplicar essas rotinas sem mapear as diferenças da redação.
- A 035 restringe o ano do documento e das faixas do formato a partir de 2002. Isso impede as primeiras quatro edições do ENEM. O modo FORMAT usa 45 itens de 2026. A 036 limita a posição global das trilhas a 999. Mil edições da mesma trilha não são mil trilhas.
- [Contrato em revisão, fontes e contagens](https://github.com/bielrodrigues2406/enade-cs-platform/blob/01ff59881b48175a74cf4755716288e2ae215909/docs/reviews/essencial/ESCALA.md). Consultar as migrations seguintes e o schema atual antes de reservar uma alteração.

## Sequência recomendada

1. Separar o índice do detalhe. A página do acervo precisa de identificadores de família, trilha e edição, título, modalidade, ano, disponibilidade, contagens e URLs de capa com dimensões. O mapa e as questões chegam por edição. Em visita de retorno, resolver o identificador da versão e da ocorrência diretamente com a autorização do visitante ou da conta. Não procurar um marcador pessoal em todo o catálogo. Cache público não pode carregar resposta ou identidade.
2. Separar ocorrência de item e revisão. Ano, aplicação, fase ou dia, documento, cor, idioma, página e número identificam onde o item aparece. A seleção é apresentada por posição e persistida por ID. Guardar o mapeamento do caderno se as opções divergirem. Um número impresso tem domínio no caderno, sem servir de ID de resposta.
3. Tratar a mudança de gabarito como evento versionado. Congelar a chave lida na entrega e preservar a resposta anterior. Nova correção precisa de procedência, vigência e política de recálculo explícita. Para a OAB, vincular o comentário à legislação vigente na data e distinguir a pontuação das anuladas segundo o edital. Não presumir a mesma regra para todas as provas.
4. Antes de escalar, comparar leituras antiga e nova em paralelo em um conjunto controlado. Cobrir uma edição com duas línguas, uma com duas cores, duas aplicações, uma retificação e uma anulação. Conferir URL, ordem, gabarito, filtro, histórico, SSR e dono. Interromper se houver divergência de identidade ou de exposição de dados. Manter leitura antiga e ensaiar reversão até validar restauração e reprocessamento.
5. Redação só após separar proposta e coletânea licenciadas, versões do texto privado, rubrica da edição e devolutivas por competência. Diferenciar nova tentativa de revisão do mesmo envio. Excluir rascunho, impedir acesso cruzado e evitar logs de texto. Avaliação por IA depende de autorização por envio, retenção definida, análise de menores, custo, exclusão e avaliação humana. Não prometer nota oficial.

## O que o ensaio SQL verificou

Executado em PostgreSQL 17 de teste com tabelas temporárias, dados sintéticos e ROLLBACK. A tabela de ocorrência já não existia após o ensaio. Nenhuma migration ou conteúdo foi publicado. O par azul 70 e amarelo 85 ilustra a correspondência da ADR-020. Todas as opções e mudanças de gabarito no arquivo são fictícias.

| Caso | Resultado neste ensaio |
|---|---|
| Línguas | Inglês e Espanhol coexistem na posição 1 |
| Aplicações | O número 70 pode ocorrer em dois documentos distintos |
| Sem língua | A posição sem língua duplicada é rejeitada |
| Com língua | Mesma posição e mesmo idioma duplicados são rejeitados |
| Gabarito | Uma revisão que só existe em outra ocorrência é rejeitada |
| Anulação | A chave anulada com opção é rejeitada neste modelo |
| Histórico | O filtro por aluno e trilha retorna as duas tentativas do recorte |
| Cores | Duas tentativas equivalentes contam um item estudado |
| Revisões | O mesmo item aceita duas revisões distintas |
| Retificação | Uma entrega continua referenciando a chave preliminar após nova publicação |

O ensaio demonstra a viabilidade dessas relações. Não implementa controle de acesso, imutabilidade das chaves, validação de alternativa contra item, regras de bloco, integridade de hashes ou concorrência. Uma língua nula ainda pode coexistir indevidamente com uma língua especificada no mesmo número. A próxima validação deve rejeitar esse caso segundo o bloco da edição. A distinção de aluno e trilha foi verificada por consulta, sem teste de autorização de API.

## Quando reavaliar serviços

Medir separadamente o JavaScript inicial, as respostas da API, o número de consultas, tempo de resposta no percentil 95, memória e filas. Testar 200 cursos e 2.000 edições sintéticas fora de produção, com e sem lote de PDFs concorrente. Repetir a mesma consulta três vezes com cache frio e quente e depois obter uma amostra suficiente para percentis. Primeiro isolar os processos de documentos se o lote prejudicar o estudo. Considerar serviço independente quando houver medições de saturação, necessidade de isolamento ou responsabilidade operacional própria que o processo separado não resolva. Este teste de carga ainda não foi executado.

## Quanto custa abrir a estante

No acervo local, manter o caminho, a capa, as posições e o link da primeira questão de cada edição reduziu a resposta inicial de 120.666 para 7.823 bytes, **93,5% a menos de JSON**. Com gzip simulado, a redução foi de 90,6%. É uma projeção da resposta no cliente, ainda sem endpoint novo. O catálogo atual inclui metadados por questão, como tópico, disciplina, caminho, versão e presença de resolução. O ensaio não retira enunciados ou comentários, que já ficam fora dessa resposta.

| Amostra e formato | Edições | JSON (bytes) | Gzip (bytes) | Leitura p50 (ms) | Leitura p95 (ms) |
|---|---:|---:|---:|---:|---:|
| Local completo, 589 posições | 14 | 120.666 | 19.156 | 0,274 | 0,445 |
| Mesmo acervo, índice | 14 | 7.823 | 1.810 | 0,039 | 0,055 |
| Simulação completa, 80 mil posições | 2.000 | 17.505.525 | 3.881.033 | 35,743 | 38,554 |
| Mesma simulação, índice | 2.000 | 1.144.555 | 174.087 | 2,980 | 3,405 |
| Primeira página do índice simulado | 20 | 11.457 | 2.124 | 0,063 | 0,088 |

**Leitura.** O índice inteiro também cresce. Trazer a família aberta e servir 20 edições por página é uma hipótese a testar. O último cenário cobre somente dois cursos. O índice não basta para busca por assunto, presença de resolução, filtro de erros ou retomada. Essas consultas precisam de contratos próprios e de testes que contem também as viagens extras à API. Os IDs de ocorrência e as permissões continuam obrigatórios.

**Método.** Executar `node --expose-gc Medir-catalogo.mjs resposta-publica.json` com Node 24 e uma cópia local da resposta pública de GET /api/collection. Contar UTF-8 e simular gzip nível 6. Fazer cinco aquecimentos e cem medições de JSON.parse por formato, com coleta de lixo antes de cada uma e fora do cronômetro. O script confere as quatro propriedades preservadas. A simulação reutiliza a estrutura de metadados da amostra em 200 trilhas fictícias de dez edições com 40 posições, gerando novos caminhos e IDs. Medicoes-catalogo.csv contém os resultados. Diferenças de milésimos de segundo não justificam decisões de produto.

**Limite.** A medição isola serialização em bytes e custo de interpretar JSON em um processo Node local. Ainda faltam rede, banco, memória, SSR, navegador de celular, concorrência, imagens e a jornada com a busca. Nenhuma promessa de ganho de tempo de carregamento pode ser extraída desta tabela.
