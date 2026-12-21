# O que falta em cada tela · 21/12/2026

A referência é a [main em 95daa07](https://github.com/bielrodrigues2406/enade-cs-platform/tree/95daa07032ae7a9f6147511c117b48ef83990232). O critério de fechamento é o [plano de design](https://github.com/bielrodrigues2406/enade-cs-platform/blob/95daa07032ae7a9f6147511c117b48ef83990232/docs/DESIGN-CLOSE-PLAN.md#7-congelamento). Branch publicada no GitHub ainda precisa de revisão e integração.

| Tela | Situação e próximo passo |
| --- | --- |
| Edição e mapa, correção, retomada com conta, busca da entrada | Passaram os critérios centrais na main. Manter. A frase falada na correção faz parte do ajuste novo da questão. |
| Entrada do visitante | [#147](https://github.com/bielrodrigues2406/enade-cs-platform/pull/147) evita o salto ao voltar. Falta revisão do Claude. |
| Questão e original | [Gabarito e crédito](README.md) prontos na branch. Próxima revisão assim que houver vaga. |
| Leitura no celular | [Piloto](../leitura-20/README.md) aguarda conferência das 32 questões e decisão D31. Q22 conserva o original. Recortes pequenos ainda exigem ampliação. |
| Menu, seletor, botão da conta, Flashcards e folha compacta | [#146](https://github.com/bielrodrigues2406/enade-cs-platform/pull/146) corrige nomes, foco e atalhos. Falta revisão do Claude. |
| Banco e disciplinas | [Busca entre provas](https://github.com/bielrodrigues2406/enade-cs-platform/tree/codex/banco-por-assunto) pronta na branch. No vazio, a [versão atual](banco-audit.webp) repete a contagem zero e a limpeza. A [nova](banco-mix.webp) oferece ampliar a busca ou limpar. |
| Gabarito ENADE 2026 | [Marcação](https://github.com/bielrodrigues2406/enade-cs-platform/tree/codex/gabarito-selecao) pronta na branch. Separar “Sua resposta” do texto e evitar marcação ao selecionar uma frase. |
| Caderno de erros | [Consulta à correção](https://github.com/bielrodrigues2406/enade-cs-platform/tree/codex/erros-retomar) pronta na branch para o período de espera até refazer. |
| Biblioteca e fichas | [Volta à ficha lida](https://github.com/bielrodrigues2406/enade-cs-platform/tree/codex/biblioteca-voltar) pronta na branch. |
| Salvas e Discursivas | [Saídas quando a lista está vazia](https://github.com/bielrodrigues2406/enade-cs-platform/tree/codex/saidas-do-estudo) prontas na branch. |
| Treino, metas, entrada e cadastro | [Escolhas e formulários](https://github.com/bielrodrigues2406/enade-cs-platform/tree/codex/escolhas-do-estudo) prontos na branch. |
| Curso, Provas completas e Perfil | Sem novo bloqueio visual identificado nas vistas testadas. Perfil depende do ajuste no botão da conta. |
| Resultado da sessão, prova em andamento e lições internas | Cobertos por fluxos anteriores. Não houve nova avaliação de minimalismo dessas telas nesta rodada. |
| Administração e Curadoria | Fora da revisão visual do estudo. Não foram declaradas prontas. |

## Critério para parar de redesenhar

**Passaram** edição e mapa (T2), correção (T4), retomada com conta (T5) e busca da entrada (T6). Preservar o que funciona e corrigir defeitos reproduzidos.

**Faltam** a volta do visitante sem salto (T1, #147) e a leitura móvel (T3). A base da leitura entrou no [#145](https://github.com/bielrodrigues2406/enade-cs-platform/pull/145). A exibição depende da conferência do piloto e da decisão D31. D32 trata apenas do prazo. Gabriel retirou o teste com cinco estudantes em 18/12.

**Verificação pendente** do aviso de carregamento com VoiceOver e NVDA e do fluxo com TalkBack em aparelho. As verificações com Orca e axe não cobrem esses ambientes.

## Como ler os dados

[Verificação por tela](telas.tsv) em Chromium com movimento reduzido e axe. São 26 telas e estados em quatro larguras, com conta sintética onde necessário. O menu lateral permanente de 1440 px foi avaliado dentro do Banco. A varredura das demais páginas usou o código da questão antes do ajuste final no Orca. A composição local acrescentou as [branches de estudo](../estudo-20/README.md) e o piloto. Os alertas que sobraram vieram das capas da estante e das iniciais da conta. No reteste do [#146 em 7137d25](https://github.com/bielrodrigues2406/enade-cs-platform/tree/7137d25c0734ba1ab6a11f588a8b0d326a8c5057), o axe passou nos 28 casos com os controles corrigidos. “—” indica que a verificação não se aplica àquela rodada. Os testes automáticos não medem a facilidade de uso para estudantes.
