// Textos autorais para o laboratório. O vínculo entre questões é editorial.
const artigos = [
  {
    slug: 'lugar-e-territorio', area: 'Geografia', query: 'Enem sertão bordado geografia humanidades território',
    title: 'Quando um espaço vira lugar?',
    lead: 'Uma praça pode ser o ponto de encontro da sua família. Também pode ser o terreno que o município decidiu cercar. A praça é a mesma. O que mudou na pergunta?',
    sections: [
      ['O que a pessoa vive ali?', 'Pense numa rua que você reconheceria pelo cheiro da padaria. A descrição pode dispensar as coordenadas. O que dá sentido a esse espaço é a sua experiência. Essa é uma pista para ler o conceito de lugar.'],
      ['Quem decide sobre o espaço?', 'Na mesma rua, uma feira foi transferida. Quem autorizou a mudança? Quem perdeu o acesso? Quando a relação central é de poder, controle ou apropriação, vale investigar a noção de território.'],
      ['Teste a diferença', 'Tente resumir o documento com um verbo. Lembrar, pertencer, controlar e restringir contam histórias diferentes. Confira depois se o comando pede um vínculo, uma causa ou uma consequência. Uma palavra isolada pode enganar.']
    ],
    tasks: [['#enem-2023/46','Interprete uma imagem'],['#enem-2023/48','Mude de fonte e leia um conflito no Cerrado']],
    connection: 'Mesmo tema, outra relação com o espaço. Agora leia um texto sobre o Cerrado.'
  },
  {
    slug: 'porcentagem', area: 'Matemática', query: 'preço desconto aumento porcentagem percentual matemática',
    title: 'Subiu 10% e caiu 10%. Voltou ao preço?',
    lead: 'O mesmo percentual pode representar duas quantias diferentes. Antes de fazer a conta, localize a base de cada mudança.',
    sections: [
      ['O primeiro dia', 'Um ingresso de R$ 100 sobe 10%. São R$ 10 de aumento. O novo preço é R$ 110.'],
      ['O segundo dia', 'Agora o desconto de 10% vale R$ 11. Quem compra o ingresso paga R$ 99. A segunda porcentagem usou uma base maior.'],
      ['E se a ordem mudar?', 'Com o desconto primeiro, R$ 100 viram R$ 90. O aumento de 10% acrescenta R$ 9. O resultado é o mesmo porque multiplicar por 0,90 e por 1,10 em qualquer ordem dá 0,99.']
    ],
    tasks: [['#treino-0/1','Calcule o valor à vista']],
    connection: 'A base muda em cada operação. Refaça o exemplo com o preço de um ingresso.'
  },
  {
    slug: 'busca-binaria', area: 'Algoritmos', query: 'enade computação vetor algoritmos busca binária logaritmo complexidade',
    title: 'Quantas posições você precisa olhar?',
    lead: 'Imagine procurar o número 13 em cinco fichas. Se elas estão ordenadas, uma única comparação pode eliminar várias de uma vez.',
    sections: [
      ['Escolha a ficha do meio', 'Nas fichas 2, 4, 7, 9 e 13, o meio é 7. Como 13 é maior, nem o centro nem as fichas anteriores podem servir.'],
      ['O intervalo encolhe', 'Restam 9 e 13. Se o meio é arredondado para baixo, você lê 9. Sobra uma ficha. A cada rodada, interessa o intervalo que ainda pode conter o alvo.'],
      ['O que o programa devolve?', 'Uma função pode devolver a posição de uma ficha. Outra pode contar quantas fichas foram lidas. Marque os índices a partir de zero e registre as consultas em outra coluna.']
    ],
    tasks: [['#treino-1/1','Comece pelo custo da busca'],['#enade-2021/20','Acompanhe duas funções em C']],
    connection: 'Do custo de uma busca ao código. Teste o que cada função devolve.'
  }
]

function byLink(link) {
  return questionsAll.findIndex((_, k) => linkQ(k) === link)
}

