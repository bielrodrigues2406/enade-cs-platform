const enade = [
  {
    "no": 9,
    "correct": 4,
    "page": 19,
    "stem": "Quando um computador é multiprogramado, ele geralmente tem múltiplos processos ou threads que competem pela CPU ao mesmo tempo. Essa situação ocorre sempre que dois ou mais processos estão simultaneamente no estado pronto. Se somente uma CPU se encontrar disponível, deverá ser feita uma escolha de qual processo executar em seguida. A parte do sistema operacional que faz a escolha é chamada de escalonador, e o algoritmo que ele usa é o algoritmo de escalonamento.\nTANENBAUM, A. S. Sistemas Operacionais Modernos.\n3. ed., São Paulo: Pearson, 2010 (adaptado).\nConsiderando que em ambientes diferentes são necessários algoritmos diferentes de escalonamento, garantindo assim que seja maximizado o uso de seus recursos, assinale a opção que apresenta um algoritmo de escalonamento seguido do tipo de ambiente no qual deva ser implementado.",
    "opts": [
      "Primeiro a chegar, último a sair (first in, last out - FILO); propício para sistemas de tempo real.",
      "Escalonamento por taxas monotônicas (rate monotonic scheduling - RMS); propício para sistemas em lote.",
      "Tarefa mais curta primeiro; propício para sistemas interativos.",
      "Escalonamento por chave circular (round-robin); propício para sistemas de tempo real.",
      "Escalonamento por prioridades; propício para sistemas interativos."
    ],
    "img": "provas/q9.webp"
  },
  {
    "no": 10,
    "correct": 1,
    "page": 19,
    "stem": "A biblioteca de coleções da linguagem Java disponibiliza implementações de propósito geral para estruturas de dados elementares, como listas, filas e pilhas. Considere as seguintes definições de classes que representam implementações de estruturas de dados disponíveis na biblioteca da linguagem:\n• Classe A: os objetos são organizados em uma ordem linear e podem ser inseridos somente no início ou no final dessa sequência;\n• Classe B: os objetos são organizados em uma ordem linear determinada por uma referência ao próximo objeto;\n• Classe C: os objetos são removidos na ordem oposta em que foram inseridos;\n• Classe D: os objetos são inseridos e removidos respeitando a seguinte regra: o elemento a ser removido é sempre aquele que foi inserido primeiro.\nNesse contexto, assinale a alternativa que representa, respectivamente, as estruturas de dados implementadas pelas classes A, B, C e D.",
    "opts": [
      "Lista circular, lista simplesmente ligada, pilha e fila.",
      "Deque, lista simplesmente ligada, pilha e fila.",
      "Lista duplamente ligada, lista simplesmente ligada, fila e pilha.",
      "Pilha, fila, deque e lista simplesmente encadeada.",
      "Deque, pilha, lista ligada e fila."
    ],
    "img": "provas/q10.webp"
  },
  {
    "no": 16,
    "correct": 1,
    "page": 25,
    "stem": "Em 1938, o matemático americano Claude Shannon notou o paralelismo entre a lógica proposicional e a lógica dos circuitos e percebeu que a álgebra booleana teria um papel importante na sistematização deste ramo da eletrônica. Cada um dos conetivos básicos da lógica são instâncias das operações básicas da álgebra booleana (“+”, “.” e ” ’ ”). Expressões booleanas combinando operações e variáveis podem ser usadas para representar circuitos combinacionais formados por portas lógicas.\nGERSTING, J. L. Mathematical Structures for Computer Science. New York: W. H. Freeman and Company, 2002.\nA figura a seguir apresenta as portas básicas.\nPorta “e” (and) Porta “ou” (or) Porta “não” (not)\nA partir das informações apresentadas, considere o circuito combinacional da figura a seguir.\nX¹\nX²\nX³\nQual das alternativas apresenta a expressão booleana correspondente?",
    "opts": [
      "(X3 . X2’) + X1’",
      "(X3 . (X2’) + (X1’))’",
      "((X3 . X2)’ + X1’)’",
      "(X3 . X2)’ + X1’",
      "((X3 . X2’)’ + X1’)’"
    ],
    "img": "provas/q16.webp"
  },
  {
    "no": 20,
    "correct": 0,
    "page": 29,
    "stem": "Observe o código abaixo escrito na linguagem C.\n1 #include <stdio.h> 2 #define TAM 10 3 int funcaol(int vetor[], int v){ 4\t\t int i; 5 for (i = 0; i < TAM; i++){ 6 \t\t\t if (vetor[i] == v)\n7\t\t\t\treturn i; 8 \t\t } 9 \t\t return -1; 10 } 11 int funcao2(int vetor[], int v, int i, int f){ 12\t\t int m = (i + f) / 2; 13\t\t if (v == vetor[m])\n14 \t\t\t return m; 15 \t\t if (i >= f)\n16 \t\t\t return -1; 17 \t\t if (v > vetor[m])\n18 \t\t\t return funcao2(vetor, v, m+l, f); 19 \t\t else 20 \t\t\t return funcao2(vetor, v, i, m-1); 21 } 22 int main(){ 23 int vetor[TAM] = {1, 3, 5, 7, 9, 11, 13, 15, 17, 19}; 24 printf(“%d - %d”, funcao1(vetor, 15), funcao2(vetor, 15, 0, TAM-1)); 25\t\t return 0; 26 } A respeito das funções implementadas, avalie as afirmações a seguir.\nI. O resultado da impressão na linha 24 é: 7 - 7.\nII. A função funcao1, no pior caso, é uma estratégia mais rápida do que a funcao2.\nIII. A função funcao2 implementa uma estratégia iterativa na concepção do algoritmo.\nÉ correto o que se afirma em",
    "opts": [
      "I, apenas.",
      "III, apenas.",
      "I e II, apenas.",
      "II e III, apenas.",
      "I, II e III."
    ],
    "img": "provas/q20.webp"
  },
  {
    "no": 27,
    "correct": 3,
    "page": 36,
    "stem": "A figura a seguir mostra o histograma de uma amostra composta de 20 000 servidores. O eixo x apresenta a quantidade de requisições simultâneas desses servidores. Por exemplo, o valor 168 indica que há 1 850 servidores com capacidade de atender 168 requisições simultâneas.\n2000 Média 171 1800 Desvio Padrão 10\n1600\n1400\n1200 Frequência 1000 800\n600\n400\n200\n0 122124127129132134137139141144146149151154156158161163166168171173175178180183185188190192195197200202205207209212214217219222224226229231234 Capacidade\nDisponível em: http://www.openintro.org. Acesso em: 05 set. 2021 (adaptado).\nÉ possível afirmar que ao conectarmo-nos a um servidor dessa amostra, ao acaso, há aproximadamente",
    "opts": [
      "34,13% de chance que sua capacidade esteja no intervalo [141, 201].",
      "34,13% de chance que sua capacidade esteja no intervalo [161, 181].",
      "76,68% de chance que sua capacidade esteja no intervalo [171, 191].",
      "95,44% de chance que sua capacidade esteja no intervalo [151, 191].",
      "99,74% de chance que sua capacidade esteja no intervalo [161, 181]."
    ],
    "img": "provas/q27.webp"
  },
  {
    "no": 32,
    "correct": 0,
    "page": 41,
    "stem": "Existe um grande número de implementações para algoritmos de ordenação. Um dos fatores a serem considerados, por exemplo, é o número máximo e médio de comparações que são necessárias para ordenar um vetor com n elementos. Diz-se também que um algoritmo de ordenação é estável se ele preserva a ordem de elementos que são iguais. Isto é, se tais elementos aparecem na sequência ordenada na mesma ordem em que estão na sequência inicial. Analise o algoritmo abaixo, onde A é um vetor e “i, j, lo e hi” são índices do vetor:\nalgoritmo ordena(A, lo, hi)\nse lo < hi então        p := particao(A, lo, hi)\n       ordena(A, lo, p - 1)\n       ordena(A, p + 1, hi)\nalgoritmo particao(A, lo, hi)\n    pivot := A[hi] i := lo repita para j := lo até hi        se A[j] < pivot entao        troca A[i] com A[j] i := i + 1     troca A[i] com A[hi] return i Com relação ao algoritmo apresentado, avalie as afirmações a seguir.\nI. O algoritmo precisa de um espaço adicional O(n) para a pilha de recursão.\nII. O algoritmo apresentado é um algoritmo de ordenação recursivo e estável.\nIII. O algoritmo precisa, em média, de O(n log n) comparações para ordenar n itens.\nIV. O uso do primeiro elemento do vetor como “pivot” é mais eficiente que usar o último.\nÉ correto apenas o que se afirma em",
    "opts": [
      "I e III.",
      "II e IV.",
      "III e IV.",
      "I, II e III.",
      "I, II e IV."
    ],
    "img": "provas/q32.webp"
  },
  {
    "no": 34,
    "correct": 2,
    "page": 43,
    "stem": "O algoritmo de Dijkstra para o problema do caminho mínimo em dígrafos com pesos utiliza uma fila de prioridades de vértices, na qual as prioridades são uma estimativa do custo final. A cada iteração, um vértice é retirado da fila, e os arcos que começam nesse vértice são analisados. Considere o seguinte grafo, no qual deseja-se conhecer o custo de um caminho mínimo para cada vértice, a partir do vértice D. Considere que -1 representa um custo “infinito”, ou seja, nenhum caminho até o vértice foi até o momento descoberto.\nC A 2 8\n5 B 5 9 1\nD E 5\n1 3 1\nF G 1 Com base nas informações e no grafo apresentados, assinale a alternativa que representa a estimativa de custo após duas iterações do algoritmo.",
    "opts": [
      "A: 5 B: 6 C: 10 D: 0 E: 4 F: 1 G: -1",
      "A: 5 B: 9 C: -1 D: 0 E: 5 F: 1 G: -1",
      "A: 5 B: 9 C: -1 D: 0 E: 4 F: 1 G: 2",
      "A: 5 B: 7 C: 8 D: 0 E: 4 F: 1 G: 2",
      "A: 5 B: 6 C: 8 D: 0 E: 3 F: 1 G: 2"
    ],
    "img": "provas/q34.webp"
  },
  {
    "no": 35,
    "correct": 3,
    "page": 43,
    "stem": "Um sistema distribuído é aquele no qual os componentes de hardware ou software, localizados em computadores interligados em rede, comunicam-se e coordenam suas ações apenas enviando mensagens entre si.\nCOULOURIS, G. et al. Sistemas distribuídos: conceitos e projeto. 5. ed., Porto Alegre: Bookman, 2013 (adaptado). Com base na definição apresentada e nos conceitos básicos de sistemas distribuídos, assinale a opção correta.",
    "opts": [
      "A existência de um relógio físico local sincronizado com um relógio global é o que permite aos usuários de um sistema distribuído trocarem mensagens de forma coordenada.",
      "A falha de um componente em um sistema distribuído peer-to-peer causa a interrupção de todos os demais componentes até o seu retorno.",
      "O compartilhamento dos recursos distribuídos entre computadores interligados por uma rede é possível desde que os dispositivos sejam homogêneos em termos de hardware e software.",
      "A adição de novos dispositivos em um sistema distribuído para atender a uma demanda temporária ou crescente está ligada à característica de escalabilidade do sistema.",
      "A possibilidade de vários clientes acessarem de forma concorrente um mesmo recurso compartilhado em um servidor é resultado do alto nível de transparência do sistema."
    ],
    "img": "provas/q35.webp"
  }
]


