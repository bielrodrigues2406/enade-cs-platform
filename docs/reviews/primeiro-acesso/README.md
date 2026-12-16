# O que alguém vê ao abrir o Caderno

[Filme em 390 × 844 · 38 s](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/48dc996ac362f29f65b4d63d97a3cdecbe70531c/docs/reviews/primeiro-acesso/390.mp4) · [Filme em 1440 × 900 · 41 s](https://raw.githubusercontent.com/bielrodrigues2406/enade-cs-platform/48dc996ac362f29f65b4d63d97a3cdecbe70531c/docs/reviews/primeiro-acesso/1440.mp4) · [Antes e depois](comparacao.webp) · [42 estados e pendências](MATRIZ.md)

![Escolha da prova, conferência de seis marcações, quatro questões salvas e retorno à resposta](primeira-visita.webp)

## O primeiro gesto

**“Qual prova você vai fazer?”** Logo abaixo, “Questões oficiais com gabarito. Grátis, sem cadastro.” As duas linhas seguintes levam ao ENADE de Computação e ao POSCOMP. A busca aceita ano, curso, sigla ou assunto. O leque ocupa o espaço restante e as capas pousam nas respectivas edições ao rolar. As ações aparecem antes do desenho no celular. O usuário pode passar direto à prova.

Minha aposta é que a pessoa reconheça o próprio caderno antes de aprender a navegar pelo produto. Por isso a página não seleciona uma família por ela. “ENADE 2021” traz duas capas com a modalidade por escrito. Quem chega por um link da prova ou da questão vai diretamente ao documento. Quem só lembra de Dijkstra pode procurar pelo assunto.

**O que existe na gravação.** O Angular local usa a API e o PostgreSQL com ENADE e POSCOMP habilitados. São 9 cadernos do ENADE de Computação, 246 questões objetivas, e 5 cadernos do POSCOMP, 343 questões. São 589 ocorrências publicadas no ambiente demonstrado. O total não representa todas as questões da história de cada prova. A configuração de produção pode diferir. O gabarito avulso de 2026 não acrescenta uma edição navegável ao ENADE.

## A segunda visita

![Entrada anterior, entrada proposta, conta nova e questão em andamento](comparacao.webp)

Da esquerda para a direita, [base do PR 122](../fechamento/telas/entrada-390.webp), [visitante](telas/entrada-390.webp), [conta nova](telas/inicio-390.webp) e [conta com uma questão aberta](telas/retomar-390.webp). O título da nova conta já é o assunto. A trilha permite escolher outra prova. Na volta, a tarefa ocupa o lugar do leque. Um visitante com a questão aberta pode continuar e, depois de confirmar, rever a resposta independentemente de ter acertado.

Há três memórias diferentes. Os marcadores no navegador ajudam a retomar. As questões salvas registram quais versões a pessoa quer reler. Uma resposta digital confirmada é uma tentativa. Essa separação permite usar a folha impressa sem alterar as estatísticas.

## Da mesa à próxima questão

1. A pessoa abre a edição de 2021, confere a modalidade e toca em **Resolvi no papel**. Não precisa baixar um aplicativo nem enviar uma foto.
2. O teclado aceita as letras na ordem das alternativas. Os blocos mantêm a numeração da prova, inclusive quando uma [posição está indisponível](telas/lacunas-390.webp). Também se pode tocar uma segunda vez para apagar uma marca.
3. No filme, das 33 objetivas disponíveis, a pessoa marcou seis. Duas coincidem com o gabarito. As 27 em branco ficam fora da contagem. Os quatro erros aparecem uma vez, lado a lado com a letra oficial.
4. É possível abrir um erro em outra aba sem perder a folha. Na versão final, a pessoa escolhe **Salvar 4 questões**, volta ao início, abre **Questões salvas** e entra na questão 1 pelo assunto. A lista é local. Uma falha de armazenamento mantém a conferência em tela.
5. Só então ela responde à questão digital, vê a comparação C e E e volta à entrada com **Rever resposta**. A busca final por ENADE 2021 mostra Bacharelado e Licenciatura.

O próximo passo editorial é oferecer uma questão diferente que exige o mesmo fundamento. [O percurso Q34 de 2021 → lição → Q24 de 2017](../fechamento/ponte.mp4) demonstra um vínculo já disponível. Essa ligação não existe para cada item e a folha ainda não escolhe automaticamente outra prova. Uma ocorrência em uma busca é evidência insuficiente para criar essa sugestão.

## Quando a estante crescer

| Prova procurada | Primeiro destino útil | Condição para aparecer |
| --- | --- | --- |
| ENADE | Curso e, quando necessário, modalidade e edição. Com uma única opção, ir aos anos. | Curso com conteúdo efetivamente disponível. Não sugerir que todos os cursos estão cobertos. |
| POSCOMP | Ano da edição | Preservar o nome do exame e eliminar escolha de curso artificial. |
| ENEM | Depois de validar o primeiro lote, escolher edição e aplicação. Identificar dia, cor e língua quando necessário para a folha. | [ADR-020](../../ADR-020-enem-and-pnd-licenciaturas.md), fonte oficial, identidade de item e ocorrência por caderno. Evitar contar cores como questões inéditas. |
| OAB | Edição e caderno da primeira fase, com disciplina como outra entrada. | Direitos de uso, anulações, gabarito definitivo e vigência das referências. Segunda fase exige projeto de peça e espelho. |
| Concursos e vestibulares | Buscar a instituição, a banca, o cargo ou o ano. | Índice com metadados reais e permissões por fonte. Essa busca ampliada ainda não está implementada. |

A entrada usa no máximo quatro famílias publicadas, seguidas de “Todas as provas” se houver mais. Na ausência de ENEM ou OAB, uma consulta direta pela sigla com ou sem ano informa que a prova ainda não está no acervo. Não há cartão bloqueado. A [análise de escala](../essencial/ESCALA.md) explica por que a separação entre índice de descoberta e detalhe paginado deve vir antes de um acervo nacional. Esta entrega ainda usa a coleção atual.

**Redação.** Após o primeiro lote objetivo do ENEM, testar uma tarefa curta. A pessoa sublinha a própria tese, escolhe um critério, reescreve o parágrafo e compara as duas versões. Avaliar se ela explica o que mudou. Só considerar uma devolutiva de IA com consentimento, política de retenção, corpus autorizado e validação cega por competência. Nenhum corretor, nota automática ou envio de textos foi ativado.

## Evidência por largura

| Estado | 320 × 568 | 390 × 844 | 768 × 1024 | 844 × 390 | 1440 × 900 |
| --- | --- | --- | --- | --- | --- |
| Primeiro acesso | [320](telas/entrada-320.webp) | [390](telas/entrada-390.webp) | [768](telas/entrada-768.webp) | [844](telas/entrada-844.webp) | [1440](telas/entrada-1440.webp) |
| Estante | [320](telas/anos-320.webp) | [390](telas/anos-390.webp) | [768](telas/anos-768.webp) | [844](telas/anos-844.webp) | [1440](telas/anos-1440.webp) |
| Mapa da edição | [320](telas/edicao-320.webp) | [390](telas/edicao-390.webp) | [768](telas/edicao-768.webp) | [844](telas/edicao-844.webp) | [1440](telas/edicao-1440.webp) |
| Folha vazia | [320](telas/papel-320.webp) | [390](telas/papel-390.webp) | [768](telas/papel-768.webp) | [844](telas/papel-844.webp) | [1440](telas/papel-1440.webp) |
| Seis marcas | [320](telas/marcas-320.webp) | [390](telas/marcas-390.webp) | [768](telas/marcas-768.webp) | [844](telas/marcas-844.webp) | [1440](telas/marcas-1440.webp) |
| Resultado parcial | [320](telas/conferencia-320.webp) | [390](telas/conferencia-390.webp) | [768](telas/conferencia-768.webp) | [844](telas/conferencia-844.webp) | [1440](telas/conferencia-1440.webp) |
| Após salvar | [320](telas/salvar-320.webp) | [390](telas/salvar-390.webp) | [768](telas/salvar-768.webp) | [844](telas/salvar-844.webp) | [1440](telas/salvar-1440.webp) |
| Salvas no início | [320](telas/salvas-320.webp) | [390](telas/salvas-390.webp) | [768](telas/salvas-768.webp) | [844](telas/salvas-844.webp) | [1440](telas/salvas-1440.webp) |
| Original | [320](telas/original-320.webp) | [390](telas/original-390.webp) | [768](telas/original-768.webp) | [844](telas/original-844.webp) | [1440](telas/original-1440.webp) |
| Correção | [320](telas/correcao-320.webp) | [390](telas/correcao-390.webp) | [768](telas/correcao-768.webp) | [844](telas/correcao-844.webp) | [1440](telas/correcao-1440.webp) |
| Retorno do visitante | [320](telas/volta-320.webp) | [390](telas/volta-390.webp) | [768](telas/volta-768.webp) | [844](telas/volta-844.webp) | [1440](telas/volta-1440.webp) |
| Busca por ano | [320](telas/busca-320.webp) | [390](telas/busca-390.webp) | [768](telas/busca-768.webp) | [844](telas/busca-844.webp) | [1440](telas/busca-1440.webp) |
| Conta nova | [320](telas/inicio-320.webp) | [390](telas/inicio-390.webp) | [768](telas/inicio-768.webp) | [844](telas/inicio-844.webp) | [1440](telas/inicio-1440.webp) |
| Retomada da conta | [320](telas/retomar-320.webp) | [390](telas/retomar-390.webp) | [768](telas/retomar-768.webp) | [844](telas/retomar-844.webp) | [1440](telas/retomar-1440.webp) |

Outros estados em 390 px incluem [leitura e acessibilidade](telas/leitura-390.webp), [Fichário](telas/menu-390.webp), [POSCOMP](telas/poscomp-390.webp) e [numeração descontínua](telas/lacunas-390.webp).

As gravações mostram o aplicativo local e dados de demonstração. O vídeo começa com a entrada carregada. Foram cortados 2,08 s no celular e 2,34 s no computador. O restante corre em tempo real, inclusive as mudanças de página. Não é uma medição de carregamento ou de desempenho humano. As imagens da conta e as quatro complementares antecedem a integração da folha com Salvas. Os vídeos e as demais imagens refletem o código em `25d4278`. Depois deles houve só uma alteração de texto no editor de importação, em `d65d434`.

## O que mudou com o teste

- A barra de conferência fixa cobria botões no fim da folha. Hoje os controles ficam depois do bloco e as letras digitadas avançam entre blocos. A numeração preserva os saltos do original.
- Ao voltar pelo teclado, o primeiro PDF chegou a receber foco a 0 px do topo, atrás de um cabeçalho de 64 px. Com margem de rolagem, o foco ficou a 72 px. O teste de produção volta com Shift+Tab a 390 px, 320 px com texto a 200% e 390 px novamente. Em redimensionamento no meio da rolagem, o link ainda pode ficar parcialmente acima da área visível antes de receber foco.
- O retorno após responder incorretamente dizia “Continuar”. A ação agora descreve o destino visível. Para marcadores antigos, o rótulo se atualiza ao abrir a questão outra vez.
- A [segunda opinião textual do Gemini](REVISAO-GEMINI.md) levou à inclusão de Salvas. O [roteiro visual da nova rodada](PROMPT-GEMINI.md) está pronto para uso com os anexos. A revisão dos pixels pelo Gemini permanece pendente.

## Reprodução e limites

A partir do [PR 123](https://github.com/bielrodrigues2406/enade-cs-platform/pull/123), seguir o [HANDOFF](../../HANDOFF.md) para preparar PostgreSQL, as fontes autorizadas e os ambientes de teste. A base é o PR 122, que inclui a migration 039 e as mudanças de correção do PR 118. Este PR não cria tabelas, não altera conteúdo e não faz deploy.

- `npm run build` resultou em 454,43 kB iniciais, com estimativa de transferência de 107,60 kB. O carregamento do acervo e das imagens ocorre à parte. O orçamento para JavaScript e estilos não limita por si só o custo da descoberta.
- `npm test` passou em 412 de 412. `npm run test:e2e:production` passou em 43 de 43 tanto na versão gravada como no build com o ajuste de importação.
- `npm run test:e2e` teve 143 aprovações em 144 na repetição completa. O cenário de discursivas encontrou a tela de carregamento durante a edição local. Com o código estável, os dez testes de discursivas, importação, retomada e início passaram juntos. A primeira execução anterior havia passado em 141 de 144. Os três casos que falharam naquela execução passaram na repetição de 40 testes e na segunda suíte completa. Conferir a CI do último SHA antes de integrar.
- Chromium com axe-core 4.10.3 e regras disponíveis até WCAG 2.2 AA não encontrou violações nos 19 estados examinados a 390 px, incluindo a folha salva e o foco no PDF. A medição de largura do documento a 320 px com fonte raiz a 200% ficou dentro da janela para os mesmos estados. Há áreas internas com rolagem ou margem negativa. Isso não certifica acessibilidade.
- WebKit 27.2 em Linux, com toque em 390 × 844. A sequência de rolagem 240 → 320 → 240 → 0 px se repetiu 25 vezes por configuração, com movimento normal e reduzido. Em ambas, 100 posições sem excesso de largura, abertura da discursiva, Esc e foco de volta. Leitor de tela, pinça e desempenho em aparelhos físicos continuam em aberto.
- A versão de desenvolvimento ainda emite avisos de carregamento tardio de imagens do Dudu e de recriação de listas. Verificar o custo em rede lenta. A [matriz](MATRIZ.md) separa intervenções recentes, evidência anterior e trabalho pendente por tela.
