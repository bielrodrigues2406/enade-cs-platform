> Arquivo histórico anterior ao INT-1. As decisões e solicitações desta rodada não regem a revisão atual.

# Segunda opinião do Gemini e resposta da equipe

Em 16/12/2026, o Gemini recebeu um pedido de crítica em português com [duas pranchas e dois filmes da primeira versão do PR 123](https://github.com/bielrodrigues2406/enade-cs-platform/tree/6fad1e4717db3994f2789e3bf07d564fee9f82ac/docs/reviews/primeiro-acesso), a descrição do percurso e uma síntese do comparativo. Os quatro arquivos retornaram HTTP 200 em nossa verificação. A sessão sem login exigia autenticação para anexos. O Gemini informou que **não conseguiu abrir nenhuma mídia**. Este parecer é textual, anterior a Salvas e aos ajustes de foco e retomada. Não conta como inspeção visual nem como teste com alunos.

## O que a crítica mudou

| Sugestão recebida | Decisão |
| --- | --- |
| Perder os erros ao fechar a aba é o maior problema. Guardar o rascunho no navegador. | Aceitamos o diagnóstico. A pessoa pode salvar em conjunto as questões que errou. Só entram os IDs das versões que faltavam nas salvas daquela identidade. A folha continua temporária. Um aparelho compartilhado ainda expõe os marcadores de visitante a quem usar o mesmo perfil do navegador. |
| Abrir cada erro em uma nova aba divide a atenção. Tentar uma comparação lateral com outra questão. | Preservamos o link para o original em outra aba enquanto a folha está aberta. Agora também dá para voltar pela lista, com o assunto de cada questão. Testar a comparação apenas quando houver ligação editorial entre os conceitos. No celular, preferir a leitura de uma questão por vez. |
| Trocar o título por “Escolha uma prova para começar agora” ou “Retomar de onde parou”. | Mantivemos a pergunta curta no primeiro acesso. Ao voltar, o título mostra o assunto e existe uma ação direta. Durante a regravação vimos que a resposta errada aparecia como pendente. Corrigimos o texto para “Rever resposta” quando já há correção. |
| O leque e Aa talvez empurrem a ação para baixo. | Hipótese sem imagem. Na [captura de 390](https://github.com/bielrodrigues2406/enade-cs-platform/blob/275df248b8e41b6a06a1760db88e8122e707f68b/docs/reviews/primeiro-acesso/telas/entrada-390.webp), as duas famílias e a busca aparecem acima do leque. Medir em aparelho real, com conexão lenta e texto maior. |
| ENEM e OAB podem criar expectativa indevida. A amplitude do OK Passei ainda pesa. | Concordamos quanto ao alcance. A consulta específica informa indisponibilidade quando a família falta. Não há destino vazio, nem prazo fictício. Dar prioridade ao lote ENEM após a validação editorial. |
| Investir na passagem do papel à revisão antes de iniciar redação. | O primeiro incremento está no PR. O segundo depende de observar se alguém volta espontaneamente para estudar um erro. |

## O teste que pode mudar a decisão

O Gemini sugeriu reavaliar se menos de 30% voltarem ao erro ou mais de 40% abandonarem por falta de ENEM/OAB. São limiares propostos sem base empírica. Uma pessoa sem a prova de que precisa e alguém que resolveu uma prova completa pertencem a populações diferentes.

1. Recrutar separadamente pessoas que estudam para uma das provas disponíveis e pessoas que procuram uma ausente. Não revelar o conteúdo da primeira tela. Em três segundos, pedir que digam o que dá para fazer e qual seria o primeiro toque.
2. Na primeira noite, entregar o mesmo caderno e uma folha fictícia com lacunas para metade dos participantes. Para a outra metade, oferecer o PDF e o gabarito. Alternar a ordem dos métodos entre pessoas. Registrar tempo até conferir, erros de transposição e se sabem o que ficou salvo. Não registrar as respostas pessoais.
3. Na segunda noite, pedir apenas “continue o estudo de ontem”. Observar se a pessoa alcança a questão certa sem ajuda, quanto tempo leva, se distingue acerto de memorização e se consegue aplicar o conceito em outra edição. Usar uma dupla editorial confirmada. Ouvir também quem preferiu o gabarito em PDF.
4. Se houver erros de numeração, corrigir a folha antes de expandi-la. Se a principal perda vier da ausência de acervo, concentrar o investimento no primeiro lote validado. Registrar contagens e relatos, sem projetar percentuais de um piloto pequeno.

A [nova instrução de revisão visual independente](PROMPT-GEMINI.md) usa a versão posterior a esses ajustes. Não inclui dados de contas, respostas particulares ou credenciais.