// Cada figura é uma janela sobre o recorte original, disponível por inteiro na leitura.
function fragment(src,box,alt,width=600) {
  return `<svg class="figure" viewBox="${box}" role="img" aria-label="${alt}" style="max-width:${width}px"><image href="${src}" width="${src.includes('e46')?718:1443}" height="${src.includes('e46')?1186:src.includes('q16')?1873:1227}"/></svg>`
}
const enem=[
 {no:46,correct:2,topic:'Lugar e memória',stem:fragment('provas/e46.png','130 55 474 719','Fotografia da avó bordada sobre tecido. O bordado diz “Sertão é a avó bordando caminhos com linhas coloridas”.',199)+
 '<cite><b>Fotografia da avó bordada</b><br>Scareli, G. A máquina de costura e os fios da memória. Revista Brasileira de Pesquisa (Auto)Biográfica, 2021.</cite><p>A definição de Sertão descrita no bordado associa esse recorte espacial a</p>',
 opts:['percursos e roteiros turísticos.','trajetos e movimentos holísticos.','vivências e itinerários socioafetivos.','fronteiras e demarcações territoriais.','profissões e interesses econômicos.'],
 title:'O caminho é uma lembrança de família',
 why:'O bordado define o Sertão por uma cena íntima. A avó, as linhas e o gesto de bordar transformam o espaço em um lugar vivido. O vínculo afetivo é a pista que distingue C das demais alternativas.',
 clue:'Sertão é a avó bordando caminhos com linhas coloridas',
 errors:['A palavra “caminhos” pode lembrar um roteiro. Mas a avó está bordando, e não há viajantes nem destinos no relato.','O trecho não tenta explicar a totalidade de uma região. Ele se concentra em uma experiência familiar.','','Uma fronteira delimita uma área. As linhas coloridas ligam a imagem da avó à memória de quem borda.','O trabalho manual aparece como lembrança. Não há indicação de venda, salário ou atividade econômica.']},
 {no:47,correct:3,topic:'Letramento no século XIX',
 stem:'<blockquote>Felizes tempos eram esses! As moças iam à missa de madrugada. De dia ninguém as via e se alguma, em dia de festa, queria passear com a avó ou a tia, havia de ir de cadeirinhas. Bem razão têm os nossos velhos de chorar por esses tempos, em que as filhas não sabiam escrever, e por isso não mandavam nem recebiam bilhetinhos.</blockquote><cite>Novo Correio de Modas, 1853, apud Donegá, A. L. <i>Publicar ficção em meados do século XIX</i>. Unicamp, 2013 (adaptado).</cite><p>Na perspectiva do autor, as tradições e os costumes sociofamiliares sofreram alterações, no século XIX, decorrentes de quais fatores?</p>',
 opts:['Hábitos de leitura e mobilidade regional.','Circulação de impressos e trânsito religioso.','Valorização da língua e imigração estrangeira.','Práticas de letramento e transformação cultural.','Flexibilização do ensino e reformismo pedagógico.'],
 title:'O que mudou com a escrita dos bilhetes?',
 why:'Aprender a escrever abriu um canal de comunicação que escapava à vigilância familiar. A crítica aos bilhetes mostra uma mudança nas relações sociais provocada pelo uso cotidiano da escrita.',
 clue:'as filhas não sabiam escrever, e por isso não mandavam nem recebiam bilhetinhos',
 errors:['O passeio com parentes é um costume familiar. Não há deslocamento entre regiões.','A missa descreve a rotina. O texto atribui a mudança à escrita de mensagens privadas.','O trecho não menciona imigração nem comparação entre línguas.','','A alfabetização aparece pelo que as moças podem fazer com ela. Nenhuma reforma escolar é mencionada.']},
 {no:48,correct:0,topic:'Territorialização no Cerrado',
 stem:'<blockquote>No Cerrado, o conhecimento local está sendo cada vez mais subordinado à lógica do agronegócio. De um lado, o capital impõe os conhecimentos biotecnológicos, como mecanismo de universalização de práticas agrícolas e de novas tecnologias, e, de outro, o modelo capitalista subordina homens e mulheres à lógica do mercado. Assim, as águas, as sementes, os minerais, as terras (bens comuns) tornam-se propriedade privada. Além do mais, há outros fatores negativos, como a mecanização pesada, a “pragatização” dos seres humanos e não humanos, a violência simbólica, a superexploração, as chuvas de veneno e a violência contra a pessoa.</blockquote><cite>Calaça, M., Silva, E. B., Jesus, J. N. Territorialização do agronegócio e subordinação do campesinato no Cerrado. Élisée, 2021 (adaptado).</cite><p>Os elementos descritos no texto, a respeito da territorialização da produção, demonstram que há um</p>',
 opts:['cerco aos camponeses, inviabilizando a manutenção das condições para a vida.','descaso aos latifundiários, impactando a plantação de alimentos para a exportação.','desprezo ao assalariado, afetando o engajamento dos sindicatos para o trabalhador.','desrespeito aos governantes, comprometendo a criação de empregos para o lavrador.','assédio ao empresariado, dificultando o investimento de maquinários para a produção.'],
 title:'Quem perde acesso aos bens comuns?',
 why:'A água, as sementes e a terra sustentam a produção das famílias camponesas. A privatização desses recursos restringe a autonomia dessas famílias. O enunciado ainda descreve exploração e violência, o que reforça a ideia de cerco.',
 clue:'as águas, as sementes, os minerais, as terras (bens comuns) tornam-se propriedade privada',
 errors:['','A alternativa troca o grupo atingido. O texto aborda quem perde o uso dos bens comuns.','A superexploração é citada, mas nada indica uma mudança na atuação sindical.','A questão não liga o problema a governantes ou políticas de emprego.','A mecanização já ocorre e é apontada como pressão sobre as comunidades.']},
 {no:49,correct:4,topic:'Geopolítica e território',
 stem:'<b>Texto I</b><blockquote>Com uma população de 25 milhões de habitantes (cerca de 60% de minorias muçulmanas, principalmente da etnia Uigur), Xinjiang é uma região estratégica para a China. Faz fronteira com oito países, é uma artéria crucial do megaprojeto de infraestrutura chinês Cinturão e Rota e tem as maiores reservas nacionais de carvão e gás natural.</blockquote><cite>Ninio, M. O Globo, 2021 (adaptado).</cite><b>Texto II</b><blockquote>Dentre as províncias da Região Oeste, Xinjiang se destaca ao receber mais de 1,7 milhão de migrantes entre 2000 e 2010. O principal motivo desse fluxo migratório é que o governo fornece subsídios à população visando aumentar a proporção de chineses da etnia Han em relação à população local de etnias turca e muçulmana.</blockquote><cite>Alves, F., Toyoshima, S. <i>Disparidade socioeconômica e fluxo migratório chinês.</i> Revista de Economia Contemporânea, 2017 (adaptado).</cite><p>A política demográfica para a província mencionada nos textos é parte da seguinte ação estratégica do governo chinês:</p>',
 opts:['Promover a ocupação rural.','Favorecer a liberdade religiosa.','Descentralizar a gestão pública.','Incentivar a pluralidade cultural.','Assegurar a integridade territorial.'],
 title:'Leia a finalidade de uma política no contexto da outra fonte',
 why:'O primeiro texto explica o valor estratégico da região fronteiriça. O segundo descreve incentivos estatais para mudar a composição da população. Na interpretação pedida pela prova, a política de migração procura consolidar o controle territorial sobre essa região.',
 clue:'Faz fronteira com oito países',
 errors:['O movimento populacional descrito não distingue campo e cidade.','O incentivo é demográfico. O trecho não descreve novas garantias de culto.','Não há transferência de autoridade para governos locais.','O subsídio favorece especificamente um grupo. Isso não demonstra uma política de incentivo equilibrado à diversidade.','']}
].map(o=>({...o,img:'provas/e'+o.no+'.png'}))

