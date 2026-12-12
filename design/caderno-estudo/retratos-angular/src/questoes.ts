// Fonte e critérios de publicação em ENTREGA.md. Índices das alternativas começam em zero.
export interface Questao {
  id:number;
  topic:string;
  key:number;
  src:string;
  passage:string;
  credit:string;
  stem:string;
  options:string[];
  comment:{title:string;phrase:string;body:string}[];
}

export const itens:readonly Questao[] = [
  {
    "id": 46,
    "topic": "Lugar e memória",
    "key": 2,
    "src": "e46.png",
    "passage": "Sertão é a avó bordando caminhos com linhas coloridas",
    "credit": "Scareli, G. A máquina de costura e os fios da memória, 2021.",
    "stem": "A definição de Sertão descrita no bordado associa esse recorte espacial a",
    "options": [
      "percursos e roteiros turísticos.",
      "trajetos e movimentos holísticos.",
      "vivências e itinerários socioafetivos.",
      "fronteiras e demarcações territoriais.",
      "profissões e interesses econômicos."
    ],
    "comment": [
      {
        "title": "Que caminhos são esses?",
        "phrase": "caminhos",
        "body": "A palavra “caminhos” pode fazer você pensar em roteiros. Repare em quem os cria. É a avó, com agulha e linha. Que lugar essa cena traz à memória?"
      },
      {
        "title": "Uma cena de família",
        "phrase": "a avó bordando",
        "body": "O trecho não tenta explicar a totalidade de uma região. Ele se concentra em uma experiência familiar."
      },
      {
        "title": "O lugar vivido",
        "phrase": "a avó bordando",
        "body": "Quem borda os caminhos é a avó. O Sertão ganha sentido pela lembrança de alguém querido. Na Geografia, essa ligação afetiva com o espaço ajuda a definir um lugar."
      },
      {
        "title": "Linhas sem fronteiras",
        "phrase": "linhas coloridas",
        "body": "Uma fronteira delimita uma área. As linhas coloridas ligam a imagem da avó à memória de quem borda."
      },
      {
        "title": "Um gesto de família",
        "phrase": "bordando",
        "body": "O trabalho manual aparece como lembrança. Não há indicação de venda, salário ou atividade econômica."
      }
    ]
  },
  {
    "id": 47,
    "topic": "Escrita e costumes",
    "key": 3,
    "src": "e47.png",
    "passage": "Felizes tempos eram esses! As moças iam à missa de madrugada. De dia ninguém as via e se alguma, em dia de festa, queria passear com a avó ou a tia, havia de ir de cadeirinhas. Bem razão têm os nossos velhos de chorar por esses tempos, em que as filhas não sabiam escrever, e por isso não mandavam nem recebiam bilhetinhos.",
    "credit": "Novo Correio de Modas, 1853, apud Donegá, A. L. Publicar ficção em meados do século XIX. Unicamp, 2013 (adaptado).",
    "stem": "Na perspectiva do autor, as tradições e os costumes sociofamiliares sofreram alterações, no século XIX, decorrentes de quais fatores?",
    "options": [
      "Hábitos de leitura e mobilidade regional.",
      "Circulação de impressos e trânsito religioso.",
      "Valorização da língua e imigração estrangeira.",
      "Práticas de letramento e transformação cultural.",
      "Flexibilização do ensino e reformismo pedagógico."
    ],
    "comment": [
      {
        "title": "Passeio ou migração?",
        "phrase": "passear com a avó ou a tia",
        "body": "O passeio com parentes é um costume familiar. Não há deslocamento entre regiões."
      },
      {
        "title": "A missa já fazia parte da rotina",
        "phrase": "missa de madrugada",
        "body": "A missa descreve a rotina. O texto atribui a mudança à escrita de mensagens privadas."
      },
      {
        "title": "De que língua se fala?",
        "phrase": "não sabiam escrever",
        "body": "O trecho não menciona imigração nem comparação entre línguas."
      },
      {
        "title": "A escrita muda a rotina",
        "phrase": "nem recebiam bilhetinhos",
        "body": "Os bilhetes abrem uma conversa privada, fora da vigilância da família. O uso social da escrita transforma os costumes. É essa relação que a alternativa D descreve."
      },
      {
        "title": "O que acontece fora da escola?",
        "phrase": "não sabiam escrever",
        "body": "A alfabetização aparece pelo que as moças podem fazer com ela. Nenhuma reforma escolar é mencionada."
      }
    ]
  },
  {
    "id": 48,
    "topic": "Terra e território",
    "key": 0,
    "src": "e48.png",
    "passage": "No Cerrado, o conhecimento local está sendo cada vez mais subordinado à lógica do agronegócio. De um lado, o capital impõe os conhecimentos biotecnológicos, como mecanismo de universalização de práticas agrícolas e de novas tecnologias, e, de outro, o modelo capitalista subordina homens e mulheres à lógica do mercado. Assim, as águas, as sementes, os minerais, as terras (bens comuns) tornam-se propriedade privada. Além do mais, há outros fatores negativos, como a mecanização pesada, a “pragatização” dos seres humanos e não humanos, a violência simbólica, a superexploração, as chuvas de veneno e a violência contra a pessoa.",
    "credit": "Calaça, M., Silva, E. B., Jesus, J. N. Territorialização do agronegócio e subordinação do campesinato no Cerrado. Élisée, 2021 (adaptado).",
    "stem": "Os elementos descritos no texto, a respeito da territorialização da produção, demonstram que há um",
    "options": [
      "cerco aos camponeses, inviabilizando a manutenção das condições para a vida.",
      "descaso aos latifundiários, impactando a plantação de alimentos para a exportação.",
      "desprezo ao assalariado, afetando o engajamento dos sindicatos para o trabalhador.",
      "desrespeito aos governantes, comprometendo a criação de empregos para o lavrador.",
      "assédio ao empresariado, dificultando o investimento de maquinários para a produção."
    ],
    "comment": [
      {
        "title": "A terra muda de mãos",
        "phrase": "tornam-se propriedade privada",
        "body": "Quando a água, as sementes e as terras passam a ter dono, quem dependia do uso comum perde meios de produzir e viver. É esse o cerco aos camponeses."
      },
      {
        "title": "Quem perde o acesso?",
        "phrase": "bens comuns",
        "body": "A alternativa troca o grupo atingido. O texto aborda quem perde o uso dos bens comuns."
      },
      {
        "title": "O que se diz do trabalho?",
        "phrase": "superexploração",
        "body": "A superexploração é citada, mas nada indica uma mudança na atuação sindical."
      },
      {
        "title": "Quem sofre a pressão?",
        "phrase": "conhecimento local",
        "body": "A questão não liga o problema a governantes ou políticas de emprego."
      },
      {
        "title": "As máquinas já estão lá",
        "phrase": "mecanização pesada",
        "body": "A mecanização já ocorre e é apontada como pressão sobre as comunidades."
      }
    ]
  }
];
