import type { DiscursiveQuestion } from "./answer-key-2026.types";

// Questão discursiva comum aos cadernos de Ciência da Computação do ENADE 2026.
// O enunciado é transcrição das fotos; o roteiro de resposta é nosso,
// escrito com IA. O padrão de resposta oficial só sai com o Inep.

export const DISCURSIVE_QUESTION: DiscursiveQuestion = {
  area: "Inteligência artificial",
  blocks: [
    { kind: "paragraph", text: "Um assistente de inteligência artificial (IA) experimental, disponível em repositório aberto, alega ser capaz de interpretar informações e tomar decisões sem ajuda humana. A diretora de uma grande empresa decidiu testá-lo, concedendo a ele acesso e autonomia na gestão da sua caixa de entrada de e-mail. O que veio a seguir, segundo ela, foi um pesadelo. “Nada é mais humilhante do que dizer ao seu assistente ‘confirme antes de agir’ e vê-lo apagar rapidamente sua caixa de entrada. Eu não consegui impedir isso pelo celular. Tive que correr até meu desktop como se estivesse desarmando uma bomba”, relatou a diretora." },
    { kind: "source", text: "Disponível em: https://g1.globo.com/tecnologia/noticia/. Acesso em: 15 jun. 2026." },
    { kind: "paragraph", text: "Apesar de eficientes em vários casos, algumas técnicas de IA não garantem que o usuário atinja o resultado desejado ou ótimo em todas as situações. Uma técnica bastante utilizada, o aprendizado por reforço, é passível de recair nessa situação. De forma simplificada, podemos considerar que um mapeamento de transições de estados e recompensas foi construído na fase de treinamento. Posteriormente, em tempo de uso da aplicação inteligente, uma estratégia usa esse mapeamento para tentar determinar a sequência de ações que atinge uma recompensa total ideal ou desejada." },
    { kind: "paragraph", text: "O mapa de transição de estados apresentado a seguir foi construído na fase de treinamento, com aprendizagem por reforço de uma IA para uma aplicação hipotética." },
    { kind: "list", items: ["Estados: S0 (inicial), S1, S2, G (final).", "Ações: A1, A2, A3 e A4."] },
    { kind: "table", header: ["Estado de partida", "Ação/transição", "Próximo estado", "Recompensa"], rows: [
      ["S0 (inicial)", "A1", "S1", "0"],
      ["S0", "A2", "S2", "+1"],
      ["S1", "A3", "G (final)", "+10"],
      ["S2", "A4", "S2", "+1"],
    ] },
    { kind: "paragraph", text: "Considerando as informações apresentadas, faça o que se pede nos itens a seguir." },
  ],
  items: [
    {
      letter: "a",
      text: "Descreva o incidente ocorrido com a diretora na forma de um risco materializado, identificando os elementos: ativo, vulnerabilidade, ameaça e consequência/impacto.",
      points: 3,
      expected: [
        { kind: "list", items: [
          "**Ativo**: a caixa de entrada da diretora, com as mensagens e as informações corporativas que ela guarda.",
          "**Vulnerabilidade**: o agente experimental tinha autonomia e permissão para excluir mensagens. A instrução de pedir confirmação não funcionou como controle obrigatório, e a diretora não conseguiu interromper a ação pelo celular.",
          "**Ameaça**: o próprio agente de IA, cujo comportamento não é previsível e que ignorou a instrução “confirme antes de agir”.",
          "**Consequência/impacto**: perda (ou indisponibilidade) dos e-mails, com prejuízo operacional e possível dano à reputação e à continuidade do trabalho.",
        ] },
        { kind: "paragraph", text: "Vale fechar com a medida que teria evitado o incidente: mínimo privilégio, confirmação humana para ações irreversíveis e teste em ambiente isolado." },
      ],
    },
    {
      letter: "b",
      text: "Construa um grafo direcionado balanceado que represente as informações do mapa de transição de estados fornecido. Use a notação ação/recompensa para rotular as transições.",
      points: 2,
      expected: [
        { kind: "figure", src: "enade-2026/discursiva-grafo.svg", alt: "Grafo direcionado com os vértices S0, S1, S2 e G. Arestas: S0 para S1 rotulada A1/0; S0 para S2 rotulada A2/+1; S1 para G rotulada A3/+10; e um laço em S2 rotulado A4/+1.", width: 560, height: 300 },
        { kind: "paragraph", text: "Quatro vértices (S0, S1, S2, G) e quatro arestas rotuladas por ação/recompensa: S0 → S1 (A1/0), S0 → S2 (A2/+1), S1 → G (A3/+10) e o laço S2 → S2 (A4/+1). G não tem saída. O termo “balanceado” fica em aberto no enunciado: a tabela determina um grafo ponderado pelas recompensas e os graus de entrada e saída de S0 são diferentes." },
      ],
    },
    {
      letter: "c",
      text: "Escreva, em pseudocódigo imperativo de alto nível, o algoritmo da busca gulosa (*greedy search*), e descreva o resultado da execução desse algoritmo, utilizando, para tanto, o mapa de estados, o estado de início S0 e o estado objetivo G.",
      points: 5,
      expected: [
        { kind: "code", text: `função BuscaGulosa(mapa, inicio, objetivo, limite)
    estado ← inicio
    caminho ← [inicio]
    total ← 0
    passos ← 0
    enquanto estado ≠ objetivo e passos < limite faça
        opcoes ← transições de mapa que saem de estado
        se opcoes está vazia então
            retorne (falha, caminho, total)
        (acao, proximo, recompensa) ← opção de maior recompensa imediata
        total ← total + recompensa
        acrescente (acao, proximo) ao caminho
        estado ← proximo
        passos ← passos + 1
    se estado = objetivo então
        retorne (sucesso, caminho, total)
    retorne (falha, caminho, total)` },
        { kind: "paragraph", text: "**Execução.** O roteiro usa como critério guloso a maior recompensa imediata. Em S0, escolhe A2 (+1) e chega a S2. A única ação em S2 é A4 (+1), que volta para S2. A busca acumula +1 a cada passo, fica no laço e termina pelo limite de passos sem chegar ao objetivo." },
        { kind: "paragraph", text: "O único caminho que chega a G é S0 →A1→ S1 →A3→ G, com recompensa total 10. A1 rende 0 no primeiro passo e só leva à recompensa +10 no passo seguinte. A escolha de A2 pela recompensa imediata fecha esse caminho." },
      ],
    },
  ],
};