const solutions={
9:['Escalonamento de processos','Prioridade favorece a resposta ao usuário',
'Um editor de texto precisa reagir ao teclado enquanto outra tarefa calcula em segundo plano. Um escalonador pode elevar a prioridade do editor quando ele volta a ficar pronto. Essa associação entre prioridade e interatividade corresponde à alternativa E.',
['A ordem de chegada não fornece garantias de prazo. FILO pode adiar indefinidamente um processo antigo.','RMS usa períodos de tarefas para definir prioridades em sistemas de tempo real.','A tarefa mais curta primeiro é a associação clássica com processamento em lote, quando se pode estimar a duração dos trabalhos.','O round-robin divide o tempo em fatias. Isso favorece a interatividade, mas por si só não garante os prazos exigidos em tempo real.','']],
10:['Estruturas de dados','As extremidades identificam o deque',
'A permite inserir nas duas pontas, a operação que caracteriza um deque. Em B, cada nó referencia o próximo. C retira primeiro o último elemento inserido, como uma pilha. D preserva a ordem de chegada, como uma fila.',
['A circularidade depende de o último nó apontar para o primeiro. A descrição de A só restringe as posições de inserção.','','C e D foram trocadas. Além disso, uma lista duplamente ligada pode permitir inserção no meio.','Uma pilha só precisa de uma extremidade. A admite as duas.','A referência ao próximo objeto descreve a ligação entre nós de B. A regra de remoção de uma pilha aparece em C.']],
16:['Álgebra booleana','Leia das entradas para a saída',
'Os triângulos com um círculo invertem X₁ e X₂. A porta E combina X₃ com X₂′. A porta OU reúne o resultado e X₁′. O último inversor nega essa soma inteira. Assim, a saída é (X₃ · X₂′ + X₁′)′.',
['A expressão para uma porta antes do fim. Ainda falta inverter o resultado da porta OU.','','O inversor de baixo atua só em X₂, antes da porta E. Aqui ele nega o produto inteiro.','O produto foi invertido no lugar da entrada X₂ e também faltou a inversão final.','Há uma negação extra sobre o resultado da porta E. Essa saída entra diretamente na porta OU.']],
20:['Busca em vetor','O valor procurado é 15. O índice é 7.',
'A primeira busca percorre o vetor desde o índice zero. A segunda testa o índice 4, encontra 9 e restringe a busca ao intervalo de 5 a 9. O novo meio é 7, onde está 15. Ambas devolvem 7. No pior caso, a busca linear faz O(n) comparações e a binária, O(log n). As chamadas da função a ela mesma mostram que há recursão. Só I é verdadeira.',
['','As linhas 18 e 20 chamam a própria função. Isso caracteriza uma estratégia recursiva, e I também é verdadeira.','A afirmação II inverte a relação entre as buscas. A primeira pode percorrer o vetor inteiro.','II e III falham por motivos diferentes. A primeira busca é linear e a segunda é recursiva.','A saída da linha 24 está certa. Já II inverte a comparação de custo e III confunde recursão com iteração.']],
27:['Distribuição normal','Conte os desvios a partir da média',
'O histograma sugere uma distribuição aproximadamente normal, com média 171 e desvio padrão 10. O intervalo de 151 a 191 vai de 171 − 20 a 171 + 20. São dois desvios de cada lado, o que corresponde a cerca de 95,45% na curva normal. O valor mais próximo é o da alternativa D.',
['O intervalo de 141 a 201 cobre três desvios de cada lado. A área aproximada é 99,73%.','34,13% corresponde a um lado, entre a média e um desvio. O intervalo indicado inclui os dois lados, cerca de 68,27%.','O intervalo começa na média e vai dois desvios à direita. Sua área é aproximadamente 47,72%.','','De 161 a 181 há um desvio para cada lado. Para aproximar 99,74% seriam necessários três.']],
32:['Quicksort','Diferencie média e pior caso',
'Se o pivô cai sempre em uma ponta, os tamanhos dos subproblemas vão de n a 1. A pilha pode ocupar O(n), o que sustenta I no pior caso. Para permutações igualmente prováveis, o custo médio é O(n log n), como diz III. A partição por troca pode inverter dois itens de chave igual. Nenhuma extremidade dá um pivô universalmente melhor.',
['','A partição não é estável, e usar o primeiro elemento não traz vantagem garantida.','III está correta. IV falha porque a qualidade do pivô depende dos dados. A pilha ainda pode crescer linearmente.','Teste [2a, 2b, 1]. Ao trocar o pivô 1 pelo primeiro elemento, o resultado é [1, 2b, 2a]. A ordem dos valores iguais mudou.','II e IV são falsas. A estabilidade não é garantida e não há uma extremidade sempre melhor para o pivô.']],
34:['Caminho mínimo','Por que F é o segundo vértice a sair da fila?',
'Partindo de D, o menor custo provisório é o de F, igual a 1. Ao sair de F, o caminho até E passa a custar 1 + 3 = 4 e o caminho até G custa 1 + 1 = 2. O vértice C continua sem caminho descoberto. A questão usa −1 para representar esse estado.',
['Para obter B por meio de E seria preciso processar E. No segundo passo só foram processados D e F, e G já foi alcançado.','Esses são os custos após retirar apenas D. Ainda falta percorrer as duas saídas de F.','','O custo de C só pode mudar ao processar B ou E. Nenhum deles saiu da fila até aqui.','O custo 3 até E exige passar por G. Ele só será processado na terceira rodada e C também foi atualizado cedo demais.']],
35:['Sistemas distribuídos','A pista é o aumento de capacidade',
'Adicionar máquinas para atender mais solicitações é um exemplo de escalabilidade horizontal. O serviço cresce com a demanda ao repartir o trabalho entre mais componentes.',
['Mensagens podem ser coordenadas sem relógio físico global. Relógios lógicos permitem representar relações de causalidade.','A falha de um participante pode ser parcial. Os demais não precisam interromper todo o serviço.','Protocolos comuns permitem compartilhar recursos entre máquinas com hardware e software diferentes.','','A propriedade descrita é concorrência. Transparência diz respeito a ocultar detalhes da distribuição.']]}

