# O percurso que vale testar

Proposta de 11/12/2026. Complementa [DESIGN-CADERNO](../../docs/DESIGN-CADERNO.md), [ADR-019](../../docs/ADR-019-public-question-pages.md) e [ADR-020](../../docs/ADR-020-enem-and-pnd-licenciaturas.md). Não substitui decisões da equipe.

## Uma jornada concreta

Larissa procura “lugar e território”. É uma situação de teste, com persona fictícia. A leitura **Quando um espaço vira lugar?** explica uma praça pela memória de uma família e, depois, por quem controla seu uso. No fim há duas portas para o ENEM 2023. A primeira envolve uma fotografia bordada. A segunda, a mudança de acesso a recursos no Cerrado. Na questão 46, Larissa escolhe turismo por ter lido “caminhos”. O comentário identifica a pista que tornou a opção plausível e o que faltaria para sustentá-la. Ao tentar a 48, ela precisa decidir se o novo documento fala de lembrança ou de controle.

O protótipo conecta essas etapas por texto, busca e links fixos. A experiência seguinte precisa demonstrar se Larissa transfere a ideia para outra prova dias depois. Um acerto imediatamente após ler a solução tem outra interpretação. Manter primeira resposta, última tentativa e nova questão separadas.

## O que mudar em cada tela

| Tela | Preservar | Mudança proposta para a aplicação | Erro que impede aprovação |
|---|---|---|---|
| Início sem sessão | Leque real, marca, campo de busca | Exemplos pesquisáveis por intenção. Provas antes da taxonomia. Só destacar material acessível. Entrada “Como cai” junto ao acervo. | Computação presumida, contador inventado ou uma capa que abre edição diferente. |
| Retorno | Última prova e marcações | Se há rascunho, uma linha com capa, questão e ação “Continuar”. Caso contrário, revisão vencida com motivo, depois prova nova. Permitir trocar de prova. | Apagar progresso ao mudar de área ou ocultar o acervo atrás de tarefas. |
| Busca | Termo, ano e assunto | Priorizar coincidência de código e edição. Separar leitura, questão e prova. Aceitar acentos ausentes. Oferecer remoção de um filtro no estado vazio. | “Zero nesta seleção” interpretado como “nunca caiu”. |
| Família e edição | Capas, fonte e numeração | No ENADE, escolher curso e modalidade antes do ano quando houver ambiguidade. No ENEM, distinguir aplicação, língua, dia e cor. Em concurso, banca, órgão e cargo. Em POSCOMP, tipo quando houver. | Misturar prova regular com reaplicação ou atribuir toda prova ao Inep. |
| Questão | Original acessível e cartão-resposta | Texto legível, uma coluna para pensar, folha lateral para pular. No telefone o contador abre a folha. Rascunho precede confirmação. Respeitar modo prova sem revelar respostas. | Pauta decorativa, imagem encolhida, barra cobrindo alternativa, fonte repetida em quatro lugares. |
| Correção | Vínculo com a fonte | A letra, o trecho decisivo e a escolha da pessoa aparecem juntos. Outras justificativas abrem individualmente. Uma recomendação, quando revisada. | Distinguir estados só por cor, publicar explicação automática sem revisão ou trocar de questão antes da leitura. |
| Gabarito | Mapa e navegação | Resposta dada e oficial em colunas alinhadas, com anulada e pendente fora do denominador. Voltar ao item e à posição. Em treino, não revelar respostas de pendentes sem intenção explícita. | Contabilizar rascunho ou substituir o primeiro desempenho pela repetição. |
| Meu caderno | Erros, notas e marcações | Distinguir “acertei com dúvida”, “preciso refazer” e “deixei em branco”. Ligar a uma referência ou cartão existente. | Obrigar a classificar toda tentativa ou tratar ausência como incapacidade. |
| Apostila e ficha | Leitura longa, impressão e cartões | Um sumário por conceito com ligação para treinos, ocorrências reais e texto de referência. Edições futuras herdam os vínculos conferidos por versão. | Apostilas restritas ao menu de Computação ou links para áreas ainda desativadas. |

