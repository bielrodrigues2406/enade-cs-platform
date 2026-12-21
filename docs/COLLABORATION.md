# Colaboração entre Claude Code e Codex

Status: protocolo operacional. Referência: 26/10/2026; fluxo de revisão e integração revisto em 19/12/2026 (D34). Complementa AGENTS.md e a seção 6 de ENGINEERING-AND-DELIVERY.md; não substitui suas regras.

Agentes trabalham em paralelo no mesmo repositório. Este documento define quem faz o quê, como evitar conflitos e como uma entrega passa de um agente para outro. O quadro vivo de tarefas está em [WORKBOARD.md](WORKBOARD.md).

**Instrução direta de Gabriel em 30/10/2026 para Claude Code e Codex:** escrevam código para manutenção por pessoas da fábrica de software. Claude deve aplicar isso também nas funcionalidades e branches que já está desenvolvendo: responsabilidades separadas, nomes claros, funções pequenas, retornos previsíveis e ausência de redundância acidental. Não basta adotar a separação de HTML/CSS; legibilidade e arquitetura são critérios de cada revisão. Após estabilizar os fluxos prioritários, ambos devem executar CQ-2, a revisão de toda a base com simplificação e reescrita quando necessárias, antes da passagem institucional. Seguir [ENGINEERING-AND-DELIVERY §1.3](ENGINEERING-AND-DELIVERY.md#13-manutenção-humana-e-passagem-à-fábrica-de-software); a etapa final não permite adiar problemas introduzidos agora.

## 1. Papéis

Divisão de Gabriel desde 12/12/2026: o Codex é responsável pelo design, pela experiência e pela implementação visual; o Claude, pela revisão, pela qualidade técnica, pelas questões e pelo conteúdo; Gabriel decide a direção do produto.

| Papel | Responsável | Decide |
| --- | --- | --- |
| Produto e conteúdo | Gabriel (humano) | Direção, escopo, prioridades, regras de produto, revisão editorial, concessão de curadoria, publicação de conteúdo oficial e deploy |
| Trilha Codex | Codex | Design, experiência e implementação visual; tarefas `Codex` no quadro |
| Trilha Claude | Claude Code | Revisão, qualidade técnica, questões e conteúdo; tarefas `Claude` no quadro |
| Conferência independente | Antigravity | Conferência às cegas do que outro agente extraiu ou explicou (ADR-010); tarefas `Antigravity` no quadro |
| Revisor | O outro agente | Revisa o PR conforme o risco (seção 6). O Claude revisa os PRs do Codex, e o Codex, os do Claude |

Nenhum agente transcreve questões oficiais, gabaritos ou comentários editoriais por conta própria. Conteúdo oficial exige fonte conferida e revisão independente; o caminho humano permanece e as ADR-010/011 acrescentam conferência ASSISTED por agentes distintos, sem simular contas humanas.

## 2. Uma tarefa, uma branch, um dono

1. Pegue a próxima tarefa `pronta` da sua trilha no quadro. Não pegue tarefa da outra trilha sem registrar a transferência no quadro.
2. Antes de começar, confira os PRs abertos. Se outro agente já tem PR ou linha `em andamento` para a tarefa, não a inicie. Abra cedo um PR em rascunho: ele reserva a tarefa, e a linha do quadro muda no próprio PR.
3. Branch a partir de `origin/main` atualizada, com o prefixo da trilha:
   - Claude: `claude/<tipo>-<assunto>` (ou a branch designada pela sessão)
   - Codex: `codex/<tipo>-<assunto>`
4. Um PR por tarefa. Se a tarefa crescer, divida no quadro antes de dividir no código.
5. Não faça commit na branch do outro agente. A exceção é do revisor, num PR de risco médio: ajuste técnico pequeno (nome, tipo, teste, lint) vai direto na branch, em commit próprio e com aviso no PR (seção 6). Mudança de comportamento ou de visual se pede por comentário.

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
| `docs/WORKBOARD.md` | Só tarefas ativas, reservas de migration e decisões de Gabriel. Cada PR muda apenas a linha da sua tarefa ou a sua reserva; não há diário. O histórico até 19/12/2026 está em `docs/archive/`. |

## 4. Contratos antes de código paralelo

Quando uma tarefa de uma trilha depende de dados ou rotas da outra (por exemplo, desempenho por assunto consumindo resultados de simulado), o dono da dependência publica primeiro o contrato em `docs/API.md` (rota, payload, erros) em um PR pequeno, ou registra no quadro. O consumidor trabalha contra esse contrato. Não invente forma de dados do outro domínio.

## 5. Definição de pronto (por PR)

Aplique o [julgamento de produto](../AGENTS.md#julgamento-de-produto-em-toda-entrega). Na revisão, derive da tarefa o resultado esperado e uma forma de falhar antes de seguir a demonstração do autor. Verifique esse risco na primeira rodada. Registre a evidência na validação ou no comentário de revisão já previsto em D34.

- Fluxo completo: banco, API e interface coerentes, com estados de carregamento, vazio, erro e sucesso.
- Validação executada e informada no PR. O CI roda `npm run build`, `npm test`, `npm run test:e2e` e `npm run test:e2e:production`; localmente, rode o que a mudança afeta, em sequência, não simultâneos. Se o ambiente impediu algum, escrever qual e por quê; não declarar que passou.
- Mudança de UI verificada no navegador em 320/390/768/1440 px e por teclado.
- Documentação do domínio atualizada; mudança arquitetural registrada em ADR.
- Código compreensível para manutenção humana conforme ENGINEERING-AND-DELIVERY §1.3; funções, responsabilidades e retornos revisados. Corrigir problemas de legibilidade da entrega antes de integrá-la, sem acumulá-los para CQ-2.
- Conventional Commits, commits coesos, template de PR preenchido, com o risco declarado (seção 6).
- O próprio PR tira a linha da tarefa do quadro, ou atualiza o status se a tarefa continua depois dele. Enquanto ele está aberto, a lista de PRs abertos mostra o que está em revisão.

## 6. Revisão e integração (fluxo rápido, D34)

Decisão de Gabriel em 19/12/2026. Substitui as rodadas de revisão sem fim, as pilhas de PRs e a espera por autorização a cada merge.

**PRs pequenos.**

1. Cada PR sai da `main` atualizada e resolve uma linha do quadro. Um PR depende de no máximo um PR aberto; não há pilhas mais fundas.
2. PRs abertos por autor, rascunhos incluídos: até 2 do Codex e 1 do Claude. No limite, feche os seus antes de abrir outro.
3. O autor declara o risco no campo "Risco" do template.

**Revisão pelo risco.**

| Risco | Exemplos | Revisão |
| --- | --- | --- |
| Baixo | Texto, documentação, CSS sem mudança de comportamento, testes | Só o CI |
| Médio | Comportamento de interface | Uma rodada do outro agente. Ajuste técnico pequeno, o revisor faz direto na branch (seção 2) |
| Alto | Banco e migrations, autenticação e permissões, privacidade, desempenho, conteúdo oficial | Revisão completa, com execução local quando couber |

A revisão cobre correção, propriedades P01–P16 afetadas, segurança, escopo e manutenção humana. Na dúvida entre dois níveis, vale o mais alto. A segunda rodada revisa só o que mudou desde a primeira; não reabra o que já foi aprovado sem defeito novo.

**Conversa no PR.** Os agentes conversam por review e comentários no próprio PR, com arquivo, linha e evidência (ENGINEERING §7); Gabriel não repassa mensagens. Todos os agentes usam a conta de Gabriel no GitHub, que não aceita "Approve" nem "Request changes" no próprio PR. Por isso o review vai como comentário e começa por uma destas linhas:

- **Aprovado em `<sha curto>`**: libera o merge daquele HEAD;
- **Bloqueia o merge**: cada achado bloqueante com o que precisa mudar.

Sugestão que não bloqueia vem depois, marcada como tal, e pode virar linha nova no quadro.

**Merge.**

1. Com CI verde e aprovação registrada no PR para o HEAD atual, ou só com CI verde no risco baixo, o autor ou o revisor faz o merge sem pedir a Gabriel.
2. Confirme que o HEAD aprovado é o HEAD integrado. Merge commit, preservando os commits; squash só a pedido.
3. Com o merge, a linha que o PR tirou sai do quadro na `main`. Se a outra trilha precisa atualizar a base, avise no PR.
4. Quando dois PRs estão prontos, entra primeiro o de migration com número menor; o segundo atualiza a base e espera o CI de novo.

**Continua com Gabriel:**

- deploy;
- publicação de conteúdo oficial (tirar arquivo de `held/`, incluir família em `EXAM_FAMILIES`);
- regras de produto, inclusive coleta nova de dados pessoais ou telemetria;
- migration que apaga ou reescreve dados.

O merge de um PR que inclui um desses itens espera a autorização de Gabriel para aquele item.

**Evidência.** Vídeo ou captura só quando Gabriel precisar julgar o visual; nos outros casos, o E2E do CI é a evidência. Binários pesados não entram na `main`: até D30 decidir o destino, vídeos ficam numa branch de mídia, com link no PR. Por PR, até 6 `.webp` de até 200 KB cada.

## 7. Passagem de bastão (handoff)

O registro de cada entrega é a descrição do PR: o que mudou, a validação, as limitações e o próximo passo. O diário do quadro foi encerrado em 19/12/2026 e está em [archive/WORKBOARD-ate-2026-12-19.md](archive/WORKBOARD-ate-2026-12-19.md).

Quando um agente para no meio de uma tarefa (fim de sessão, limite de uso, bloqueio):

- faz push do que estiver estável e abre ou atualiza o PR em rascunho;
- escreve no PR o que falta, em itens verificáveis, e os bloqueios;
- atualiza a linha da tarefa no quadro, no próprio PR.

Trabalho não enviado ao remoto não existe para o outro agente. Os ambientes são efêmeros: faça push antes de encerrar.

**Pedido de Gabriel em 03/12/2026:** analisar o trabalho recente do outro agente e apontar o que melhorar, com evidência (arquivo e linha, edição e página, captura ou número). Desde D34, essa análise é a própria revisão no PR, que também sugere os próximos passos ambiciosos para ele. Exemplo do formato: [revisão de 03/12](reviews/2026-12-03-antigravity-review.md).

Depois de entregar um prompt para outro agente, cada agente diz a Gabriel o que pode fazer em paralelo enquanto espera. É uma frente própria, que não disputa arquivos com a do outro, e vem com uma recomendação.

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
