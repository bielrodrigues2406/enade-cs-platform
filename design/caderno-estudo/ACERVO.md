# Do PDF à explicação conferida

A primeira otimização é evitar trabalho repetido com material que já existe. O projeto já faz download controlado, conferência do PDF, cálculo de caixas, geração de WebP, avisos e página de inspeção. A pergunta a medir é onde cada edição perde tempo com retrabalho. Não há cronometragem que permita afirmar que o recorte é o maior custo.

## O que foi testado neste PR

O utilitário [triagem.mjs](tools/triagem.mjs) lê o relatório e o manifesto de uma edição local. Não baixa documentos, grava no banco, publica itens, envia conteúdo a modelos ou modifica recortes. Rodar na raiz do repositório com Node, sem dependências extras.

```sh
node --test design/caderno-estudo/tests/triagem.test.mjs
node design/caderno-estudo/tools/triagem.mjs enade-2021-bacharelado-exam --metadata
node design/caderno-estudo/tools/triagem.mjs enade-2021-bacharelado-exam
node design/caderno-estudo/tools/triagem.mjs enade-2021-bacharelado-exam --blind
```

- O primeiro modo de consulta valida chaves, tipo, número, identidade e SHA declarado da prova, concordância das respostas, páginas e limites da caixa, presença de referência WebP e duplicação de nomes. Não abre imagens.
- O modo padrão compara tamanho e SHA-256 dos arquivos de objetivas com letra. Falhas de integridade bloqueiam o lote. Avisos exigem inspeção e não são prova de falha. O fluxo de discursivas e o tratamento de anuladas ficam separados.
- A saída cega contém apenas identificador da prova, chave do item e referências aos fragmentos em ordem, com página e SHA. Exige letra A–E e chave indicada como definitiva com hash informado. A regra é conservadora para esta demonstração. Edições com outro contrato, inclusive gabarito único sem indicação de definitivo, precisam de política explícita. Rodar a triagem normal antes para conferir avisos.
- A igualdade dos dois JSONs não valida duas fontes independentes. O utilitário não relê o PDF nem confere visualmente se uma alternativa foi cortada. Ele não autentica gabaritos. Dois JSONs gerados a partir de uma transcrição errada podem concordar. O responsável ainda deve conferir o documento publicado.

### Resultado real do ENADE 2021, bacharelado em Ciência da Computação

| Medida | Resultado |
|---|---|
| Entradas nos dois arquivos | 40 em cada, 35 objetivas e 5 discursivas |
| Fragmentos descritos | 47 no manifesto |
| WebP de objetivas com letra conferidos byte a byte por tamanho e SHA-256 | 37, sem divergência |
| Questões elegíveis para tentativa cega | 33, ainda sujeitas a revisão |
| Anulações | Q29 e Q33 |
| Mais de um fragmento | Q2, Q5, Q17, Q28, D3 e D5 |
| Avisos de linhas fora da caixa | D1 a D5, que exigem conferência no fluxo próprio |

O primeiro ensaio procurava todos os 47 arquivos em uma única pasta e falhou. O manifesto inclui 8 fragmentos de discursivas e 2 de anuladas fora da coleção de objetivas publicáveis. O teste agora distingue a ausência esperada de uma objetiva perdida. Nenhuma dessas dez imagens foi declarada validada. Os cinco testes cobrem também recorte fora da página, arquivo ausente, alteração de bytes, repetição de chave, divergência de gabarito e redução dos dados entregues ao resolvedor.

## Onde aproveitar o que existe