function articleIndex(filter = () => true) {
  return artigos.map((a, i) => filter(a) ? `
    <button class="storyLink" onclick="article(${i})">
      <span>${a.area}</span><strong>${a.title}</strong>${ico('next')}
    </button>` : '').join('')
}

function illustration(i) {
  if (i === 0) {
    // A praça e seus caminhos, com um traçado alternativo de delimitação.
    const blocks = Array.from({length: 40}, (_, j) => {
      const x = j % 10, y = Math.floor(j / 10)
      if (x >= 4 && x <= 5 && y >= 1 && y <= 2) return ''
      return `<rect x="${x * 76 - 80}" y="${y * 56 - 22}" width="65" height="45" rx="3"/>`
    }).join('')
    return `<svg viewBox="0 0 600 180" class="art map" aria-hidden="true">
      <g transform="rotate(-9 300 90)" fill="#cfddf4">${blocks}
        <rect x="224" y="34" width="141" height="101" rx="4" fill="#a7d5c8"/>
        <path d="M235 45L354 124M235 124L354 45" stroke="#eaf4ef" stroke-width="6"/>
        <path class="route" pathLength="1" d="M-12 140H143V85H216L294 84V28H446V85H618" fill="none" stroke="#1b4fae" stroke-width="4"/>
        <circle cx="295" cy="84" r="9" fill="#194aa7" stroke="white" stroke-width="3"/>
      </g>
    </svg>`
  }
  if (i === 1) return `<svg viewBox="0 0 600 180" class="art" aria-label="O preço parte de 100, sobe para 110 e termina em 99" role="img">
    <path d="M0 110H600" stroke="#a9bedc" stroke-dasharray="5 7"/>
    <path class="route" pathLength="1" d="M65 110L300 51L535 116" fill="none" stroke="#1b4fae" stroke-width="4"/>
    <g fill="#173b7d" font-size="23" font-weight="700" text-anchor="middle"><text x="65" y="93">100</text><text x="300" y="37">110</text><text x="535" y="98">99</text></g>
    </svg>`
  return `<div class="art numbers" aria-hidden="true">${[2,4,7,9,13].map(n=>`<span>${n}</span>`).join('')}</div>`
}

function article(i) {
  const story = artigos[i]
  show(`<article class="section story">
    ${back}
    <div class="byline">Como cai &nbsp; / &nbsp; ${story.area}</div>
    <h1 tabindex="-1">${story.title}</h1>
    <p class="deck">${story.lead}</p>
    ${illustration(i)}
    ${story.sections.map(([h,p])=>`<h2>${h}</h2><p>${p}</p>`).join('')}
    <h2>Teste na prática</h2>
    ${story.tasks.map(([link,label])=>{
      const k = byLink(link)
      return `<button class="storyLink" onclick="readQ(${k})">
        <span>${fmt(k)} · ${message(k)}</span><strong>${label}</strong>${ico('next')}
      </button>`
    }).join('')}
    <p class="credit">Texto autoral gerado por IA para avaliação. Aguardando revisão pedagógica.</p>
    <h2>Outras leituras</h2>${articleIndex(a=>a!==story)}
  </article>`)
  document.title = story.title + ' | Caderno'
  $('.story h1').focus({preventScroll:true})
}

function related(k) {
  const i = artigos.findIndex(a=>a.tasks.some(([link])=>link===linkQ(k)))
  if (i < 0) return ''
  const story = artigos[i]
  const next = story.tasks.map(([link])=>byLink(link)).find(n=>n!==k && !answered(n))
  const suggestion = next != null && story.tasks[0][0]===linkQ(k)
  return `<div class="related">
    ${suggestion?`<p>${story.connection}</p>
      <button class="link" onclick="readQ(${next})">Tentar outra · ${fmt(next)} ${ico('next')}</button>`:''}
    <button class="link" onclick="article(${i})">Ler sobre ${story.area.toLowerCase()} ${ico('next')}</button>
  </div>`
}
