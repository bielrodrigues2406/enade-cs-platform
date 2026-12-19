import type { PoolQuestion } from "./answer-key-2026.types";

// Componente específico: questões 26 a 35 do 3101 e 36 a 45 do 3105.
// Transcrito das fotos do caderno; respostas e justificativas são
// resolução nossa, escrita com IA.

export const EXTRA_SPECIFIC_3105: PoolQuestion[] = [
  {
    id: "ce-listas",
    area: "Algoritmos",
    topic: "Listas, pilhas e filas",
    blocks: [
      { kind: "paragraph", text: "As operações mais frequentes em filas e pilhas (casos particulares de listas) são a busca, a inclusão e a remoção de um determinado elemento. Tais operações podem ser consideradas básicas e, por essa razão, é necessário que os algoritmos que as implementem sejam eficientes." },
      { kind: "source", text: "SZWARCFITER, J. L.; MARKENZON, L. **Estruturas de dados e seus algoritmos**. 3. ed. Rio de Janeiro: LTC, 2010 (adaptado)." },
    ],
    stem: "Considerando o texto apresentado, assinale a opção correta em relação às características das listas.",
    options: {
      A: "Em uma lista linear, os algoritmos de inclusão e remoção têm complexidade de tempo O(n) no pior caso.",
      B: "Em uma pilha, os algoritmos de inserção e remoção têm complexidade de tempo O(n log n) no melhor caso.",
      C: "Uma lista é denominada pilha quando as inserções são realizadas em um extremo e as remoções no outro extremo.",
      D: "Uma lista é chamada de fila quando as inserções e as remoções são realizadas somente em um dos seus extremos.",
    },
    answer: "A",
    confidence: "alta",
    reasoning: "Numa lista linear, incluir ou remover em posição qualquer exige localizar o elemento ou deslocar os demais: O(n) no pior caso. Pilha tem inserção e remoção O(1) (B). C e D trocam as definições: inserir num extremo e remover no outro é fila; tudo no mesmo extremo é pilha.",
  },
  {
    id: "ce-huffman",
    area: "Computação gráfica",
    topic: "Codificação de Huffman",
    blocks: [
      { kind: "paragraph", text: "Um algoritmo de compressão tem por objetivo fazer com que haja uma representação Ac para determinado dado de entrada A que requeira menos *bits*. Além disso, espera-se que, por meio de um algoritmo que opere sobre Ac, seja obtida uma reconstrução B o mais próxima possível de A." },
      { kind: "source", text: "CONCI, A.; AZEVEDO, E.; LETA, F. R. **Computação Gráfica**. Rio de Janeiro: Elsevier, 2008 (adaptado)." },
    ],
    stem: "Em relação à compressão de imagens por codificação de Huffman, a técnica",
    options: {
      A: "pressupõe o conhecimento prévio das probabilidades dos símbolos.",
      B: "pode ocasionar perda de dados na reconstrução da sua forma original.",
      C: "caracteriza-se por ter um número fixo de símbolos de codificação por símbolo-fonte.",
      D: "é composta de três etapas: redução dos símbolos, codificação dos símbolos reduzidos e mapeamento dos símbolos em *pixels*.",
    },
    answer: "A",
    confidence: "alta",
    reasoning: "O Huffman estático, presumido no item, constrói a árvore juntando os símbolos menos prováveis. A construção usa frequências ou probabilidades conhecidas antes da codificação. O código é sem perdas e tem comprimento variável. Na variante adaptativa, as frequências são atualizadas durante o processamento.",
  },
  {
    id: "ce-ddl",
    area: "Banco de dados",
    topic: "Restrições de integridade em SQL DDL",
    blocks: [
      { kind: "paragraph", text: "O seguinte *script* de modelagem física escrito em SQL DDL foi utilizado no desenvolvimento de um sistema simplificado de vendas e logística." },
      { kind: "code", text: `CREATE TABLE tb_estados (
    uf_estado CHAR(2) PRIMARY KEY,
    tx_nome_estado VARCHAR(50) NOT NULL UNIQUE
);
CREATE TABLE tb_clientes (
    id_cliente INT PRIMARY KEY,
    tx_nome VARCHAR(100) NOT NULL,
    tx_cpf CHAR(11) UNIQUE,
    tx_email VARCHAR(150) UNIQUE,
    uf_estado CHAR(2) NOT NULL,
    CONSTRAINT fk_clientes_estados
        FOREIGN KEY (uf_estado) REFERENCES tb_estados(uf_estado)
);
CREATE TABLE tb_produtos (
    id_produto INT PRIMARY KEY,
    tx_nome_produto VARCHAR(100) NOT NULL,
    tx_categoria_produto VARCHAR(50) NOT NULL,
    nb_preco DECIMAL(10, 2) NOT NULL,
    CONSTRAINT chk_preco_positivo
        CHECK (nb_preco > 0)
);
CREATE TABLE tb_pedidos (
    id_pedido INT PRIMARY KEY,
    dt_data_pedido TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    tx_status_pedido VARCHAR(20) NOT NULL,
    id_cliente INT NOT NULL,
    id_produto INT NOT NULL,
    CONSTRAINT fk_pedidos_clientes
        FOREIGN KEY (id_cliente) REFERENCES tb_clientes(id_cliente),
    CONSTRAINT fk_pedidos_produtos
        FOREIGN KEY (id_produto) REFERENCES tb_produtos(id_produto),
    CONSTRAINT chk_status_valido
        CHECK (tx_status_pedido IN ('Pendente', 'Pago', 'Cancelado'))
);` },
    ],
    stem: "Ao analisar a modelagem física, no que se refere às restrições de integridade mapeadas no *script* DDL das tabelas do sistema, é correto afirmar que",
    options: {
      A: "a restrição `chk_preco_positivo` na tabela `tb_produtos` configura um vínculo de integridade referencial (chave primária), o que permite a atribuição de apenas valores positivos para o campo `nb_preco`.",
      B: "a integridade de domínio configurada na tabela `tb_pedidos` permite que um administrador insira um novo registro contendo o termo “Extraviado” na coluna `tx_status_pedido`, caso o identificador do produto mapeado seja nulo.",
      C: "o campo `tx_cpf` na tabela `tb_clientes` tem integridade de entidade ativa, o que significa que o sistema operacional do banco de dados impedirá, de forma automática, a inclusão de múltiplos registros com valor nulo (NULL) para essa coluna.",
      D: "a tentativa de inserir um registro na tabela `tb_clientes` contendo uma sigla de estado que não esteja previamente cadastrada na tabela `tb_estados` será imediatamente bloqueada pelo SGBD por violar a integridade referencial por meio da restrição `fk_clientes_estados`.",
    },
    answer: "D",
    confidence: "alta",
    reasoning: "`fk_clientes_estados` exige que a sigla informada exista em `tb_estados`. O SGBD recusa a inserção se ela estiver ausente. O preço e o status são validados por `CHECK`, e `id_produto` tem `NOT NULL`. Já `tx_cpf` tem `UNIQUE` e admite `NULL`; o tratamento de múltiplos nulos nessa restrição depende do SGBD.",
  },
  {
    id: "ce-semaforo",
    area: "Arquitetura de computadores",
    topic: "Semáforo e soma de produtos",
    blocks: [
      { kind: "paragraph", text: "No cruzamento entre as ruas A e B, será implantado um sistema automático de controle semafórico, conforme ilustrado na figura a seguir." },
      { kind: "label", text: "Cruzamento ruas A e B" },
      { kind: "paragraph", text: "Na figura do caderno, os semáforos 1 controlam a rua A e os semáforos 2 controlam a rua B." },
      { kind: "paragraph", text: "O sistema deve operar da seguinte forma: se houver veículos apenas na rua B, os semáforos 2 deverão permanecer verdes; se houver veículos apenas na rua A, os semáforos 1 deverão permanecer verdes; e, caso haja veículos simultaneamente nas duas vias, os semáforos 1 deverão permanecer verdes, uma vez que a rua A tem preferência." },
      { kind: "paragraph", text: "A tabela-verdade para as saídas V1 e V2, que representam o sinal verde dos semáforos 1 e 2, respectivamente, é apresentada a seguir." },
      { kind: "table", header: ["A", "B", "V1", "V2"], rows: [
        ["0", "0", "0", "0"],
        ["0", "1", "0", "1"],
        ["1", "0", "1", "0"],
        ["1", "1", "1", "0"],
      ] },
    ],
    stem: "Com base na tabela-verdade e nas informações apresentadas, e utilizando a forma canônica da Soma de Produtos, assinale a opção que apresenta corretamente as expressões booleanas correspondentes às saídas V1 e V2, bem como seus respectivos circuitos lógicos combinatórios.",
    options: {
      A: "V1 = (A · B′) + (A · B) e V2 = A′ · B, implementadas por duas portas OR para V1, com saídas conectadas a uma porta AND, e uma porta OR para V2, ambas utilizando as entradas complementadas quando necessário.",
      B: "V1 = (A · B′) + (A · B) e V2 = A′ · B, implementadas por duas portas AND para V1, com saídas conectadas a uma porta OR, e uma porta AND para V2, ambas utilizando as entradas complementadas quando necessário.",
      C: "V1 = (A′ · B) + (A · B) e V2 = A · B′, implementadas por duas portas AND para V1, com saídas conectadas a uma porta OR, e uma porta AND para V2, ambas utilizando as entradas complementadas quando necessário.",
      D: "V1 = A′ · B′ e V2 = (A′ · B) + (A · B), implementadas por uma porta AND para V1 e duas portas AND para V2, com saídas conectadas a uma porta OR, ambas utilizando as entradas complementadas quando necessário.",
    },
    answer: "B",
    confidence: "alta",
    reasoning: "V1 vale 1 nas linhas 10 e 11, que dão os mintermos A·B′ e A·B; V2 vale 1 só na linha 01, o mintermo A′·B. Na soma de produtos, cada mintermo é uma porta AND e a soma é uma porta OR. A tem as expressões certas, mas inverte as portas.",
  },
  {
    id: "ce-solid",
    area: "Engenharia de software",
    topic: "Princípio SOLID na classe Pedido",
    blocks: [
      { kind: "paragraph", text: "Os princípios SOLID constituem um conjunto de cinco princípios de design de software aplicados à programação orientada a objetos, cujo objetivo é promover o desenvolvimento de sistemas mais robustos, flexíveis e de fácil manutenção. A adoção desses princípios contribui para a melhoria da qualidade do código-fonte, favorecendo sua legibilidade, reutilização, extensibilidade e testabilidade. Além disso, a aplicação do SOLID reduz o acoplamento entre os componentes do sistema e aumenta a coesão das classes, facilitando a evolução e a manutenção do software ao longo de seu ciclo de vida." },
      { kind: "code", title: "Classe Java Pedido", text: `public class Pedido {
  private int numero;
  private double valor;
  public Pedido(int numero, double valor) {
    this.numero = numero;
    this.valor = valor;
  }
  public int getNumero() {
    return numero;
  }
  public double getValor() {
    return valor;
  }
}` },
    ],
    stem: "Com base nas informações apresentadas, assinale a opção que representa o princípio SOLID observado na classe Java Pedido.",
    options: {
      A: "Aberto/Fechado.",
      B: "Substituição de Liskov.",
      C: "Responsabilidade Única.",
      D: "Segregação de Interfaces.",
    },
    answer: "C",
    confidence: "alta",
    reasoning: "A classe só guarda e expõe os dados de um pedido; não calcula imposto, não salva em banco nem imprime: tem uma única responsabilidade. Não há herança (Liskov), interfaces (Segregação) nem ponto de extensão (Aberto/Fechado) no código.",
  },
  {
    id: "ce-riscos",
    area: "Engenharia de software",
    topic: "Identificação de riscos",
    blocks: [
      { kind: "paragraph", text: "No gerenciamento de projetos de software, os riscos são eventos que, preferencialmente, não deveriam ocorrer, pois podem ameaçar o projeto, o produto ou a própria organização. Para que esses eventos sejam evitados, o gerenciamento de riscos organiza-se em quatro estágios: identificação, análise, planejamento e monitoramento. A identificação de riscos é o primeiro estágio do processo de gerenciamento de riscos. Nesse contexto, uma *startup* que precisa desenvolver um sistema de gestão escolar está com uma equipe recém-formada e ainda não trabalhou em conjunto. Como o *framework* escolhido para a interface nunca havia sido utilizado pela empresa, antes de iniciar o desenvolvimento do software, a equipe se reuniu para começar o gerenciamento de riscos, adotando, como ponto de partida, um *checklist* com seis tipos de risco: estimativa, organizacional, pessoas, requisitos, tecnologia e ferramentas." },
    ],
    stem: "No estágio de identificação de riscos desse projeto hipotético, a abordagem coerente com o gerenciamento de riscos proposto é",
    options: {
      A: "percorrer o *checklist* dos seis tipos de risco e fazer um *brainstorming* com a equipe para levantar os riscos possíveis.",
      B: "definir, para cada risco previsto, estratégias de prevenção e planos de contingência a serem acionados se o risco se concretizar.",
      C: "estimar a probabilidade de ocorrência e a gravidade de cada risco já levantado, a fim de priorizar os que merecem mais atenção.",
      D: "acompanhar periodicamente os riscos já registrados e revisá-los sempre que surgirem novas informações no decorrer do projeto.",
    },
    answer: "A",
    confidence: "alta",
    reasoning: "Identificar é levantar os riscos possíveis, e o checklist com brainstorming é a técnica clássica (Sommerville). As outras alternativas descrevem os estágios seguintes: planejamento (B), análise (C) e monitoramento (D).",
  },
  {
    id: "ce-llm-gpus",
    area: "Sistemas distribuídos",
    topic: "Balanceamento de inferência em GPUs",
    blocks: [
      { kind: "paragraph", text: "Uma empresa está implantando um serviço baseado em um LLM (*Large Language Model*) para atender a milhares de usuários simultaneamente. O modelo cabe integralmente na memória de uma GPU e pode ser replicado nos servidores disponíveis. Devido ao elevado custo computacional da inferência, o modelo é executado em um *cluster* composto de múltiplos servidores equipados com GPUs interconectadas por uma rede de alta velocidade. Durante os testes de carga, observou-se que, apesar de as respostas estarem corretas, algumas GPUs permaneciam ociosas enquanto outras atingiam níveis elevados de utilização, o que provocava um aumento severo no tempo médio de resposta (*latency*) das consultas." },
    ],
    stem: "Com base no cenário apresentado, a estratégia de balanceamento de carga de inferência que está alinhada às condições descritas é a",
    options: {
      A: "divisão das camadas do modelo entre diferentes GPUs e distribuição das requisições entre múltiplos conjuntos dessas GPUs, permitindo que diferentes instâncias do *pipeline* de inferência processem consultas simultaneamente.",
      B: "divisão das camadas do modelo entre diferentes GPUs, de modo que cada requisição percorra sucessivamente as GPUs responsáveis por partes distintas da rede neural, independentemente do número de requisições concorrentes.",
      C: "replicação integral do modelo em múltiplas GPUs e distribuição dinâmica das requisições entre elas de acordo com a carga observada em cada recurso, reduzindo a ocorrência de GPUs ociosas enquanto outras acumulam filas.",
      D: "replicação integral do modelo em múltiplas GPUs e encaminhamento das requisições para uma única GPU considerada principal, mantendo as demais disponíveis para absorver picos de demanda apenas quando a GPU principal atingir seu limite de utilização.",
    },
    answer: "C",
    confidence: "alta",
    reasoning: "Como o modelo cabe em cada GPU, réplicas completas atendem às requisições de forma independente. A distribuição dinâmica reduz o desequilíbrio entre filas sem exigir comunicação entre partições do modelo para cada requisição. A estratégia D mantém uma GPU principal e concentra nela a demanda até o limite.",
  },
  {
    id: "ce-mealy-moore",
    area: "Arquitetura de computadores",
    topic: "Máquinas de Mealy e de Moore",
    blocks: [
      { kind: "paragraph", text: "Em um projeto de sistema de controle para um elevador, o engenheiro responsável precisa optar entre as arquiteturas de Mealy e de Moore para implementar a lógica de acionamento dos botões de chamada." },
    ],
    stem: "A partir da situação hipotética apresentada e considerando que todo o sistema opere sincronizado por um *clock* central, assinale a opção correta acerca das características de funcionamento dessas duas máquinas.",
    options: {
      A: "Em uma Máquina de Mealy, a luz do botão de chamada pode piscar de forma indesejada se ocorrer um ruído elétrico rápido (*glitch*) no sinal do botão, mesmo sem que haja efetivamente uma mudança de estado.",
      B: "Em uma Máquina de Mealy, no que diz respeito à segurança, verifica-se vantagem diante das falhas de sensores, por ela ser menos suscetível aos efeitos de variações abruptas nos sinais de entrada recebidos pelo controlador.",
      C: "Em uma Máquina de Moore, o motor do elevador é acionado mais rapidamente do que em uma Máquina de Mealy, pois sua saída não depende de ser processada pela lógica das entradas, mas apenas do estado atual do sistema.",
      D: "Em uma Máquina de Moore, se o botão for pressionado entre dois pulsos de *clock*, sua luz irá acender imediatamente, antes da próxima borda de *clock*, sem necessidade de aguardar atualização adicional do estado do controlador.",
    },
    answer: "A",
    confidence: "alta",
    reasoning: "Na Mealy a saída depende do estado e da entrada atual, por lógica combinacional; um glitch na entrada chega à saída mesmo sem mudar o estado. Por isso ela é mais sensível a ruído (B errada). Na Moore a saída só muda com o estado, na borda do clock: ela reage depois (C e D erradas).",
  },
  {
    id: "ce-livraria-sql",
    area: "Banco de dados",
    topic: "SQL com subconsulta e HAVING",
    blocks: [
      { kind: "paragraph", text: "Uma livraria está cadastrando, em um Sistema Gerenciador de Banco de Dados (SGBD) relacional, os livros que vai expor em seu site. Em um determinado momento, as tabelas `livro`, `autor` e `livro_autor` contêm os seguintes registros." },
      { kind: "table", title: "Tabela livro", header: ["idlivro [PK] integer", "titulo character varying (60)", "ano integer", "preco numeric (10,2)"], rows: [
        ["1", "Dom Casmurro", "1899", "65.00"],
        ["2", "O Alienista", "1882", "40.00"],
        ["3", "Helena", "1876", "35.00"],
        ["4", "Laços de Família", "1960", "50.00"],
        ["5", "Água Viva", "1973", "60.00"],
        ["6", "SQL e Teoria Relacional", "2009", "70.00"],
        ["7", "Sistema de Banco de Dados", "2009", "90.00"],
        ["8", "Sistemas de Banco de Dados", "2015", "100.00"],
      ] },
      { kind: "table", title: "Tabela autor", header: ["idautor [PK] integer", "nome character varying (60)", "nacionalidade character varying (40)"], rows: [
        ["1", "Machado de Assis", "brasileira"],
        ["2", "Clarice Lispector", "brasileira"],
        ["3", "C. J. Date", "britânico"],
        ["4", "Abraham Silberschatz", "israelense"],
        ["5", "Henry F. Korth", "estadunidense"],
        ["6", "S. Sudarshan", "indiano"],
        ["7", "Ramez Elmasri", "egípcio"],
        ["8", "Shamkant B. Navathe", "indiano"],
      ] },
      { kind: "table", title: "Tabela livro_autor", header: ["idlivro [PK] integer", "idautor [PK] integer"], rows: [
        ["1", "1"], ["2", "1"], ["3", "1"], ["4", "2"], ["5", "2"], ["6", "3"],
        ["7", "4"], ["7", "5"], ["7", "6"], ["8", "7"], ["8", "8"],
      ] },
      { kind: "paragraph", text: "Uma cláusula SQL foi aplicada para exibir os títulos dos livros que foram escritos por somente um autor e que tenham preços maiores ou iguais à média de preços de todos os livros." },
    ],
    stem: "A partir das informações apresentadas, assinale a opção que representa essa cláusula SQL aplicada.",
    optionsAsCode: true,
    options: {
      A: `select li.titulo
from livro_autor la inner join livro li
        on la.idlivro = li.idlivro
where li.preco >= (select avg(li.preco) from livro li)
group by li.titulo
having sum(la.idautor) = 1`,
      B: `select li.titulo
from livro_autor la inner join livro li
        on la.idlivro = li.idlivro
group by li.titulo
having count(la.idautor) = 1`,
      C: `select li.titulo
from livro_autor la inner join livro li
        on la.idlivro = li.idlivro
where li.preco >= (select avg(li.preco) from livro li)
group by li.titulo`,
      D: `select li.titulo
from livro_autor la inner join livro li
        on la.idlivro = li.idlivro
where li.preco >= (select avg(li.preco) from livro li)
group by li.titulo
having count(la.idautor) = 1`,
    },
    answer: "D",
    confidence: "alta",
    reasoning: "São duas condições: preço ≥ média (WHERE com a subconsulta; a média é 63,75) e um único autor (HAVING count = 1 depois do GROUP BY). Resultado: Dom Casmurro e SQL e Teoria Relacional. A soma ids em vez de contar autores (e perderia o livro do autor 3), B não filtra o preço e C não filtra os autores.",
  },
  {
    id: "ce-ia-codigo",
    area: "Sociedade e ética",
    topic: "IA no desenvolvimento de software",
    blocks: [
      { kind: "paragraph", text: "Os sistemas de inteligência artificial (IA) vêm deixando de atuar apenas como ferramentas auxiliares e passando a participar do desenvolvimento de novas IAs, acelerando tarefas de programação, pesquisa e experimentação. Esse avanço pode ampliar a produtividade e gerar benefícios científicos e sociais, mas também cria dilemas sobre supervisão humana, responsabilidade, governança, segurança e controle, o que indica que o desenvolvimento da IA deve ser compreendido como processo sociotécnico, no qual capacidades computacionais, práticas de trabalho, decisões humanas e formas institucionais se influenciam mutuamente. O gráfico evidencia o impacto organizacional do avanço do uso de IA no desenvolvimento de software e apresenta aumento expressivo da quantidade de código produzido por colaboradores após a adoção de sistemas de IA." },
      { kind: "table", title: "Código contribuído por pessoa, por trimestre (em relação à média antes de 2025)", header: ["Trimestre", "Código por pessoa"], rows: [
        ["2024, T1 a T4", "cerca de 1×"],
        ["2025, T1", "1,2×"],
        ["2025, T2", "1,5×"],
        ["2025, T3", "1,9×"],
        ["2025, T4", "2,5×"],
        ["2026, T1", "5,8×"],
        ["2026, T2 (parcial)", "8,0×"],
      ] },
      { kind: "source", text: "Disponível em: https://www.anthropic.com/institute/. Acesso em: 26 jun. 2026 (adaptado). No caderno, os dados aparecem em gráfico de barras, com linhas tracejadas marcando lançamentos de novos modelos de IA; o T2 de 2026 é parcial, média dos dias observados até a coleta." },
      { kind: "paragraph", text: "Ao analisar o gráfico é possível relacioná-lo a temas centrais do campo de Computação e Sociedade, como coevolução sociotécnica, dilemas ético-tecnológicos, ética em computação e colaboração humano-máquina. Os dados evidenciam impactos do uso de sistemas de IA sobre a produtividade, os modos de trabalho, a distribuição de tarefas e as responsabilidades envolvidas no desenvolvimento de software." },
    ],
    stem: "Com base nas informações apresentadas, é correto afirmar que o aumento do código produzido por colaboradores, após a adoção de sistemas de IA,",
    options: {
      A: "relaciona-se à coevolução sociotécnica por demonstrar que a evolução técnica da IA ocorre de forma desarticulada das práticas de trabalho, das decisões humanas e das formas institucionais de organização.",
      B: "indica um potencial dilema ético-tecnológico associado à ampliação da delegação de tarefas à IA e à necessidade de preservar supervisão humana, responsabilidade e controle sobre o desenvolvimento de software.",
      C: "demonstra que o aumento de produtividade é suficiente para assegurar uma prática eticamente adequada em computação, reduzindo a relevância de preocupações com autoria, responsabilização e qualidade do software produzido.",
      D: "mostra que a colaboração humano-máquina consiste na substituição do trabalho humano pela IA, tornando secundário o papel dos desenvolvedores na interpretação e na validação do código, bem como na responsabilização por sua produção.",
    },
    answer: "B",
    confidence: "alta",
    reasoning: "O próprio texto liga o ganho de produtividade a dilemas de supervisão, responsabilidade e controle. A contradiz a definição de coevolução (técnica e práticas se influenciam), C diz que produtividade dispensa ética e D trata colaboração como substituição.",
  },
];