const cSource = `#include <stdio.h>
#define TAM 10
int funcao1(int vetor[], int v){
    int i;
    for (i = 0; i < TAM; i++){
        if (vetor[i] == v)
            return i;
    }
    return -1;
}
int funcao2(int vetor[], int v, int i, int f){
    int m = (i + f) / 2;
    if (v == vetor[m])
        return m;
    if (i >= f)
        return -1;
    if (v > vetor[m])
        return funcao2(vetor, v, m+1, f);
    else
        return funcao2(vetor, v, i, m-1);
}
int main(){
    int vetor[TAM] = {1, 3, 5, 7, 9, 11, 13, 15, 17, 19};
    printf("%d - %d", funcao1(vetor, 15), funcao2(vetor, 15, 0, TAM-1));
    return 0;
}`
const sortSource=`algoritmo ordena(A, lo, hi)
    se lo < hi então
        p := particao(A, lo, hi)
        ordena(A, lo, p - 1)
        ordena(A, p + 1, hi)
algoritmo particao(A, lo, hi)
    pivot := A[hi]
    i := lo
    repita para j := lo até hi
        se A[j] < pivot entao
            troca A[i] com A[j]
            i := i + 1
    troca A[i] com A[hi]
    return i`
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function listing(src){return '<pre tabindex="0" aria-label="Código da questão">'+src.split('\n').map(s=>'<code>'+esc(s)+'</code>').join('')+'</pre>'}