1. **Entrada.** A [importação da API](../../apps/api/src/exam-imports.ts#L39-L51) calcula a impressão digital do PDF. O [extrator](../../scripts/extract-questions.mjs#L170-L171) valida a origem. Registrar tempo de download, tentativas, origem e versão. Em nova coleta, separar URL alterada de bytes alterados. Se muda apenas o gabarito, reabrir comparação das respostas afetadas, preservando o recorte se o caderno é idêntico.
2. **Extração.** [renderCrops](../../scripts/extract-questions.mjs#L389-L460) registra páginas, DPI, ferramentas e ajustes, renderiza WebP e gera HTML de inspeção. A função limpa o diretório alvo. Experimentos de cache devem usar uma saída de trabalho própria, evitando apontar a execução para o acervo versionado. Prototipar cache pelo hash do PDF, número da página, caixa, DPI, versão das ferramentas e correções manuais. Invalidar se qualquer componente mudar.
3. **Triagem.** Na folha de inspeção existente, ordenar primeiro itens sem alternativa final, imagens ou tabelas partidas, múltiplos fragmentos, avisos e diferenças de gabarito. Conferir uma amostra aleatória dos itens sem alertas. Registrar falso negativo quando um item classificado como simples ainda exigir ajuste. Prioridade não substitui a conferência obrigatória.
4. **Resolução independente.** O [pacote existente](../../scripts/review-packets.mjs#L85-L89) inclui resposta e referência do gabarito. É útil para conferência informada. Para uma primeira tentativa sem essa pista, entregar em ambiente separado apenas as imagens referidas pela lista cega, depois de conferir que não contêm marcas de correção. Não enviar repositório completo, relatório, respostas anteriores ou a seção resolvida. A lista sozinha não impede acesso externo.
5. **Confronto.** O primeiro resolvedor grava escolha, argumento, linha ou imagem decisiva e dúvida. Um conferente independente verifica o item e a chave oficial, aponta falhas de leitura, conteúdo, alternativa e fonte. Concordância de letra com justificativa defeituosa deve reprovar a explicação. Nunca decidir por maioria contra a banca. Divergências vão para uma fila com a evidência disponível.
6. **Exposição.** Exibir rótulos de fonte e responsabilidade separados. Um comentário correto pode continuar indisponível por regra de publicação. Seguir [ADR-010](../../docs/ADR-010-agent-review-and-question-images.md), [ADR-011](../../docs/ADR-011-assisted-publication.md) e D26 da [ADR-020](../../docs/ADR-020-enem-and-pnd-licenciaturas.md). Não transferir comentários deste protótipo para o banco. Preservar fora da publicação material em revisão ou retido.

## Critério editorial para cada comentário

- Apresentar a operação mental que a questão exige. Explicitar premissas e dar o primeiro passo suficiente para o estudante continuar.
- Relacionar a resposta ao texto, tabela, diagrama ou cálculo. Uma explicação que serviria para qualquer questão do tema precisa ser reescrita.
- Para uma alternativa plausível, identificar o que a torna tentadora e qual condição falha. Evitar atribuir ao aluno um pensamento que ele nunca declarou. Se houver ambiguidade, preservar a ressalva.
- Testar o raciocínio com um segundo exemplo. Em código, registrar entrada, estado intermediário e saída. Em Humanas, distinguir citação, paráfrase e interpretação. Em Matemática, conferir unidades e arredondamento.
- Validar no telefone texto pequeno, notação, figuras, última linha, continuidade e zoom. Registrar página, versão do item, versão do gabarito, responsável pela explicação, revisor independente, decisão e data.

## Piloto de eficiência

Separar por tipo de material, com texto corrido, duas colunas, equação, figura, código, OCR e questão interrompida por página. Para cada etapa registrar tempo de máquina, minutos humanos ativos, número de reaberturas, tokens ou custo por chamada quando houver e motivo de rejeição. Comparar lotes semelhantes por custo por item aprovado e mediana e p90 do tempo humano. Não misturar uma prova digital simples com digitalizações ruins.

A hipótese de cache só vence se reduzir tempo no segundo processamento mantendo os mesmos bytes ou uma diferença visual deliberada, documentada e revisada. A triagem só vence se diminuir retrabalho sem elevar falhas encontradas na conferência independente. Se o gargalo for a explicação, otimizar primeiro a informação enviada ao revisor e o retorno de um item rejeitado. Manter versões anteriores e nunca regenerar uma edição inteira para corrigir uma única caixa.
