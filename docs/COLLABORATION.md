# Colaboração entre Claude Code e Codex

Status: protocolo operacional. Referência: 26/10/2026. Complementa AGENTS.md e a seção 6 de ENGINEERING-AND-DELIVERY.md; não substitui suas regras.

Dois agentes trabalham em paralelo no mesmo repositório. Este documento define quem faz o quê, como evitar conflitos e como uma entrega passa de um agente para outro. O quadro vivo de tarefas está em [WORKBOARD.md](WORKBOARD.md).

**Instrução direta de Gabriel em 30/10/2026 para Claude Code e Codex:** escrevam código para manutenção por pessoas da fábrica de software. Claude deve aplicar isso também nas funcionalidades e branches que já está desenvolvendo: responsabilidades separadas, nomes claros, funções pequenas, retornos previsíveis e ausência de redundância acidental. Não basta adotar a separação de HTML/CSS; legibilidade e arquitetura são critérios de cada revisão. Após estabilizar os fluxos prioritários, ambos devem executar CQ-2, a revisão de toda a base com simplificação e reescrita quando necessárias, antes da passagem institucional. Seguir [ENGINEERING-AND-DELIVERY §1.3](ENGINEERING-AND-DELIVERY.md#13-manutenção-humana-e-passagem-à-fábrica-de-software); a etapa final não permite adiar problemas introduzidos agora.

Pedido de Gabriel em 28/10/2026: estudar questões como imagens e importação de prova + gabarito. A [proposta compartilhada](QUESTION-IMAGES-AND-IMPORT.md) reúne medição de peso, apresentação ao aluno, fluxo de revisão e divisão proposta CT-1/IMG-I1/IMG-U1/CAT-1. A [análise de produto](reviews/2026-10-28-product-perspectives.md) distingue perspectivas simuladas de agentes e validação humana. O handoff do PR #16 da trilha Claude (ADR-010, CNT-C1/CT-1b e CNT-T1/CNT-V1/PUB-A1) foi considerado, incluindo suas reservas 010/011; a entrega final foi integrada na main `42a45d6`. D8 transferiu imagens/publicação/catálogo ao Claude; Codex continua na conferência e corrige os achados de integridade no PR #18. Consulte o quadro antes de iniciar trabalho; upload/editor em lote continuam pendentes. Em 29/10, o pedido direto de Gabriel transferiu somente CAT-1 ao Codex (D12/WORKBOARD); publicação e imagens continuam com Claude.

## Autoria dos commits

Desde 13/12/2026, os agentes que trabalham para Gabriel usam a identidade Git de **Gabriel Rodrigues** nos novos commits do Caderno. A configuração é local a cada clone e usa o endereço privado vinculado à conta `bielrodrigues2406`.

```sh
git config --local user.name "Gabriel Rodrigues"
git config --local user.email "102307122+bielrodrigues2406@users.noreply.github.com"
git var GIT_AUTHOR_IDENT
git var GIT_COMMITTER_IDENT
```

Confirme que os dois comandos finais mostram o nome e o endereço acima. Se o ambiente do agente sobrescrever algum campo, corrija a identidade efetiva antes de criar o commit. Desative créditos automáticos de IA na mensagem. Antes do push, confira autor, committer e mensagem de cada commit novo com `git log -1 --format=full`.

A regra inclui commits de integração criados localmente por agentes. O GitHub pode identificar o próprio serviço como committer de uma integração feita pela plataforma. Preserve os commits anteriores e os créditos de colaboradores humanos. Registre a atuação de cada agente no WORKBOARD e mantenha a procedência editorial.

## 1. Papéis

| Papel | Responsável | Decide |
| --- | --- | --- |
| Produto e conteúdo | Gabriel (humano) | Escopo, prioridades, regras de produto, revisão editorial, concessão de curadoria, merge em main e deploy |
| Trilha Claude | Claude Code | Tarefas marcadas `Claude` no quadro |
| Trilha Codex | Codex | Tarefas marcadas `Codex` no quadro |
| Revisor cruzado | O outro agente | Revisa o PR antes do merge (seção 6) |

Nenhum agente transcreve questões oficiais, gabaritos ou comentários editoriais por conta própria. Conteúdo oficial exige fonte conferida e revisão independente; o caminho humano permanece e as ADR-010/011 acrescentam conferência ASSISTED por agentes distintos, sem simular contas humanas.

## 2. Uma tarefa, uma branch, um dono

1. Pegue a próxima tarefa `pronta` da sua trilha no quadro. Não pegue tarefa da outra trilha sem registrar a transferência no quadro.
2. Antes de começar, atualize o quadro na main ou na sua branch: status `em andamento`, branch e data. Se o outro agente já marcou a tarefa, não a inicie.
3. Branch a partir de `origin/main` atualizada, com o prefixo da trilha:
   - Claude: `claude/<tipo>-<assunto>` (ou a branch designada pela sessão)
   - Codex: `codex/<tipo>-<assunto>`
4. Um PR por tarefa. Se a tarefa crescer, divida no quadro antes de dividir no código.
5. Não faça commit na branch do outro agente. Para sugerir mudança, comente no PR dele ou registre no quadro.

## 3. Ownership de arquivos e pontos de conflito

A organização de código em ENGINEERING-AND-DELIVERY §1.1 vale para as duas trilhas: HTML em `.html`, CSS em `.css`, lógica em `.ts`. Ao atualizar uma branch anterior à extração de templates, aplicar mudanças de apresentação no novo HTML e preservar `templateUrl`, sem restaurar o template inline. Conferências de conteúdo já registradas seguem a revisão proporcional de §1.2; não repetir lotes inteiros sem um achado que justifique.

A divisão por domínio evita a maior parte dos conflitos. Cada tarefa do quadro lista os arquivos que pretende criar ou alterar. Os arquivos abaixo são compartilhados e seguem regras próprias:

| Arquivo / área | Regra |
| --- | --- |
| `migrations/NNN_*.sql` | O número é **reservado no quadro** (seção "Reservas de migration") antes do primeiro commit. Nunca editar migration já aplicada em main. Se a main ganhar uma migration com número maior que a sua antes do merge, renumere a sua antes de integrar (o runner aplica por ordem alfabética). |
| `apps/api/src/main.ts` | Só acrescentar o controller na lista do `@Module` e imports. Novas rotas ficam em arquivo próprio do domínio (`<dominio>.ts`), como `review.ts` e `sources.ts`. |
| `apps/web/src/main.ts` (shell, navegação, catálogo, resolução) | Alterações mínimas para registrar a nova tela/navegação. Nova tela = novo `<dominio>.component.ts`. Refatoração do shell só pela tarefa de design que o declara no quadro. |
| `apps/web/src/styles.css` | Durante a tarefa DS-1 (tokens), o dono é a trilha de design. Outras tarefas acrescentam blocos ao final do arquivo com comentário `/* <dominio> */` e usam apenas tokens existentes. |
| `README.md`, `docs/API.md`, `docs/ARCHITECTURE.md` | Cada PR atualiza apenas a seção do seu domínio. Contagens de testes do README são atualizadas por quem integra por último, depois de rodar as suítes. |
| `package.json`, `package-lock.json` | Nova dependência exige justificativa no PR (AGENTS.md). Em conflito no lockfile, regenerar com `npm install` sobre a main atualizada; nunca editar à mão. |
| `docs/WORKBOARD.md` | Ambos editam. Mudanças pequenas, linha a linha, sem reordenar a tabela inteira. |

## 4. Contratos antes de código paralelo

Quando uma tarefa de uma trilha depende de dados ou rotas da outra (por exemplo, desempenho por assunto consumindo resultados de simulado), o dono da dependência publica primeiro o contrato em `docs/API.md` (rota, payload, erros) em um PR pequeno, ou registra no quadro. O consumidor trabalha contra esse contrato. Não invente forma de dados do outro domínio.

## 5. Definição de pronto (por PR)

- Fluxo completo: banco, API e interface coerentes, com estados de carregamento, vazio, erro e sucesso.
- Validação executada e informada no PR com os comandos reais do README: `npm run build`, `npm test`, `npm run test:e2e` (em sequência, não simultâneos). Se o ambiente impediu algum, escrever qual e por quê; não declarar que passou.
- Mudança de UI verificada no navegador em 320/390/768/1440 px e por teclado.
- Documentação do domínio atualizada; mudança arquitetural registrada em ADR.
- Código compreensível para manutenção humana conforme ENGINEERING-AND-DELIVERY §1.3; funções, responsabilidades e retornos revisados. Corrigir problemas de legibilidade da entrega antes de integrá-la, sem acumulá-los para CQ-2.
- Conventional Commits, commits coesos, template de PR preenchido.
- Quadro atualizado: status `em revisão`, link do PR.

## 6. Revisão cruzada e integração

1. O autor abre o PR e marca a tarefa como `em revisão` no quadro.
2. O outro agente revisa: correção, propriedades P01–P16 afetadas, segurança e escopo. Achados com arquivo/linha e evidência (ENGINEERING §7).
3. Gabriel decide o merge, ou autoriza explicitamente um agente a fazê-lo. Merge preserva os commits (sem squash, salvo pedido).
4. Depois do merge, quem integrou marca `entregue` com o hash e avisa no quadro se a outra trilha precisa atualizar a base.

Ordem de merge quando dois PRs estão prontos: primeiro o que tem migration de número menor; o segundo atualiza a base e roda as suítes de novo.

## 7. Passagem de bastão (handoff)

Quando um agente para no meio de uma tarefa (fim de sessão, bloqueio), registra no **Diário** do quadro:

- tarefa e branch;
- último commit enviado (`git push` feito);
- o que falta, em itens verificáveis;
- bloqueios e decisões pendentes para Gabriel.

Trabalho não enviado ao remoto não existe para o outro agente. Os ambientes são efêmeros: faça push antes de encerrar.

**Pedido de Gabriel em 03/12/2026:** toda passagem de bastão traz também uma análise do trabalho recente do outro agente (Antigravity, Codex ou Claude). A análise aponta o que melhorar, com evidência: arquivo e linha, edição e página, captura ou número. Também define os próximos passos ambiciosos para ele. Antes de o limite de uso acabar, o agente faz commit e push do que estiver estável e registra no Diário onde o outro deve seguir. Exemplo: [revisão de 03/12](reviews/2026-12-03-antigravity-review.md).

Depois de entregar o prompt para o outro agente, cada agente diz a Gabriel o que pode fazer em paralelo enquanto espera. É uma frente própria, que não disputa arquivos com a do outro, e vem com uma recomendação.

## 8. Ambiente

- Node 24.19.0 (`.node-version`), Docker Compose para PostgreSQL 17.6. Se o ambiente tiver outra versão de Node, registre a limitação no PR.
- Suítes API e E2E em sequência; dois agentes não devem compartilhar o mesmo banco local ao mesmo tempo.
- Cada agente usa seu próprio `.env`/volume; nunca commitar `.env`, `.local/` ou PDFs arquivados.

## 9. Pesquisa externa com o Gemini

Pedido de Gabriel em 03/12/2026. Às vezes um agente precisa de pesquisa de mercado, de regras de terceiros (Google, editais) ou de dados em sites que seu ambiente não alcança. Nesses casos, ele escreve um prompt para Gabriel enviar ao Gemini.

O prompt deve:
- dar o contexto do projeto;
- fazer perguntas fechadas;
- pedir fonte com link e data para cada afirmação;
- pedir que a resposta separe regra oficial, prática observada e opinião;
- pedir "não encontrado" quando não houver fonte.

A resposta entra em `docs/reviews/` com leitura crítica antes de orientar qualquer decisão, como na [análise de 03/12](reviews/2026-12-03-gemini-market-analysis.md).