## Publicação de conteúdo que ajuda a encontrar o acervo

Três formatos cobrem intenções diferentes. Cada URL responde a uma pergunta principal. A demonstração usa fragmentos de URL. Em produção, as páginas públicas devem seguir o mecanismo de servidor da ADR-019. O laboratório está fora da indexação.

1. **Artigo de conceito.** Resolver uma dúvida frequente em linguagem direta, um exemplo verificável, um erro comum e um teste. Um título como “Subiu 10% e caiu 10%. Voltou ao preço?” informa mais que “Guia completo de matemática”. Se não houver item oficial, declarar o treino autoral.
2. **Guia de prova.** Organizar curso, edital, edição, blocos, dia e cadernos, com link da fonte e data da última conferência. Evitar repetir o enunciado inteiro em várias páginas. Informação sujeita a mudança exige responsável e prazo de revisão.
3. **Página de questão.** Manter endereço por edição e posição, versão, origem, gabarito e recursos disponíveis. Dar acesso a quem veio conferir a letra e proteger de spoiler quem pretende resolver. Só propor leitura relacionada quando o vínculo for específico.

### Primeira pauta e critérios

| Pergunta | Destino prático | Condição para sair do laboratório |
|---|---|---|
| Quando um espaço vira lugar? | ENEM 2023 azul Q46 e Q48 | Revisar conceito, texto e imagem com Humanas. Separar lançamento sem explicação da eventual liberação de comentários. |
| Subiu 10% e caiu 10%. Voltou ao preço? | Treino autoral, desconto à vista | Verificar bases e contas. Procurar uma questão oficial de variações sucessivas antes de dizer que o exemplo caiu. |
| Quantas posições você precisa olhar? | Busca binária autoral e ENADE 2021 BCC Q20 | Conferir código C, índices, pior caso e saída. Identificar o que mudou no experimento quando o alvo deixa de ser 15. |
| Como identificar meu caderno pela capa? | Índice de edição | Conferir PDF, código, modalidade e situação de cada combinação oferecida. Excluir do índice páginas sem dados úteis. |
| Uma questão anulada conta no treino? | Exemplo documentado de anulação | Referenciar a regra da edição e explicar também o cálculo da plataforma. Não universalizar regras de bancas diferentes. |
| O que muda entre uma fila e um deque? | ENADE 2021 BCC Q10 e ficha | Verificar se a próxima questão exige reconhecer a operação em vez de decorar o nome. |

Publicar inicialmente poucas leituras com autor, revisor, fontes e histórico de atualização. Reaproveitar a ficha como versão para impressão quando o conteúdo for o mesmo. Evitar gerar páginas por combinação de palavra-chave, curso e ano. Depois de publicada, cada matéria precisa de dono, revisão de links e uma política de correção. Um blog vazio com botão na navegação custa mais atenção do que entrega.

## Uma identidade sem pautas

As capas são documentos reconhecíveis. O leque é o momento de movimento mais evidente. Ao abrir a prova, reduzir a densidade visual. Na leitura, a hierarquia vem da largura da coluna, da distância entre parágrafos e do contraste de peso. Usar a cor de ação para o que muda a tarefa. Separadores só quando ajudam a comparar linhas, como na folha de respostas. Sem textura de papel, listras repetidas, coleções de pílulas ou fundo de caderno escolar.

No laboratório, Manrope organiza a interface, Source Serif dá ritmo ao texto e ao destaque de abertura. O fundo é frio, a tinta escura e o azul marca a ação. O verde e o vermelho acompanham texto e símbolos na correção. Em PORT-3, mapear essas funções nos tokens já existentes antes de decidir tipografia definitiva. Revisar com zoom, números longos, enunciado de duas páginas e diagramas. Preservar uma alternativa estática para sequências e a imagem integral sem qualquer intervenção.

