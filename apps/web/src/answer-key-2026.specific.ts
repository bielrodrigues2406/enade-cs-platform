import type { ObjectiveQuestion } from "./answer-key-2026.types";

// Componente específico de Ciência da Computação, questões 16 a 45 do
// caderno 3103 (ENADE 2026). Enunciados transcritos das fotos do caderno;
// respostas e justificativas são resolução nossa, escrita com IA.

export const SPECIFIC_QUESTIONS: ObjectiveQuestion[] = [
  {
    number: 16,
    part: "especifico",
    area: "Matemática",
    topic: "Matriz de adjacência e propriedades de relações",
    blocks: [
      { kind: "paragraph", text: "Do ponto de vista computacional, grafos podem ser representados por uma matriz de adjacência, na qual cada vértice do conjunto V corresponde a uma linha e a uma coluna da matriz. Cada posição dessa matriz indica a existência ou não de uma aresta (relacionamento) entre os vértices associados à linha e à coluna correspondentes. Sabendo disso, programadores podem identificar diferentes relacionamentos entre os vértices ao analisarem a matriz de adjacência. Em uma rede social, é possível identificar usuários que pertencem ao mesmo grupo, estudam na mesma instituição ou compartilham uma mesma característica. Esse tipo de interação pode ser modelado por meio de relações. Nesse contexto, as três funções seguintes avaliam relações de uma rede social a partir da matriz de adjacências do grafo que a representa." },
      { kind: "code", text: `boolean isRelacao1(boolean[][] matAdj) {
    for(int i = 0; i < matAdj.length; i++)
        if (!matAdj[i][i])
            return false;
    return true;
}
boolean isRelacao2(boolean[][] matAdj) {
    for (int i = 0; i < matAdj.length; i++)
        for(int j = 0; j < matAdj.length; j++)
            if (matAdj[i][j] && !matAdj[j][i])
                return false;
    return true;
}
boolean isRelacao3(boolean[][] matAdj) {
    for (int i = 0; i < matAdj.length; i++)
        for (int j = 0; j < matAdj.length; j++)
            for(int k = 0; k < matAdj.length; k++)
                if (matAdj[i][j] && matAdj[j][k] && !matAdj[i][k])
                    return false;
    return true;
}` },
    ],
    stem: "Nesse contexto, as três funções apresentadas avaliam, respectivamente, se as relações têm as propriedades de",
    options: {
      A: "equivalência, reflexividade e simetria.",
      B: "reflexividade, simetria e transitividade.",
      C: "equivalência, simetria e transitividade.",
      D: "reflexividade, transitividade e simetria.",
    },
    answer: "B",
    confidence: "alta",
    reasoning: "A primeira exige a diagonal toda verdadeira (todo elemento se relaciona consigo: reflexiva). A segunda recusa um par (i, j) sem o par (j, i) (simétrica). A terceira recusa i→j e j→k sem i→k (transitiva). Equivalência seria as três juntas.",
  },
  {
    number: 17,
    part: "especifico",
    area: "Algoritmos",
    topic: "Especificação algébrica: pilha",
    blocks: [
      { kind: "paragraph", text: "A especificação algébrica de estruturas de dados descreve o comportamento esperado de uma estrutura por meio de operações e propriedades formais, independentemente da implementação utilizada. Nesse sentido, considere os seguintes comandos e suas respectivas definições:" },
      { kind: "list", items: [
        "criar() → cria uma estrutura vazia;",
        "inserir(E, x) → insere o elemento x na estrutura E;",
        "remover(E) → remove e retorna o elemento inserido mais recentemente;",
        "consultar(E) → retorna o elemento que seria removido sem alterar a estrutura.",
      ] },
      { kind: "paragraph", text: "Essas definições enfatizam uma política específica para organização e recuperação dos elementos armazenados e influencia diretamente o comportamento das operações e suas aplicações práticas em sistemas computacionais." },
    ],
    stem: "A partir das definições apresentadas, conclui-se que a estrutura de dados especificada representa uma",
    options: { A: "fila.", B: "lista.", C: "pilha.", D: "árvore." },
    answer: "C",
    confidence: "alta",
    reasoning: "Remover o elemento inserido mais recentemente é a política LIFO, a da pilha; consultar é o topo (peek). A fila removeria o mais antigo (FIFO).",
  },
  {
    number: 18,
    part: "especifico",
    area: "Engenharia de software",
    topic: "Cenário × caso de uso",
    blocks: [
      { kind: "paragraph", text: "No contexto de sistemas interativos, um cenário é basicamente uma história sobre pessoas realizando uma atividade, ou seja, uma narrativa concreta, rica em contexto, que envolve atores, objetivos e uma sequência de ações." },
      { kind: "paragraph", text: "Considere a representação a seguir:" },
      { kind: "paragraph", text: "**Tarefa**: Reserva do laboratório de informática" },
      { kind: "paragraph", text: "**Ator**: Paulo Andrade (professor)." },
      { kind: "paragraph", text: "**Cenário**: Paulo precisa reservar o laboratório de informática para a sua aula de terça-feira, às 14h. Ele acessa o sistema, seleciona o laboratório desejado, informa a data e o horário e confirma a disponibilidade exibida na tela. O sistema registra a reserva e envia a Paulo um e-mail de confirmação com os dados do agendamento." },
    ],
    stem: "Ao analisar essa representação como especificação de um requisito funcional, conclui-se que o cenário",
    options: {
      A: "especifica a função, pois traz o ator, o objetivo e a sequência de ações que o sistema deve executar.",
      B: "equivale a um caso de uso, pois reúne os caminhos possíveis pelos quais o ator atinge o objetivo no sistema.",
      C: "torna o caso de uso dispensável, pois os fluxos alternativos serão especificados na prototipação de alta fidelidade.",
      D: "descreve um dos caminhos do objetivo, cabendo ao caso de uso especificar os fluxos alternativos e de exceção da função.",
    },
    answer: "D",
    confidence: "alta",
    reasoning: "Um cenário é uma instância concreta: um único caminho, aqui o fluxo em que tudo dá certo. O caso de uso reúne esse caminho e os alternativos e de exceção (laboratório ocupado, data inválida). Por isso o cenário sozinho não especifica a função (A) nem equivale ao caso de uso (B).",
  },
  {
    number: 19,
    part: "especifico",
    area: "Programação",
    topic: "Herança e abstração comum",
    blocks: [
      { kind: "paragraph", text: "Uma plataforma de *streaming* disponibiliza diferentes tipos de conteúdo, como filmes, séries e documentários, e todos podem ser processados pelo sistema, porém cada um deles tem características e comportamentos específicos. Além disso, novos tipos de conteúdo poderão ser adicionados futuramente. Durante a evolução desse sistema, a equipe da plataforma comparou as duas abordagens apresentadas a seguir." },
      { kind: "code", title: "Solução A", text: `MODULO ProcessarConteudo(tipo)
    SE tipo = "Filme"
        ...
    SENAO SE tipo = "Serie"
        ...
    SENAO SE tipo = "Documentario"
        ...
    FIM_SE
FIM_MODULO` },
      { kind: "code", title: "Solução B", text: `CLASSE Conteudo
    ...
    MODULO Processar()
        ...
    FIM_MODULO
    ...
FIM_CLASSE

CLASSE Filme HERDA_DE Conteudo
CLASSE Serie HERDA_DE Conteudo
CLASSE Documentario HERDA_DE Conteudo` },
    ],
    stem: "Considerando-se a necessidade de manutenção e evolução do sistema, a característica da Solução B que contribui para reduzir a necessidade de alterações em componentes já existentes quando novos tipos de conteúdo forem adicionados ao sistema é a",
    options: {
      A: "definição de uma abstração comum para representar os diferentes tipos de conteúdo.",
      B: "utilização de uma única implementação de processamento compartilhada pelos conteúdos.",
      C: "representação dos conteúdos por uma única classe responsável por seus comportamentos.",
      D: "concentração das regras de processamento em um único módulo responsável pelos conteúdos.",
    },
    answer: "A",
    confidence: "alta",
    reasoning: "A abstração `Conteudo` permite chamar `Processar()` de modo uniforme. Cada novo tipo implementa esse método em sua própria subclasse, mantendo o fluxo já escrito. Na Solução A, adicionar um tipo exige incluir outro ramo na seleção centralizada.",
  },
  {
    number: 20,
    part: "especifico",
    area: "Redes",
    topic: "IPv6 e prefixo mais longo (LPM)",
    blocks: [
      { kind: "paragraph", text: "Cada roteador mantém uma tabela de roteamento com prefixos de rede e interfaces ou próximos saltos associados a cada prefixo. Quando um pacote chega ao roteador, o endereço IP de destino é comparado com os prefixos da tabela, e o roteador usa a regra da concordância do prefixo mais longo, LPM (*Longest Prefix Match*), ou seja, escolhe o prefixo mais específico que corresponde ao endereço de destino e envia o pacote à interface de enlace associada com esse prefixo." },
      { kind: "source", text: "KUROSE, J. F.; ROSS, K. W. **Redes de computadores e a internet**: uma abordagem top-down. 8. ed. São Paulo: Pearson, 2021 (adaptado)." },
      { kind: "paragraph", text: "Nesse contexto, considere um roteador específico que mantém a seguinte tabela de roteamento IPv6." },
      { kind: "table", header: ["Prefixo IPv6", "Interface de saída"], rows: [
        ["2001:db8:0000::/32", "G0/0"],
        ["2001:db8:1000::/36", "G0/1"],
        ["2001:db8:1200::/40", "G0/2"],
        ["2001:db8:1234::/48", "G0/3"],
      ] },
    ],
    stem: "Com base nas informações apresentadas no texto e na tabela, qual interface de saída será utilizada pelo roteador para encaminhar o pacote com endereço IP de destino 2001:db8:12AA::1, utilizando o critério LPM?",
    options: { A: "G0/0", B: "G0/1", C: "G0/2", D: "G0/3" },
    answer: "C",
    confidence: "alta",
    reasoning: "No terceiro grupo, 12AA casa com /36 (primeiro dígito hexa, 1) e com /40 (dois primeiros, 12), mas não com /48 (1234 ≠ 12AA). O prefixo mais longo que casa é o /40, interface G0/2.",
  },
  {
    number: 21,
    part: "especifico",
    area: "Segurança",
    topic: "Ataque à Uber: engenharia social",
    blocks: [
      { kind: "paragraph", text: "A *Uber Technologies Inc.* disse que está investigando um incidente de segurança cibernética, após um relatório afirmar que sua rede fora violada e que a empresa teria que fechar vários sistemas internos de comunicação e engenharia. Na ocasião, um *hacker* comprometeu a conta de um funcionário no aplicativo de mensagens do local de trabalho e a usou para enviar uma mensagem aos funcionários da Uber, a fim de anunciar que a empresa havia sofrido uma violação de dados, de acordo com uma reportagem do *New York Times*, na quinta-feira, que citou um porta-voz da Uber. Uma pessoa assumiu a responsabilidade pelo ataque cibernético e disse ao jornal que havia enviado uma mensagem de texto para um funcionário da Uber alegando ser um funcionário de TI corporativo. O trabalhador foi persuadido a entregar uma senha que permitia ao *hacker* ter acesso aos sistemas da Uber, segundo o relatório. Por sua vez, a empresa responsável pelo aplicativo de mensagens disse, em comunicado à imprensa, que está investigando o incidente e que não há evidências de uma vulnerabilidade inerente a sua plataforma." },
      { kind: "source", text: "Disponível em: https://www.cnnbrasil.com.br/. Acesso em: 12 jun. 2026 (adaptado)." },
    ],
    stem: "Com base na notícia apresentada, assinale a opção que indica o tipo de ataque inicial utilizado pelo *hacker*.",
    options: { A: "*Malware*.", B: "*Pretexting*.", C: "*Ransomware*.", D: "Ataques de senha." },
    answer: "B",
    confidence: "alta",
    reasoning: "O atacante inventou um pretexto (fingiu ser da TI) para convencer o funcionário a entregar a senha: engenharia social do tipo pretexting. A senha foi o objetivo, não a técnica; não houve quebra de senha nem programa malicioso no primeiro passo.",
  },
  {
    number: 22,
    part: "especifico",
    area: "Sistemas distribuídos",
    topic: "Balanceamento de carga em cluster",
    blocks: [
      { kind: "paragraph", text: "Um plano de saúde opera um sistema distribuído de autorização de solicitações médicas composto de três camadas lógicas: (1) camada de apresentação, formada pelos portais utilizados por clínicas, hospitais e consultórios; (2) camada de negócios, responsável por aplicar regras de cobertura, carência e limites contratuais, bem como encaminhar decisões para auditoria quando necessário; e (3) camada de persistência, que armazena dados de beneficiários, contratos, solicitações, decisões e histórico de auditoria. Durante uma campanha de exames preventivos, o volume de solicitações aumentou expressivamente, com requisições de diferentes complexidades de processamento, conforme as regras contratuais aplicáveis. Nesse cenário, monitoramentos que foram realizados revelaram que a camada de negócios passou a apresentar filas crescentes de requisições aguardando processamento, com aumento progressivo da latência de resposta. A equipe de infraestrutura que trabalha para o plano identificou que parte reduzida dos nós da camada de negócios concentrava o processamento das regras contratuais, enquanto outros nós do *cluster* permaneciam subutilizados. Além disso, verificou que a capacidade total do *cluster* seria suficiente para atender à demanda caso a carga fosse distribuída de forma mais uniforme entre os nós. Diante desse diagnóstico, a equipe precisa definir uma política de distribuição de carga para a camada de negócios, considerando que o requisito prioritário do sistema é maximizar o número de autorizações concluídas por unidade de tempo, mesmo que requisições individuais possam experimentar espera moderada em fila." },
    ],
    stem: "Com base no cenário apresentado, a configuração do sistema distribuído alinhada ao requisito de desempenho estabelecido é",
    options: {
      A: "adotar balanceamento de carga dinâmico, orientado à ocupação dos nós, com a distribuição das requisições, de modo a aumentar a vazão agregada do *cluster*.",
      B: "criar índices, separar documentos anexados em armazenamento dedicado e estabelecer política de *backup* e recuperação, a fim de reduzir impactos de lentidão ou falha no armazenamento.",
      C: "optar por uma política de escalonamento por prioridade de fila, a fim de conferir precedência às requisições de menor complexidade de processamento, de modo a reduzir o tempo médio de resposta do sistema.",
      D: "implementar controle de taxa adaptativo nos portais de acesso ao sistema, com a limitação do ritmo de envio de novas solicitações em períodos de alta demanda, de modo a reduzir a pressão sobre os recursos de processamento do *cluster*.",
    },
    answer: "A",
    confidence: "alta",
    reasoning: "O gargalo é a carga desigual entre os nós da camada de negócios, e a meta é vazão (autorizações por unidade de tempo). O balanceamento dinâmico pela ocupação usa os nós ociosos. C otimiza o tempo médio de resposta, não a vazão; B atua na persistência; D reduz a demanda aceita.",
  },
  {
    number: 23,
    part: "especifico",
    area: "Sistemas operacionais",
    topic: "Página suja e área de troca",
    blocks: [
      { kind: "paragraph", text: "O sistema de memória virtual é responsável pelo controle de qual informação vai ficar armazenada na memória principal, à disposição do processador, e qual vai ser movida para a memória secundária. O objetivo principal é oferecer o melhor uso possível para a memória principal e, como consequência, o melhor desempenho possível para os processos ativos." },
      { kind: "source", text: "SILVA, G. P.; BORGES, J. A. S. **Arquitetura e organização de computadores**: uma introdução. Rio de Janeiro: LTC, 2024 (adaptado)." },
    ],
    stem: "Considerando-se o texto apresentado, uma página da memória principal, escolhida para substituição, deve ser copiada para a área de troca (*swap*) apenas se a página a ser substituída",
    options: {
      A: "pertencer a um processo que tenha sido bloqueado.",
      B: "for modificada e não houver uma cópia atualizada na área de troca.",
      C: "pertencer ao segmento de código e preservar a integridade do programa em execução.",
      D: "for a menos recentemente utilizada (LRU), independentemente de ter sido modificada pelo processo.",
    },
    answer: "B",
    confidence: "alta",
    reasoning: "O bit de modificação indica que o conteúdo da página mudou. No cenário de uso de swap, uma página modificada precisa ser gravada se não houver uma cópia atualizada. Páginas que podem ser recuperadas sem gravação podem ser descartadas. A LRU (D) escolhe a página a substituir.",
  },
  {
    number: 24,
    part: "especifico",
    area: "Matemática",
    topic: "Teste t e p-valor",
    blocks: [
      { kind: "paragraph", text: "Considere que determinada academia deseja verificar se não há evidência suficiente para rejeitar que a média de peso de seus alunos é igual a 70 kg. Para confirmar essa proposição, coletou-se uma amostra com o peso de dez alunos da academia e foram definidas as hipóteses a seguir." },
      { kind: "paragraph", text: "Hipótese nula (H₀): μ = 70 kg" },
      { kind: "paragraph", text: "Hipótese alternativa (H₁): μ ≠ 70 kg" },
      { kind: "paragraph", text: "Diante disso, foi utilizado um código escrito em Python para aplicar o teste t bicaudal sobre os dados da amostra, e esse código imprimiu na tela o seguinte valor: `p_valor = 0.8227`." },
      { kind: "code", title: "testedehipotese.py > ...", text: ` 1  from scipy import stats
 2
 3  # Dados da amostra
 4  dados_da_amostra = [69, 71, 70, 68, 72, 71, 69, 70, 71, 68]
 5  media_hipotese = 70
 6
 7  # Nível de significância
 8  alfa = 0.05
 9
10  # Execução do teste t de uma amostra
11  t_stat, p_valor = stats.ttest_1samp(dados_da_amostra, media_hipotese)
12
13  print(f"p_valor = {p_valor:.4f}")` },
    ],
    stem: "Com base no contexto e no código apresentado, como p-valor é maior do que o nível de significância",
    options: {
      A: "H₀ é rejeitada, ou seja, há evidência de diferença estatisticamente significativa.",
      B: "H₀ não é rejeitada, ou seja, há evidência de diferença estatisticamente significativa.",
      C: "H₀ é rejeitada, ou seja, não há evidência de diferença estatisticamente significativa.",
      D: "H₀ não é rejeitada, ou seja, não há evidência de diferença estatisticamente significativa.",
    },
    answer: "D",
    confidence: "alta",
    reasoning: "Com p = 0,8227 > α = 0,05, não se rejeita H₀: a amostra (média 69,9 kg) não mostra diferença significativa em relação a 70 kg. B e C misturam a decisão com a conclusão errada.",
  },
  {
    number: 25,
    part: "especifico",
    area: "Inteligência artificial",
    topic: "Classificação supervisionada (SVM)",
    blocks: [
      { kind: "paragraph", text: "Um agente financeiro utiliza um algoritmo de aprendizagem de máquina para, a partir de um histórico de dados previamente rotulado, no qual cada cliente está associado às classes “cliente de alto risco” ou “cliente de baixo risco”, induzir um modelo capaz de aprender padrões associados a essas classes. Quando, por exemplo, uma pessoa física ou jurídica solicita um financiamento ou um cartão de crédito, o modelo de classificação é utilizado para que o agente financeiro possa tomar uma decisão a respeito do risco de crédito para esse novo cliente." },
    ],
    stem: "Com base nessa situação, assinale a opção que indica o algoritmo (ou a técnica) de aprendizagem supervisionada que foi utilizado pelo agente financeiro para induzir um modelo capaz de classificar novos clientes.",
    options: {
      A: "*K-means*, pois o agrupamento dos dados permitirá ao agente financeiro construir os *clusters* necessários, a partir das duas classes mencionadas.",
      B: "*A priori*, pois a análise de associação permitirá ao agente financeiro extrair as regras necessárias com base em um mínimo suporte e uma mínima confiança.",
      C: "SVM (*Support Vector Machine*), pois permitirá ao agente financeiro a geração de um modelo (fronteira de decisão) que separa as instâncias nas duas classes citadas.",
      D: "PCA (*Principal Component Analysis*), pois a transformação realizada pelo algoritmo, por si só, induz o modelo supervisionado responsável por classificar os clientes.",
    },
    answer: "C",
    confidence: "alta",
    reasoning: "O SVM usa os exemplos rotulados para aprender uma fronteira de decisão e classificar novos casos. K-means faz agrupamento sem rótulos, Apriori extrai regras de associação e PCA gera componentes que podem reduzir a dimensionalidade antes da classificação.",
  },
  {
    number: 26,
    part: "especifico",
    area: "Programação",
    topic: "Escopo de variáveis em módulos",
    blocks: [
      { kind: "paragraph", text: "Considere o seguinte pseudocódigo dividido em três módulos:" },
      { kind: "code", text: `inteiro x ← 10
Modulo A(inteiro y)
    y ← y + 5
    x ← x + 2
    retorne y
Modulo B(inteiro z)
    z ← A(z)
    retorne z + x
Programa principal
    inteiro x ← 3
    inteiro resultado
    resultado ← B(x)
    escreva(resultado)` },
    ],
    stem: "Com base no pseudocódigo e nos conceitos de programação modular, durante a execução do `Programa principal`, o valor escrito será",
    options: { A: "3.", B: "11.", C: "18.", D: "20." },
    answer: "D",
    confidence: "alta",
    reasoning: "O x local do programa principal (3) só serve de argumento: B(3) chama A(3), que devolve 8 e soma 2 ao x global (10 → 12). B retorna 8 + x, e o x visível em B é o global: 8 + 12 = 20. O 11 viria de escopo dinâmico; o 18, de esquecer o efeito colateral.",
  },
  {
    number: 27,
    part: "especifico",
    area: "Matemática",
    topic: "Tabela-verdade da Diretiva S",
    blocks: [
      { kind: "paragraph", text: "Um analista de segurança da informação configurou uma Diretiva S de automação corporativa para o processamento de anexos recebidos no servidor de e-mails, baseando-se em três proposições:" },
      { kind: "list", items: [
        "p: “O e-mail contém um anexo executável.”",
        "q: “O arquivo é enviado para o ambiente de *sandbox*.”",
        "r: “A assinatura digital do remetente é validada.”",
      ] },
      { kind: "paragraph", text: "A tabela-verdade que mapeia os estados operacionais da Diretiva S é apresentada a seguir." },
      { kind: "table", header: ["p", "q", "r", "Diretiva S"], rows: [
        ["V", "V", "V", "V"],
        ["V", "V", "F", "F"],
        ["V", "F", "V", "F"],
        ["V", "F", "F", "F"],
        ["F", "V", "V", "V"],
        ["F", "V", "F", "V"],
        ["F", "F", "V", "V"],
        ["F", "F", "F", "V"],
      ] },
    ],
    stem: "Considerando o cenário operacional e a tabela-verdade, assinale a opção que apresenta a fórmula proposicional que representa corretamente a Diretiva S.",
    options: { A: "p → (q ∧ r)", B: "p ↔ (q ∧ r)", C: "p ∧ (q ∨ r)", D: "p ∨ q ∨ r" },
    answer: "A",
    confidence: "alta",
    reasoning: "S só é falsa quando p é verdadeira e (q ∧ r) é falsa, e é verdadeira sempre que p é falsa: é a tabela da implicação p → (q ∧ r). O bicondicional (B) daria falso em F, V, V.",
  },
  {
    number: 28,
    part: "especifico",
    area: "Teoria da computação",
    topic: "Problema da parada",
    blocks: [
      { kind: "paragraph", text: "Dois estudantes de Ciência da Computação estão tentando encontrar os valores de x, y, z e w, de forma que x³ + y⁴ + z⁵ = w², sendo x, y, z e w valores reais. Diante dessa situação, durante a conversa, cada estudante fez suas considerações, conforme descrito a seguir." },
      { kind: "paragraph", text: "4) A estudante A argumentou que é possível escrever um programa que procura todas as possibilidades de solução dessa questão. Quando esse programa encontrar uma solução correta, vai imprimi-la e parar;" },
      { kind: "paragraph", text: "5) O estudante B propôs colocar o programa da estudante A em um programa examinador para avaliá-lo. Em sua concepção, se o programa parar, terá achado a solução. Em contrapartida, se não parar, não há solução;" },
      { kind: "paragraph", text: "6) A estudante A contra-argumentou dizendo que o programa do estudante B recai no \"Problema da Parada\", que afirma que tal programa examinador não existe;" },
      { kind: "paragraph", text: "7) O estudante B, por sua vez, complementou que não existe um examinador que serve para todo e qualquer programa, mas supôs que pode existir um que se aplique ao programa da estudante A." },
    ],
    stem: "Considerando-se o diálogo dos dois estudantes sobre o problema da parada, conclui-se que",
    options: {
      A: "tanto a estudante A quanto o estudante B estão errados.",
      B: "tanto a estudante A quanto o estudante B estão certos.",
      C: "a estudante A está errada e o estudante B está certo.",
      D: "a estudante A está certa e o estudante B está errado.",
    },
    answer: "B",
    confidence: "media",
    reasoning: "O gabarito preliminar do Inep marca A: com x, y, z e w reais, o programa da estudante A não consegue percorrer todas as possibilidades, porque os reais não são enumeráveis, e a proposta do estudante B depende desse programa. A resolução do Caderno marcou B, lendo só a parte sobre o problema da parada: A acerta ao dizer que não existe examinador geral, e B acerta ao notar que isso não impede um examinador correto para um programa específico. Vale a letra do Inep até o gabarito definitivo.",
  },
  {
    number: 29,
    part: "especifico",
    area: "Sistemas operacionais",
    topic: "Variável compartilhada SOMA",
    blocks: [
      { kind: "paragraph", text: "Em um cenário em que duas tarefas exigem o uso de um recurso que não pode ser simultaneamente utilizado, a variável SOMA é uma variável inteira compartilhada e se encontra, inicialmente, com o valor igual a 3. Nesse contexto, a tarefa A tem a sentença `SOMA += 1` e a tarefa B tem a sentença `SOMA *=2`. Em linguagem de máquina, cada tarefa pode efetuar sua operação na variável SOMA com o seguinte processo de três etapas." },
      { kind: "paragraph", text: "1) Obter o valor de SOMA." },
      { kind: "paragraph", text: "2) Efetuar a operação aritmética." },
      { kind: "paragraph", text: "3) Colocar o novo valor de volta em SOMA." },
    ],
    stem: "A fim de evitar que o valor final da variável SOMA dependa da ordem das etapas das operações, é correto afirmar que o paradigma de programação a ser utilizado é o",
    options: {
      A: "orientado a objeto, a partir da maneira como os dados são estruturados.",
      B: "concorrente, a partir do uso de métodos como semáforos ou monitores.",
      C: "sequencial, a partir do processamento em uma linha de tempo linear e única.",
      D: "imperativo, a partir da utilização de condições de corrida (*race conditions*) nas variáveis globais.",
    },
    answer: "B",
    confidence: "alta",
    reasoning: "Intercalar as três etapas das duas tarefas causa condição de corrida, e a solução é a exclusão mútua da programação concorrente (semáforos, monitores). A condição de corrida (D) é o problema, não a solução.",
  },
  {
    number: 30,
    part: "especifico",
    area: "Compiladores",
    topic: "Erros léxico, sintático e semântico",
    blocks: [
      { kind: "paragraph", text: "O processo de compilação abrange algumas etapas responsáveis pela análise do código-fonte e pela identificação de erros antes da geração do código executável. Existem dois tipos de erros: o de compilação e o de execução. Entre os erros de compilação, destacam-se os erros léxicos, sintáticos e semânticos, cada um relacionado a sua respectiva fase durante o processo de compilação." },
      { kind: "source", text: "AHO, A. V.; LAM, M. S.; SETHI, R.; ULLMAN, J. D. **Compiladores**: princípios, técnicas e ferramentas. 2. ed. São Paulo: Pearson Addison-Wesley, 2008 (adaptado)." },
      { kind: "paragraph", text: "Nesse cenário, considere o seguinte trecho de código em linguagem C." },
      { kind: "code", text: `int main(){
    int x = 10;
    float y = "hello";
    int z = x + y
    return 0;
}` },
    ],
    stem: "Com base no trecho de código apresentado e nas etapas de análise realizadas durante o processo de compilação, assinale a opção que identifica um erro existente e sua respectiva classificação.",
    options: {
      A: "A ausência do ponto e vírgula ao final da expressão int z = x + y é um erro semântico, pois altera o significado da instrução para o compilador.",
      B: "A ausência do ponto e vírgula ao final da expressão int z = x + y é um erro léxico, pois o compilador não consegue identificar os *tokens* corretamente.",
      C: "A atribuição de “hello” a uma variável do tipo *float* é um erro léxico, pois o compilador não reconhece o *token* “hello” como um literal válido para esse contexto.",
      D: "A atribuição de “hello” a uma variável do tipo *float* é um erro semântico, pois há incompatibilidade entre o tipo do valor atribuído e o tipo da variável declarada.",
    },
    answer: "D",
    confidence: "alta",
    reasoning: "\"hello\" é um literal de cadeia válido (o léxico aceita); atribuí-lo a float é incompatibilidade de tipos, detectada na análise semântica. O ponto e vírgula que falta é erro sintático, e A e B o classificam errado.",
  },
  {
    number: 31,
    part: "especifico",
    area: "Algoritmos",
    topic: "Dependências entre módulos (grafo)",
    blocks: [
      { kind: "paragraph", text: "Para avaliar o impacto de falhas em um sistema, uma equipe de testes modelou as dependências entre seus módulos por meio de um grafo direcionado, representado pela matriz de adjacência a seguir." },
      { kind: "table", header: ["", "A", "B", "C", "D", "E"], rows: [
        ["A", "0", "0", "0", "0", "0"],
        ["B", "0", "0", "0", "1", "0"],
        ["C", "1", "0", "0", "1", "0"],
        ["D", "1", "0", "0", "0", "1"],
        ["E", "0", "0", "0", "0", "0"],
      ] },
      { kind: "paragraph", text: "Nesse contexto, o valor 1 na posição (*X*, *Y*) representa uma aresta de *X* para *Y*, que indica que o módulo *Y* depende diretamente do módulo *X*. Durante os testes de integração realizados pela equipe, foi identificada uma falha no módulo C." },
    ],
    stem: "Com base nessa situação hipotética e considerando-se o grafo direcionado apresentado, podem ser afetados diretamente ou indiretamente por essa falha apenas os módulos",
    options: { A: "A e D.", B: "D e E.", C: "A, D e E.", D: "B, D e E." },
    answer: "C",
    confidence: "alta",
    reasoning: "Os afetados são os alcançáveis a partir de C. A linha de C tem 1 em A e D (dependentes diretos); a linha de D tem 1 em A e E. Alcançáveis: A, D e E. B aponta para D, mas não depende de C.",
  },
  {
    number: 32,
    part: "especifico",
    area: "Arquitetura de computadores",
    topic: "Atrasos no pipeline",
    blocks: [
      { kind: "paragraph", text: "Em arquiteturas com *pipeline*, o desempenho ideal ocorre quando cada estágio é concluído em um único ciclo de *clock* e os dados necessários estão disponíveis no momento em que são requisitados. Contudo, algumas situações podem causar atrasos na execução das instruções. Entre as mais comuns, estão o *load delay*, que ocorre quando uma instrução depende de um dado ainda em carregamento da memória; o *pointer load delay*, quando o endereço de memória depende de um valor que ainda não foi disponibilizado em um registrador; e o *branch delay*, quando o endereço de destino de uma instrução de desvio ainda não é conhecido durante a busca das próximas instruções." },
      { kind: "source", text: "STALLINGS, W. **Arquitetura e Organização de Computadores**. 8. ed. São Paulo: Pearson Prentice Hall, 2010 (adaptado)." },
      { kind: "paragraph", text: "O trecho de código em linguagem *assembly* a seguir é executado em um processador com *pipeline* de cinco estágios e sem suporte ao mecanismo de adiantamento de dados (*data forwarding* ou *bypassing*)." },
      { kind: "code", text: `Inst1: LD R1, 100(R2)   ; R1 = mem[R2+100]
Inst2: LD R3, 0(R1)     ; R3 = mem[R1]
Inst3: ADD R5, R3, R4   ; R5 = R3 + R4
Inst4: CMP R5, R6       ; FLAG Z=1 se R5 == R6
Inst5: BEQ LABEL        ; PC = LABEL se FLAG Z=1
Inst6: ADD R7, R8, R9   ; R7 = R8 + R9` },
    ],
    stem: "Com base no trecho de código apresentado e nos tipos de atraso em *pipelines* descritos no texto, assinale a opção que associa corretamente o tipo de atraso ao par de instruções analisado.",
    options: {
      A: "O par Inst1 → Inst2 caracteriza um *load delay*, pois a instrução Inst2 utiliza o valor armazenado em R1, que ainda está sendo carregado da memória pela instrução Inst1, o que exige que o *pipeline* aguarde a disponibilidade desse dado antes de prosseguir com a execução.",
      B: "O par Inst4 → Inst5 caracteriza um *load delay*, pois a instrução Inst5 depende do valor armazenado em R5, produzido anteriormente e utilizado na comparação realizada por Inst4, o que exige que o *pipeline* aguarde a disponibilidade desse dado antes de executar o desvio condicional.",
      C: "O par Inst1 → Inst2 caracteriza um *pointer load delay*, pois o endereço de memória acessado por Inst2, representado por 0(R1), depende do conteúdo de R1, que ainda está sendo carregado pela instrução Inst1, o que faz o *pipeline* aguardar a definição do endereço antes de realizar o acesso à memória.",
      D: "O par Inst2 → Inst3 caracteriza um *pointer load delay*, pois o endereço de memória utilizado por Inst3 depende do valor armazenado em R3, que ainda está sendo carregado pela instrução Inst2, o que exige que o *pipeline* aguarde a disponibilidade desse endereço antes da execução da operação subsequente.",
    },
    answer: "C",
    confidence: "alta",
    reasoning: "Inst2 usa R1 como endereço (0(R1)) enquanto Inst1 ainda o carrega: é a definição de pointer load delay dada no texto. O par Inst2 → Inst3 é um load delay comum (R3 é dado, não endereço), por isso D erra o nome, e A dá o nome errado ao par certo.",
  },
  {
    number: 33,
    part: "especifico",
    area: "Sistemas operacionais",
    topic: "Escalonamento SRT",
    blocks: [
      { kind: "paragraph", text: "De uma maneira simplificada, um processo pode estar em três estados: pronto, bloqueado ou em execução. O escalonamento de processos trata do problema de decidir qual dos processos na fila de prontos deve receber o uso do processador." },
      { kind: "source", text: "SILBERSCHATZ, A.; GALVIN, P. B.; GAGNE, G. **Fundamentos de sistemas operacionais**. 9. ed. Rio de Janeiro: LTC, 2015 (adaptado)." },
      { kind: "paragraph", text: "Nesse contexto, em um sistema operacional monoprocessado que utiliza a política de escalonamento de curto prazo SRT (*Shortest Remaining Time*), quatro processos, denominados P1, P2, P3 e P4, chegam para execução, conforme os dados da tabela a seguir." },
      { kind: "table", header: ["Processo", "Tempo de Chegada", "Tempo de Execução (Burst)"], rows: [
        ["P1", "0", "8"],
        ["P2", "1", "4"],
        ["P3", "2", "9"],
        ["P4", "3", "5"],
      ] },
    ],
    stem: "Considerando que não há perda de tempo na troca de contexto entre os processos, assinale a opção que apresenta, respectivamente, os tempos de conclusão de cada um dos processos (P1, P2, P3 e P4).",
    options: {
      A: "P1 = 8; P2 = 12; P3 = 26; P4 = 17",
      B: "P1 = 8; P2 = 12; P3 = 21; P4 = 26",
      C: "P1 = 17; P2 = 5; P3 = 26; P4 = 10",
      D: "P1 = 18; P2 = 5; P3 = 27; P4 = 10",
    },
    answer: "C",
    confidence: "alta",
    reasoning: "P1 roda de 0 a 1 e é preemptado por P2 (4 < 7 restantes), que termina em 5. Depois vêm os de menor restante: P4 (5 a 10), P1 (7 restantes, 10 a 17) e P3 (17 a 26). A soma dos bursts é 26, por isso D (P3 = 27) não fecha.",
  },
  {
    number: 34,
    part: "especifico",
    area: "Segurança",
    topic: "Log de acessos e lógica de predicados",
    blocks: [
      { kind: "paragraph", text: "Uma equipe de Segurança da Informação está auditando os registros de acesso de um sistema corporativo de gerenciamento de documentos. Durante a auditoria, a equipe analisou o seguinte trecho do *log* de acessos do sistema." },
      { kind: "table", header: ["Hora", "Usuário", "Perm.Usuário", "Arquivo", "Perm.Arquivo", "Dispositivo"], rows: [
        ["08:05", "Bruno", "Analista", "ManualRH.pdf", "Público", "Pessoal"],
        ["08:10", "Carlos", "Admin", "Contratos.pdf", "Confidencial", "Pessoal"],
        ["08:15", "Diana", "Analista", "Contratos.pdf", "Confidencial", "Pessoal"],
        ["08:20", "Eduardo", "Admin", "Contratos.pdf", "Confidencial", "Corporativo"],
      ] },
      { kind: "paragraph", text: "Para validar a conformidade dos acessos, a equipe definiu as propriedades para os campos de uma linha *l* do *log* como:" },
      { kind: "paragraph", text: "(1) ∀*l* (Confidencial(*l*) → (Admin(*l*) ∧ Corporativo(*l*)))" },
      { kind: "paragraph", text: "(2) ∀*l* (Pessoal(*l*) → (Admin(*l*) ∨ Restrito(*l*)))" },
      { kind: "paragraph", text: "em que:" },
      { kind: "list", items: [
        "Confidencial(*l*): o valor de Perm.Arquivo é “Confidencial”;",
        "Restrito(*l*): o valor de Perm.Arquivo é “Restrito”;",
        "Admin(*l*): o valor de Perm.Usuário é “Admin”;",
        "Pessoal(*l*): o valor de Dispositivo é “Pessoal”;",
        "Corporativo(*l*): o valor de Dispositivo é “Corporativo”.",
      ] },
    ],
    stem: "A partir do *log* e das propriedades precedentes, assinale a opção que apresenta o acesso que está em conformidade com ambas as propriedades.",
    options: {
      A: "08:05 | Bruno | Analista | ManualRH.pdf | Público | Pessoal",
      B: "08:10 | Carlos | Admin | Contratos.pdf | Confidencial | Pessoal",
      C: "08:15 | Diana | Analista | Contratos.pdf | Confidencial | Pessoal",
      D: "08:20 | Eduardo | Admin | Contratos.pdf | Confidencial | Corporativo",
    },
    answer: "D",
    confidence: "alta",
    reasoning: "Eduardo é Admin num dispositivo Corporativo, o que satisfaz (1), e (2) vale por vacuidade porque o dispositivo não é Pessoal. A falha em (2): Analista num dispositivo pessoal, com arquivo que não é Restrito. B e C falham em (1): arquivo confidencial aberto num dispositivo pessoal.",
  },
  {
    number: 35,
    part: "especifico",
    area: "Interação humano-computador",
    topic: "Avaliação heurística",
    blocks: [
      { kind: "paragraph", text: "A usabilidade de um sistema interativo pode ser avaliada por diferentes métodos. Entre eles, está a avaliação heurística, proposta por Nielsen como uma alternativa rápida e de baixo custo para identificar problemas de usabilidade. O método se apoia em um conjunto de diretrizes de usabilidade chamadas de heurísticas, as quais descrevem características desejáveis da interação e da interface." },
      { kind: "source", text: "BARBOSA, S. D. J. et al. **Interação Humano-Computador e Experiência do Usuário**. Rio de Janeiro: Elsevier, 2021 (adaptado)." },
      { kind: "paragraph", text: "Sabendo disso, no início do desenvolvimento de um aplicativo, uma equipe de projeto decidiu aplicar a avaliação heurística sobre um protótipo da interface, a fim de detectar problemas antes de avançar para a etapa seguinte." },
    ],
    stem: "Nesse contexto, ao analisar o funcionamento da avaliação heurística, a equipe pôde identificar que o método",
    options: {
      A: "aplica um questionário de satisfação a uma ampla amostra de usuários, a fim de quantificar a percepção deles sobre a qualidade da interface.",
      B: "percorre a interface simulando a execução de tarefas e, a cada ação, responde a perguntas fixas sobre a facilidade de aprendizado do sistema.",
      C: "reúne avaliadores que inspecionam individualmente a interface em busca de violações das heurísticas e depois consolidam os resultados encontrados.",
      D: "observa usuários representativos executando tarefas previamente definidas, registrando indicadores como taxa de sucesso, tempo de execução e número de erros.",
    },
    answer: "C",
    confidence: "alta",
    reasoning: "Na avaliação heurística, de três a cinco avaliadores inspecionam a interface sozinhos e depois juntam os problemas. B descreve o percurso cognitivo; A é questionário; D é teste com usuários.",
  },
  {
    number: 36,
    part: "especifico",
    area: "Algoritmos",
    topic: "Torre de Hanói",
    blocks: [
      { kind: "paragraph", text: "Considere o seguinte algoritmo recursivo para solução do Problema de Torre de Hanói:" },
      { kind: "code", text: `procedimento hanoi(n, A, B, C)
    se n > 0 então
        hanoi(n - 1, A, C, B)
        mover o disco do topo de A para B
        hanoi(n - 1, C, B, A)` },
    ],
    stem: "A partir das informações apresentadas, assinale a opção que corresponde à complexidade de tempo do algoritmo.",
    options: { A: "O(n)", B: "O(n²)", C: "O(2ⁿ)", D: "O(n log n)" },
    answer: "C",
    confidence: "alta",
    reasoning: "T(n) = 2T(n − 1) + 1, que resolve para 2ⁿ − 1 movimentos: crescimento exponencial, O(2ⁿ).",
  },
  {
    number: 37,
    part: "especifico",
    area: "Matemática",
    topic: "Correlação e regressão linear",
    blocks: [
      { kind: "paragraph", text: "Em uma auditoria de desempenho de sistemas, o auditor de Tecnologia da Informação analisou o tempo total de resposta (t), em milissegundos, de uma aplicação em relação a um recurso computacional (x). Após uma coleta de dados experimentais, duas análises estatísticas foram realizadas." },
      { kind: "list", items: [
        "O cálculo do Coeficiente de Correlação de Pearson entre a quantidade do recurso computacional (x) e o tempo de resposta (t) resultou em r = 0,82.",
        "A determinação de um Modelo de Regressão Linear Simples obteve uma equação contendo uma constante β₀ = 140 e um coeficiente angular β₁ = 3,5.",
      ] },
    ],
    stem: "De acordo com o modelo estatístico apresentado, é correto afirmar que",
    options: {
      A: "o tempo de resposta (t) da aplicação e o uso do recurso computacional (x) não têm correlação suficiente.",
      B: "o tempo de resposta (t) diminui em 3,5 milissegundos para o uso de cada unidade do recurso computacional (x).",
      C: "o tempo de resposta (t) da aplicação e o uso do recurso computacional (x) têm correlação inversamente proporcional.",
      D: "o tempo de resposta (t) mínimo da aplicação é de 140 milissegundos e acontece quando não há uso do recurso computacional (x).",
    },
    answer: "D",
    confidence: "alta",
    reasoning: "O gabarito preliminar do Inep marca B, mas o texto impresso não sustenta essa letra. O modelo é t = 140 + 3,5x: com β₁ = 3,5 positivo, t aumenta 3,5 ms por unidade de x, e B diz que diminui. Pela resolução do Caderno, a resposta é D: com x ≥ 0, o menor t do modelo é o intercepto, 140 ms, em x = 0. r = 0,82 indica correlação positiva forte, o que derruba A e C. A divergência fica registrada até o gabarito definitivo.",
  },
  {
    number: 38,
    part: "especifico",
    area: "Interação humano-computador",
    topic: "Técnicas de UX e componentes",
    blocks: [
      { kind: "paragraph", text: "Uma equipe de design de interfaces utilizou quatro técnicas para realizar os levantamentos de requisitos de interface de usuário (UI) no desenvolvimento de uma nova versão de um sistema corporativo. O processamento dessas técnicas gerou os seguintes diagnósticos com base na experiência do usuário (UX) na versão legado deste sistema." },
      { kind: "list", items: [
        "*System Analytic* (Métrica de Fluxo) - a análise dos *logs* de cliques indicou que 72% dos usuários iniciam uma tarefa complexa, mas retornam repetidamente à página inicial utilizando o botão “Voltar” do navegador, em vez de utilizar os menus do próprio sistema.",
        "*Survey* (Pesquisa Ativa) - questionários qualitativos aplicados aos operadores registraram a seguinte reclamação recorrente: “O sistema obriga a digitação de um código em uma caixa de texto, mas a interface impede que eu saiba se digitei o código corretamente ou se errei algum caractere”.",
        "*Eye Tracking* (Rastreamento Ocular) - os mapas de fixação ocular e trajetórias visuais mostraram que, na etapa de agendamento, os usuários passam longos segundos tentando identificar onde selecionar o ano corrente no componente de calendário (*datepicker*).",
        "*A/B Testing* (Teste de Microinterações) - o teste avaliou duas variantes para o encerramento do processo: a versão A (um link textual escrito “Confirmar Registro”) obteve 30% de engajamento, enquanto a versão B (um botão volumoso com efeito visual de relevo e rótulo “Finalizar e Salvar”) alcançou 88% de cliques para a execução imediata da rotina.",
      ] },
    ],
    stem: "Considerando a situação hipotética apresentada, assinale a opção que realiza a análise correta da relação entre as técnicas de levantamento de requisitos de UI e a natureza dos componentes de interface avaliados.",
    options: {
      A: "As técnicas de *System Analytic* e *A/B Testing* detectaram problemas de usabilidade localizados em componentes de navegação, o *Survey* mapeou falhas em componentes de ação e o *Eye Tracking* validou o desempenho de componentes informativos.",
      B: "As técnicas de *Eye Tracking* e *Survey* detectaram problemas de usabilidade localizados em componentes informativos, o *System Analytic* mapeou falhas em componentes de ação e o *A/B Testing* validou o desempenho de componentes de entrada de dados (*inputs*).",
      C: "As técnicas de *Survey* e *Eye Tracking* detectaram problemas de usabilidade localizados em componentes de entrada de dados (*inputs*), o *System Analytic* mapeou falhas em componentes de navegação e o *A/B Testing* validou o desempenho de componentes de ação.",
      D: "As técnicas de *System Analytic* e *Eye Tracking* detectaram problemas de usabilidade localizados em componentes de ação, o *A/B Testing* mapeou falhas em componentes de entrada de dados (*inputs*) e o *Survey* validou o desempenho de componentes de navegação.",
    },
    answer: "C",
    confidence: "alta",
    reasoning: "A caixa de texto do código (Survey) e o seletor de data (Eye Tracking) são componentes de entrada. Voltar à página inicial em vez de usar os menus (System Analytic) é problema de navegação, e o botão “Finalizar e Salvar” (A/B) é componente de ação.",
  },
  {
    number: 39,
    part: "especifico",
    area: "Compiladores",
    topic: "Gramática e árvore de derivação",
    blocks: [
      { kind: "paragraph", text: "Uma equipe de desenvolvimento está implementando um analisador sintático para uma linguagem de programação simples. Nesse cenário, a gramática e a árvore de derivação são as apresentadas a seguir." },
      { kind: "label", text: "Gramática" },
      { kind: "code", text: `DECLARACAO → TIPO LISTAVAR
TIPO → INT | FLOAT
LISTAVAR → id | id , LISTAVAR` },
      { kind: "label", text: "Árvore de derivação" },
      { kind: "figure", src: "enade-2026/q39-arvore.svg", alt: "Árvore de derivação: DECLARACAO tem os filhos TIPO e LISTAVAR. TIPO deriva FLOAT. O primeiro LISTAVAR deriva id, vírgula e LISTAVAR; esse deriva id, vírgula e LISTAVAR; o último LISTAVAR deriva apenas id.", width: 640, height: 360 },
    ],
    stem: "Considerando a gramática e a árvore de derivação apresentadas, qual declaração de variável será reconhecida pelo analisador sintático?",
    options: { A: "INT x, y", B: "INT x, y, z", C: "FLOAT x, y", D: "FLOAT x, y, z" },
    answer: "D",
    confidence: "alta",
    reasoning: "A árvore escolhe FLOAT em TIPO e aplica LISTAVAR → id , LISTAVAR duas vezes antes de LISTAVAR → id: são três identificadores. A sentença é FLOAT id, id, id, como FLOAT x, y, z.",
  },
  {
    number: 40,
    part: "especifico",
    area: "Segurança",
    topic: "Cifra de Vigenère",
    blocks: [
      { kind: "paragraph", text: "Uma equipe está avaliando o comportamento de duas operações de um módulo de comunicação segura baseado na cifra de Vigenère. Para isso, foram implementadas as funções a seguir, que recebem um caractere e uma chave como entrada." },
      { kind: "code", text: `char processarA(char letra, char chave) {
    return ((letra - 'A') + (chave - 'A')) % 26 + 'A';
}
char processarB(char letra, char chave) {
    return ((letra - 'A') - (chave - 'A') + 26) % 26 + 'A';
}` },
      { kind: "paragraph", text: "Além disso, a execução do trecho de código é a seguinte:" },
      { kind: "code", text: `c1 = 'G';
c2 = processarA(c1, 'E');
c3 = processarB(c2, 'E');` },
    ],
    stem: "Com base nas informações apresentadas, após a execução do trecho do código, o valor armazenado em c3 será",
    options: { A: "'C'.", B: "'G'.", C: "'K'.", D: "'O'." },
    answer: "B",
    confidence: "alta",
    reasoning: "processarA cifra: G (6) + E (4) = 10, que é K. processarB decifra com a mesma chave: K (10) − E (4) = 6, que é G. Uma função desfaz a outra, e c3 volta a ser 'G'.",
  },
  {
    number: 41,
    part: "especifico",
    area: "Inteligência artificial",
    topic: "Viés em modelo de crédito",
    blocks: [
      { kind: "paragraph", text: "Durante a validação de um modelo de inteligência artificial (IA) desenvolvido por uma instituição financeira para a concessão de crédito habitacional, a equipe técnica responsável por essa atividade descobriu que o sistema rejeitava, de modo recorrente, os pedidos de moradores de regiões periféricas, mesmo quando estes tinham renda e *score* financeiro equivalentes aos de moradores de áreas nobres. Para corrigir o problema, os cientistas de dados incluíram, na base de dados dessa IA, registros de crédito dessas regiões periféricas que não foram utilizados no treinamento original do modelo e, complementarmente, utilizaram algoritmos para gerar perfis simulados de bons pagadores baseados nas características daquela população. Após o retreinamento com esse novo conjunto de dados expandido, o modelo passou a conceder o crédito, de forma justa e equilibrada, para todas as regiões." },
    ],
    stem: "Considerando-se o problema apresentado pela IA e a solução adotada na situação hipotética descrita, é possível concluir que ocorreu",
    options: {
      A: "uma falha no algoritmo de busca gulosa, que escolheu o caminho mais longo para processar as propostas daquela região.",
      B: "um erro de representação de conhecimento, pois os dados da região foram salvos em uma ontologia com regras lógicas invertidas.",
      C: "um erro de aprendizado não supervisionado, causado pela escolha de um algoritmo que foi incapaz de classificar os clientes que tinham renda alta.",
      D: "um problema de viés, causado pelo uso de um histórico de dados de treinamento que já refletia o preconceito e a falta de investimentos passados na região.",
    },
    answer: "D",
    confidence: "alta",
    reasoning: "O modelo reproduzia a sub-representação e a discriminação dos dados históricos (viés). Por isso a correção foi nos dados: mais registros da região e perfis sintéticos para equilibrar o treino.",
  },
  {
    number: 42,
    part: "especifico",
    area: "Banco de dados",
    topic: "SQL do desmatamento na Amazônia",
    blocks: [
      { kind: "paragraph", text: "De acordo com o Instituto Brasileiro de Geografia e Estatística (IBGE), a Amazônia Legal corresponde a uma área de atuação da Superintendência de Desenvolvimento da Amazônia (Sudam) e compreende 773 municípios, distribuídos em nove estados de três regiões brasileiras: Norte, Nordeste e Centro-Oeste. Os dados de área desmatada acumulada, nos anos de 2023, 2024 e 2025, estão armazenados nas tabelas `regiao`, `estado` e `desmatamento_acumulado_estados`." },
      { kind: "table", title: "regiao", header: ["id_regiao [PK] integer", "nome_regiao character varying (20)"], rows: [
        ["1", "Norte"], ["2", "Nordeste"], ["3", "Centro-Oeste"], ["4", "Sudeste"], ["5", "Sul"],
      ] },
      { kind: "table", title: "estado", header: ["sigla [PK] character", "nome_estado character varying (50)", "area_geografica_km2 numeric (10,2)", "id_regiao [FK] integer"], rows: [
        ["AC", "Acre", "164 124.00", "1"],
        ["AM", "Amazonas", "1 559 167.00", "1"],
        ["AP", "Amapá", "142 470.00", "1"],
        ["MA", "Maranhão", "329 646.00", "2"],
        ["MT", "Mato Grosso", "903 207.00", "3"],
        ["PA", "Pará", "1 245 870.00", "1"],
        ["RO", "Rondônia", "237 765.00", "1"],
        ["RR", "Roraima", "223 644.00", "1"],
        ["TO", "Tocantins", "277 466.00", "1"],
      ] },
      { kind: "table", title: "desmatamento_acumulado_estados", header: ["sigla [PK] [FK] character", "ano [PK] integer", "area_desmatada_km2 numeric (10,2)"], rows: [
        ["AC", "2025", "324.00"], ["AM", "2025", "979.00"], ["AP", "2025", "17.00"],
        ["MA", "2025", "210.00"], ["MT", "2025", "1 593.00"], ["PA", "2025", "2 064.00"],
        ["RO", "2025", "229.00"], ["RR", "2025", "285.00"], ["TO", "2025", "30.00"],
        ["AC", "2024", "449.00"], ["AM", "2024", "1 223.00"], ["AP", "2024", "27.00"],
        ["MA", "2024", "307.00"], ["MT", "2024", "1 257.00"], ["PA", "2024", "2 395.00"],
        ["RO", "2024", "360.00"], ["RR", "2024", "468.00"], ["TO", "2023", "32.00"],
        ["AC", "2023", "601.00"], ["AM", "2023", "1 610.00"], ["AP", "2023", "17.00"],
        ["MA", "2023", "306.00"], ["MT", "2023", "2 048.00"], ["PA", "2023", "3 299.00"],
        ["RO", "2023", "867.00"], ["RR", "2023", "284.00"], ["TO", "2023", "32.00"],
      ] },
      { kind: "paragraph", text: "Para analisar os dados relacionados à soma da área desmatada acumulada, em km², considerando-se os três anos disponíveis por região geográfica brasileira, foi executada uma consulta SQL, que mostrou os seguintes dados." },
      { kind: "table", header: ["Região character varying (20)", "Total Desmatado (km²) numeric"], rows: [
        ["Norte", "15 592.00"], ["Centro-Oeste", "4 898.00"], ["Nordeste", "823.00"],
      ] },
    ],
    stem: "Com base nas informações apresentadas, qual foi a consulta executada em SQL?",
    optionsAsCode: true,
    options: {
      A: `SELECT
    r.nome_regiao AS "Região",
    SUM(dae.area_desmatada_km2) AS "Total Desmatado (km²)"
FROM desmatamento_acumulado_estados dae
JOIN estado e ON dae.sigla = e.sigla
JOIN regiao r ON e.id_regiao = r.id_regiao
GROUP BY r.nome_regiao
ORDER BY "Total Desmatado (km²)" DESC`,
      B: `SELECT
    r.nome_regiao AS "Região",
    SUM(dae.area_desmatada_km2) AS "Total Desmatado (km²)"
FROM desmatamento_acumulado_estados dae
JOIN estado e ON dae.sigla = e.sigla
JOIN regiao r ON e.id_regiao = r.id_regiao
WHERE r.nome_regiao in ('Norte','Nordeste')
GROUP BY r.nome_regiao
ORDER BY "Total Desmatado (km²)" DESC;`,
      C: `SELECT
    r.nome_regiao AS "Região",
    SUM(dae.area_desmatada_km2) AS "Total Desmatado (km²)"
FROM desmatamento_acumulado_estados dae
JOIN estado e ON dae.sigla = e.sigla
JOIN regiao r ON e.id_regiao = r.id_regiao
WHERE ano > 2023 and ano < 2025
GROUP BY r.nome_regiao
ORDER BY "Total Desmatado (km²)" DESC;`,
      D: `SELECT
    r.nome_regiao AS "Região",
    SUM(dae.area_desmatada_km2) AS "Total Desmatado (km²)"
FROM desmatamento_acumulado_estados dae
JOIN estado e ON dae.sigla = e.sigla
JOIN regiao r ON e.id_regiao = r.id_regiao
GROUP BY r.nome_regiao
HAVING SUM(dae.area_desmatada_km2) > 1000.00
ORDER BY "Total Desmatado (km²)" DESC;`,
    },
    answer: "A",
    confidence: "alta",
    reasoning: "Somando todos os anos: Norte 3 928 + 4 954 + 6 710 = 15 592; Mato Grosso 1 593 + 1 257 + 2 048 = 4 898; Maranhão 210 + 307 + 306 = 823. É a consulta sem filtro. B tiraria o Centro-Oeste, C ficaria só com 2024 e D cortaria o Nordeste (823 < 1 000). Na tabela impressa, a linha de TO depois de RR/2024 aparece como 2023; pela chave (sigla, ano) e pelo total, deve ser 2024.",
  },
  {
    number: 43,
    part: "especifico",
    area: "Programação",
    topic: "Web scraping com BeautifulSoup",
    blocks: [
      { kind: "paragraph", text: "Uma empresa de um grande *e-commerce* de eletrônicos deseja implementar uma estratégia de inteligência competitiva para subsidiar a tomada de decisões logísticas. O plano consiste em capturar informações de nome e prazo de entrega das empresas concorrentes em suas próprias páginas *web* para alimentar o sistema da empresa. Durante a fase de desenvolvimento, o analista de dados da empresa isolou o seguinte trecho do código HTML da página *web* alvo." },
      { kind: "code", text: `<div id="container-principal">
    <div class="banner-publicidade" data-id-anuncio="991">
        <a href="https://loja.xyz/promocao">
        Clique aqui e compre um Notebook
        </a>
    </div>
    <div id="container-prazos" data-regiao="sudeste">
        <div class="card-frete">
            <span class="nome-empresa">Logistica Alfa</span>
            <span class="dias-entrega" data-dias="3">
            Entrega em 3 dias
            </span>
        </div>
        <div class="card-frete">
            <span class="nome-empresa">Express Beta</span>
            <span class="dias-entrega" data-dias="5">
            Entrega em 5 dias
            </span>
        </div>
    </div>
    <div class="paginacao-rodape" data-pagina-atual="1">
        <a class="botao-proximo" href="https://site.xyz/lista?page=2">
        Próxima
        </a>
    </div>
</div>` },
    ],
    stem: "Considerando o contexto e os trechos de código descritos, assinale a opção que apresenta o código em Python que executa a atividade de *web scraping* desejada.",
    optionsAsCode: true,
    options: {
      A: `from bs4 import BeautifulSoup
import sqlite3
for bloco in BeautifulSoup(html_bruto,
'html.parser').find_all('div', class_='card-frete'):
    empresa = bloco.find('span', class_='nome-empresa').text
    prazo = int(bloco.find('span', class_='dias-entrega')['data-dias'])
    sqlite3.connect('bd.db').cursor().execute("INSERT INTO
tabela_1 VALUES (?, ?)", (empresa, prazo))`,
      B: `from bs4 import BeautifulSoup
import sqlite3
for bloco in BeautifulSoup(html_bruto,
'html.parser').find_all('div', id='container-principal'):
    id_bloco = bloco['id']
    tamanho = len(str(bloco))
    sqlite3.connect('bd.db').cursor().execute("INSERT INTO
tabela_2 VALUES (?, ?)", (id_bloco, tamanho))`,
      C: `from bs4 import BeautifulSoup
import sqlite3
for bloco in BeautifulSoup(html_bruto,
'html.parser').find_all('div', class_='paginacao-rodape'):
    pagina = int(bloco['data-pagina-atual'])
    proximo = bloco.find('a', class_='botao-proximo')['href']
    sqlite3.connect('bd.db').cursor().execute("INSERT INTO
tabela_3 VALUES (?, ?)", (pagina, proximo))`,
      D: `from bs4 import BeautifulSoup
import sqlite3
for bloco in BeautifulSoup(html_bruto,
'html.parser').find_all('div', id='container-prazos'):
    regiao = bloco['data-regiao']
    total_cards = len(bloco.find_all('div', class_='card-frete'))
    sqlite3.connect('bd.db').cursor().execute("INSERT INTO
tabela_4 VALUES (?, ?)", (regiao, total_cards))`,
    },
    answer: "A",
    confidence: "alta",
    reasoning: "O pedido é nome e prazo de cada concorrente. Só A percorre cada card-frete e extrai nome-empresa e data-dias. As outras guardam tamanho do bloco, paginação ou contagem de cartões.",
  },
  {
    number: 44,
    part: "especifico",
    area: "Arquitetura de computadores",
    topic: "Tempo médio de acesso (AMAT)",
    blocks: [
      { kind: "paragraph", text: "Em sistemas computacionais de alto desempenho, o tempo médio de acesso à memória (Amat – *Average Memory Access Time*) é um parâmetro crítico que determina a eficiência do processamento. Em um processador com uma *cache* de nível 1 (L1) e uma memória principal, o tempo de acesso à *cache* L1 é de 2 ciclos de *clock*, enquanto o tempo de acesso à memória principal é de 100 ciclos de *clock*. Nesse contexto, em uma bateria de testes de carga de trabalho, observou-se que o sistema atingiu uma taxa de acerto (*hit rate*) na *cache* L1 de 95%." },
    ],
    stem: "Com base na situação hipotética apresentada e no desempenho do sistema, qual o valor do Amat em ciclos de *clock* e a interpretação correta desse valor?",
    options: {
      A: "7 ciclos e resulta do cálculo da média ponderada entre os tempos de acesso com acerto e com falha na *cache* L1.",
      B: "51 ciclos e resulta do cálculo da média aritmética da latência entre os tempos de acesso com acerto e com falha na *cache* L1.",
      C: "100 ciclos e resulta do valor direto do tempo de falha no acesso à *cache* L1, desprezando o tempo de acerto por seu reduzido valor.",
      D: "102 ciclos e resulta do cálculo da soma dos tempos de acesso com acerto e com falha na *cache* L1.",
    },
    answer: "A",
    confidence: "alta",
    reasoning: "Amat = tempo de acerto + taxa de falha × penalidade = 2 + 0,05 × 100 = 7 ciclos. É o mesmo que ponderar 95% dos acessos com 2 ciclos e 5% com 102 ciclos (0,95 × 2 + 0,05 × 102 = 7).",
  },
  {
    number: 45,
    part: "especifico",
    area: "Sociedade e ética",
    topic: "Snowden e metadados",
    blocks: [
      { kind: "paragraph", text: "Em 2013, Edward Snowden, então prestador de serviços da Agência de Segurança Nacional dos EUA (NSA), revelou a existência de um programa confidencial de monitoramento em massa. A agência coletava dados de comunicações de milhões de pessoas ao redor do mundo, incluindo e-mails e chamadas de voz e vídeo. Para isso, a NSA utilizava diferentes mecanismos de interceptação, exploração técnica e análise de dados para monitorar comunicações e inferir perfis de indivíduos. O caso ficou conhecido como o dilema entre privacidade e segurança. Em sua defesa, o governo norte-americano argumentou que a coleta se referia apenas a metadados das chamadas, e não ao conteúdo das conversas. Os metadados funcionam como o “envelope” de uma comunicação, mas registram informações detalhadas de cada contato: origem, destino, duração, data, localização e dispositivo utilizado em escala massiva e contínua." },
      { kind: "source", text: "SANTORO, F. M.; COSTA, R. M. E. M. da. Ética profissional em computação. *In*: MACIEL, C.; VITERBO, J. (Org.). **Computação e sociedade**: a profissão. Cuiabá: EdUFMT, 2020 (adaptado)." },
    ],
    stem: "Considerando-se o caso apresentado e a privacidade no uso de dados, é possível concluir que a coleta massiva de metadados",
    options: {
      A: "dilui a exposição de cada indivíduo, evitando o impacto sobre a privacidade pessoal.",
      B: "causa dano à privacidade, mesmo sendo legalmente amparada em defesa da segurança nacional.",
      C: "representa intrusão menor, pois, ao limitar-se ao “envelope” da comunicação, a privacidade não é violada.",
      D: "compromete a privacidade, ao permitir inferir relações, ainda que não se acesse o conteúdo das comunicações.",
    },
    answer: "D",
    confidence: "media",
    reasoning: "O texto destaca que os metadados, em escala massiva, permitem “inferir perfis de indivíduos”: quem fala com quem, onde e quando. B também fala em dano, mas afirma um amparo legal que o texto não estabelece; a leitura mais fiel ao texto é D.",
  },
];
