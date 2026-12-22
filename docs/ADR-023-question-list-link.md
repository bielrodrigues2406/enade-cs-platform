# ADR 023 — Lista de questões que cabe em um link

Status: **proposta** (22/12/2026). Passa a aceita no merge, depois de revisão independente.

## Contexto

- Gabriel pediu uma forma de o professor escolher questões e enviar à turma.
- As turmas e aulas do sistema anterior saíram da interface pública (D21). Elas exigiam conta, papel de professor e lista de alunos.
- O Caderno funciona sem conta (D28) e guarda o mínimo de dados.

## Decisão

**A lista é o próprio endereço.** O nome e as questões ficam depois do `#`, parte que o navegador não envia ao servidor:

```text
/lista#t=Grafos&q=enade/computacao/2021-bacharelado:12,15;poscomp/2024:3
```

- **Criar:** a pessoa salva questões, abre "Questões salvas" e escolhe "Compartilhar como lista". Não precisa de conta nem de papel de professor.
- **Receber:** o link mostra as questões na ordem escolhida. "Resolver a lista" cria um treino comum (`POST /api/practice` com `catalogIds`); o gabarito aparece no fim, como em qualquer treino.
- **Limites:** só questões oficiais publicadas, até 30 por lista, que é o limite do treino. O nome tem até 60 caracteres.
- **Endereço, não versão:** o link leva o caminho público da questão. Se o texto for corrigido, a lista abre a versão corrigida. Se a questão sair do ar, a página avisa e segue com as outras.
- **Entrada não confiável:** o que não tem formato de endereço de questão é descartado. O nome entra na página como texto, sem caracteres de controle, e nunca como HTML.

| Arquivo (`apps/web/src`) | Responsabilidade |
| --- | --- |
| `shared-list.ts` | Montar e ler o endereço. Puro, sem DOM |
| `shared-list.component.*` | Mostrar a lista, começar o treino e copiar o link |
| `saved-list.component.*` | Criar o endereço a partir das questões salvas |

## Consequências

- Sem migration, sem tabela e sem dado novo de aluno ou professor.
- O professor **não vê quem respondeu nem o resultado**, e a página diz isso. Acompanhar a turma exigiria conta, consentimento e regras para menores; fica para quando houver demanda real.
- Editar uma lista já enviada gera outro link. O antigo continua com o conteúdo original.
- Quem tem um treino aberto precisa terminá-lo ou cancelá-lo antes de começar a lista.

## Alternativas descartadas

- **Guardar a lista no servidor com código curto.** Link menor e editável, mas cria conteúdo público escrito por terceiros, com moderação, prazo de retenção e exclusão.
- **Reativar turmas.** Entrega acompanhamento, mas contraria D21 e pede cadastro de aluno.