| Movimento | Para que serve | Condição de qualidade |
|---|---|---|
| Troca manual de capa | Mostra qual documento veio à frente. | A legenda e o destino mudam juntos. Não girar sozinho. |
| Desenho de percurso em “Como cai” | Relaciona um conceito à mesma praça ou à mudança de preço. | Só na abertura. O exemplo textual tem todo o sentido sem o traço. |
| Confirmação | Levar o foco ao resultado. | Exibir a resposta de imediato. Não bloquear o próximo toque. |
| Destaque no recorte ou no vetor | Mostrar a posição ou operação relevante. | Passos manuais na leitura. Na busca, visitas escalonadas em 85 ms e índices descritos para leitor de tela. É uma ordem de visita, não uma medição de tempo da CPU. |
| Volta da leitura para a prova | Preservar contexto. | URL e tentativa se mantêm. Medir também recuperação da posição e do foco na aplicação real. |

Alternativa com movimento reduzido obrigatória no laboratório e no porte. Animações novas ficam dentro de `prefers-reduced-motion: no-preference`. Sem confete, reprodução interminável, contagem regressiva para manter sequência ou perda punitiva de progresso. A razão para voltar é encontrar algo que vale a pena resolver.

## Como decidir onde investir

**Primeiro, testar a experiência em condições comparáveis.** Recrutar duas pessoas iniciantes no ENEM, duas de cursos diferentes no ENADE e duas que já usam bancos de concursos ou POSCOMP. É uma rodada qualitativa para encontrar obstáculos, sem pretensão de estimar o comportamento brasileiro. Alternar a ordem dos produtos e usar questões equivalentes inéditas. Não pedir à mesma pessoa que resolva a mesma questão duas vezes para escolher a interface vencedora.

| Tarefa observada | Comparação | Evidência a registrar | Decisão |
|---|---|---|---|
| Localizar uma questão por frase sem ver a resposta | Busca do Caderno, Descomplica e página de prova | Tempo, reformulações, acerto de edição e exposição involuntária | Se mostrar a resposta antes do pedido, corrigir antes de ampliar a aquisição. |
| Aprender um conceito e resolver outra questão | Leitura com prática versus ficha atual | Primeira tentativa em item distinto e justificativa verbal. Repetir com novo item após sete dias, se houver consentimento. | Se só aumentar cliques, manter a ficha simples e revisar o vínculo editorial. |
| Explicar por que uma alternativa está errada | Comentário atual, comparação do distrator e, havendo acesso autorizado, resolução docente | Correção da justificativa, tempo e dúvidas que persistem | Se a pessoa apenas repete a letra, melhorar o comentário ou solicitar revisão docente antes de investir em motion. |
| Voltar depois de interromper uma prova | Fluxo atual e teste com retomada direta | Recuperou questão e rascunho sem ajuda? Confundiu rascunho com resposta? | Qualquer perda de tentativa ou troca de edição bloqueia o porte. |
| Montar treino por assunto | Filtros atuais e referência TEC | Ações até a primeira questão elegível, confiança no total e recuperação de busca vazia | Só expor filtros que distinguem material real. |

Medir separadamente quem consulta gabarito e quem treina. Para aquisição, usar leitores únicos elegíveis que iniciam a prática vinculada sobre leitores únicos que viram o convite. Para aprendizado, contar a primeira resposta correta em outro item sobre as primeiras tentativas nesse item e informar também quantos não o iniciaram. Para retorno, separar quem voltou e conseguiu continuar de quem apenas abriu a página. Não coletar texto de anotações, buscas privadas ou respostas discursivas em telemetria. Nenhuma métrica foi instrumentada neste PR.

**Sequência recomendada.** Primeiro consolidar a prova e o gabarito em PORT-3. Em paralelo, revisar as três leituras, validar os vínculos e testar a fila de recortes. Depois experimentar a retomada em PORT-4. Só então considerar mais matérias, produção audiovisual ou recomendação sofisticada. Um piloto de vídeo precisa de professor, roteiro, direitos de uso, legendas, transcrição, revisão e manutenção por versão. Escolher o primeiro assunto pelos erros persistentes documentados.