function graph(stage=-1){
 const pts={A:[126,35],B:[271,95],C:[481,30],D:[30,147],E:[481,147],F:[271,268],G:[481,268]}
 const edges=[['D','A',5,-15,-6],['D','B',9,-4,-10],['D','E',5,-20,19],['D','F',1,-9,17],['A','B',2,4,-11],['B','C',8,-4,-10],['E','B',1,4,-10],['E','C',5,13,0],['F','E',3,-10,-9],['F','G',1,0,20],['G','E',1,15,0]]
 let s='<svg class="graph" viewBox="0 0 515 300" role="img" aria-label="Grafo dirigido com vértices de A a G. Arcos e pesos descritos na lista de arestas.">'
 edges.forEach(([a,b,w,dx,dy])=>{
 const [x,y]=pts[a],[X,Y]=pts[b],ang=Math.atan2(Y-y,X-x),d=Math.hypot(Y-y,X-x),active=stage===1&&a==='D'||stage===2&&a==='F'
 const color=active?'#174eb4':stage<0?'#485972':'#94a1b2'
 s+='<g transform="translate('+x+' '+y+') rotate('+ang*180/Math.PI+')" fill="'+color+'"><path d="M18 0H'+(d-26)+'" stroke="'+color+'" stroke-width="'+(active?4:1.8)+'"/><path d="M'+(d-17)+' 0l-12 5v-10z"/></g><text x="'+((X+x)/2+dx)+'" y="'+((Y+y)/2+dy)+'" fill="'+(active?'#174eb4':'#203554')+'">'+w+'</text>'
 })
 for(const [a,[x,y]] of Object.entries(pts)){
 let hot=(stage===1&&a==='D')||(stage===2&&a==='F')
 s+='<circle cx="'+x+'" cy="'+y+'" r="17" stroke="'+(hot?'#174eb4':'#38506c')+'" stroke-width="2" fill="'+(hot?'#174eb4':'white')+'"/><text x="'+x+'" y="'+y+'" fill="'+(hot?'white':'#192e48')+'">'+a+'</text>'
 }
 return s+'</svg><span class="sr">D para A peso 5, B peso 9, E peso 5 e F peso 1. A para B peso 2. B para C peso 8. E para B peso 1 e C peso 5. F para E peso 3 e G peso 1. G para E peso 1.</span>'
}
for(const o of enade){
 const [title,heading,why,errors]=solutions[o.no];Object.assign(o,{topic:title,title:heading,why,errors})
 let lines=o.stem.split('\n')
 if(o.no===34)o.stem='<p>'+lines[0]+'</p>'+graph()+'<p>Com base nas informações e no grafo apresentados, assinale a alternativa que representa a estimativa de custo após duas iterações do algoritmo.</p>'
 if(o.no===9)o.stem='<p>'+lines[0]+'</p><cite>'+lines.slice(1,3).join(' ')+'</cite><p>'+lines[3]+'</p>'
 if(o.no===10)o.stem='<p>'+lines[0]+'</p><ul>'+lines.slice(1,-1).map(s=>'<li>'+s.slice(2)+'</li>').join('')+'</ul><p>'+lines.at(-1)+'</p>'
 if(o.no===16)o.stem='<p>'+lines[0]+'</p><cite>'+lines[1]+'</cite><p>'+lines[2]+'</p>'+fragment(o.img,'32 402 1370 481','Da esquerda para a direita, portas E, OU e NÃO.')+'<p>'+lines[4]+'</p>'+fragment(o.img,'32 953 1370 596','X1 passa por um inversor. X2 passa por outro inversor e entra junto com X3 em uma porta E. A saída desta e a do inversor de X1 entram na porta OU. Há um inversor na saída.')+'<p>'+lines.at(-1)+'</p>'
 if(o.no===27)o.stem='<p>'+lines[0]+'</p>'+fragment(o.img,'2 227 1438 600','Histograma de capacidade dos servidores em forma de sino, com média 171 e desvio padrão 10.')+'<cite>OpenIntro, acesso em 5 set. 2021 (adaptado).</cite><p>'+lines.at(-1)+'</p>'
 if(o.no===35)o.stem='<p>'+lines[0]+'</p><cite>'+lines[1].split(' Com base')[0]+'</cite><p>Com base'+lines[1].split(' Com base')[1]+'</p>'
 if(o.no===20||o.no===32)o.stem='<p>'+lines[0]+'</p>'+listing(o.no===20?cSource:sortSource)+'<p>'+(o.no===20?'A respeito das funções implementadas, avalie as afirmações a seguir.':'Com relação ao algoritmo apresentado, avalie as afirmações a seguir.')+'</p><ol>'+lines.filter(l=>/^[IV]+\./.test(l)).map(l=>'<li>'+l.replace(/^[IV]+\. /,'')+'</li>').join('')+'</ol><p>'+lines.at(-1)+'</p>'
}
const authorErrors=[
['Um desconto de R$ 50 corresponderia a 20%.','R$ 40 são 16% de R$ 250.','','R$ 225 já desconta 10%. Faltam os 2% restantes, ou R$ 5.','Aqui foram retirados R$ 12. A taxa de 12% depende do preço de partida.'],
['O céu limpo não motivou a decisão de levar o guarda-chuva.','','A oração inicial não indica um objetivo.','“Embora” não diz quando o fato ocorreu.','Uma condição costuma admitir a leitura “se o céu estiver limpo”. Aqui o céu já estava limpo.'],
['Confira a posição da vírgula. 10 W correspondem a 0,01 kW.','Esse seria o consumo em dez dias.','Faltaram 50 horas de uso.','','Isso exigiria uma potência dez vezes maior.'],
['A quantidade de divisões cresce com o tamanho do vetor.','','Uma busca linear examina item a item. Aqui se descarta metade por vez.','A cada etapa só se investiga uma metade. Não há uma passagem linear em cada nível.','Não há dois percursos aninhados pelo vetor.'],
['UDP não oferece garantia de ordenação.','IP atua na camada de rede.','','ARP associa endereços de rede a endereços físicos.','ICMP comunica informações de controle e erros na rede.'],
['WHERE atua antes do agrupamento.','ORDER BY só ordena os resultados.','DISTINCT elimina duplicatas.','','LIMIT restringe a quantidade de linhas.'],
['Basta que uma proposição seja falsa para negar a conjunção.','','Também é preciso negar cada proposição.','Se P for falsa e Q verdadeira, a negação ainda vale.'],
['2 é o último elemento a entrar.','4 foi o primeiro a sair.','','Ainda restam dois itens.'],
['Com verdes restantes na segunda retirada, ainda existem dois casos favoráveis em quatro.','','36% seria o resultado com reposição.','60% é a chance de verde apenas na primeira retirada.'],
['Com sentido de existir, “haver” fica no singular.','Na indicação de tempo decorrido, “fazer” é impessoal.','','O sujeito “muitos cargos” pede “existem”.','Com sentido de existir, a forma é “houve mudanças”.'],
['15% de 80 seriam 12 pedidos.','20 é a quantidade pendente. A base é 80 pedidos.','','60 é o número de pedidos concluídos.','75% é a parte já resolvida.'],
['Ao copiar, as duas referências podem variar.','A linha ainda pode mudar.','A coluna ainda pode mudar.','','Esta referência representa a coluna inteira.'],
['A prova final ocorre após a unidade.','','A presença não revela conhecimentos anteriores.','A nota informa um resultado já avaliado.'],
['A nota por si só não orienta a revisão.','Registrar erros sem devolutiva não orienta o estudante.','','A contagem de acertos deixa de explicar como melhorar.'],
['','Cor não comunica o conteúdo ao leitor de tela.','Sombras não descrevem os valores.','Um fundo visual não fornece alternativa textual.']
]

