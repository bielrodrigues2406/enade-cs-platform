// Cada roteiro pertence a uma edição e número. Nunca inferir a prova pelo número.
const oficina = (() => {
  const leituras = {
    '#enem-2023/46': {
      title: 'Siga o fio do bordado',
      frames: [
        ['A avó', 'Quem aparece na foto? O nome de uma região vem acompanhado de um rosto da família.'],
        ['O gesto', '“Bordando” liga a pessoa ao que ela faz. Leia “caminhos” junto desse verbo.'],
        ['O lugar', 'Os caminhos são feitos de linha. É pela memória da avó que o Sertão ganha sentido de lugar.']
      ]
    },
    '#enem-2023/47': {
      title: 'Onde a rotina muda?',
      frames: [
        ['O costume', 'O passeio depende de companhia. Observe o controle que a família exerce.', 'havia de ir de cadeirinhas'],
        ['A mudança', 'A expressão seguinte liga duas ações. O que saber escrever permite fazer?', 'não sabiam escrever, e por isso'],
        ['A consequência', 'Os bilhetes criam um canal de comunicação privada. A pista está no uso social da escrita.', 'não mandavam nem recebiam bilhetinhos']
      ]
    },
    '#enem-2023/48': {
      title: 'De quem é a terra?',
      frames: [
        ['O recurso', 'Localize o que sustenta a produção de quem já vive no lugar.', 'as águas, as sementes, os minerais, as terras'],
        ['O acesso', 'O que era compartilhado passa a ter dono. Esse é o mecanismo da restrição.', 'bens comuns) tornam-se propriedade privada'],
        ['O efeito', 'Combine a mudança de acesso com as pressões descritas a seguir. Quem ainda consegue se manter ali?', 'a superexploração, as chuvas de veneno']
      ]
    },
    '#enem-2023/49': {
      title: 'Cruze as duas fontes',
      frames: [
        ['Texto I', 'Uma fronteira extensa ajuda a entender o interesse do governo pela região.', 'Faz fronteira com oito países'],
        ['Texto II', 'O governo usa incentivos para alterar a composição da população.', 'o governo fornece subsídios'],
        ['A finalidade', 'Leia o incentivo à migração à luz da posição de Xinjiang. A prova pede a finalidade estratégica dessa medida.', 'região estratégica para a China']
      ]
    }
  }
  const isSearch = () => linkQ(current) === '#enade-2021/20'
  const available = () => isSearch() || Boolean(leituras[linkQ(current)])
  const values = Array.from({length: 10}, (_, i) => 2 * i + 1)

  // O controle só oferece valores presentes, como no caso proposto pela prova.
  function probes(value) {
    const linear = [], binary = []
    for (const [i, item] of values.entries()) {
      linear.push(i)
      if (item === value) break
    }
    let left = 0, right = values.length - 1
    while (left <= right) {
      const mid = Math.floor((left + right) / 2)
      binary.push(mid)
      if (values[mid] === value) break
      if (values[mid] < value) left = mid + 1
      else right = mid - 1
    }
    return [linear, binary]
  }

  function searchView() {
    return `<div class="trial">
      <label>Valor procurado
        <select onchange="oficina.trace(Number(this.value))">
          ${values.map(n => `<option ${n===15?'selected':''}>${n}</option>`).join('')}
        </select>
      </label>
      <div id="race" role="status"></div>
      <button class="again" onclick="oficina.trace(Number(this.parentElement.querySelector('select').value))">
        ${ico('undo')} Repetir busca
      </button></div>`
  }

  function trace(value) {
    const [a,b] = probes(value)
    const lane = (path, title) => `<div class="lane">
      <div><strong>${title}</strong><span>${path.length} ${path.length===1?'posição':'posições'}</span></div>
      <ol start="0" aria-hidden="true">${values.map((n,i) => {
        const visit = path.indexOf(i)
        const kind = n===value?'found':visit>=0?'visited':''
        return `<li class="${kind}" style="--visit:${Math.max(0,visit)}">${n}<small>${i}</small></li>`
      }).join('')}</ol>
      <span class="sr">Índices visitados em ordem: ${path.join(', ')}</span>
    </div>`
    $('#race').innerHTML = lane(a, 'Sequencial') + lane(b, 'Binária') +
      `<p>${value===15?'Na prova':'Neste teste'}, as duas devolvem <b>${a.at(-1)}</b>, o índice de ${value}. A binária consultou ${b.map(i=>values[i]).join(' → ')}.</p>`
  }

  // Coordenadas do recorte e46 em pixels, sem alterar a imagem de origem.
  function embroidery() {
    return `<svg class="thread" viewBox="0 0 460 234" role="img" aria-label="Detalhe ampliado do bordado com a avó e a inscrição sobre o Sertão">
      <g>
        <image href="provas/e46.png" width="718" height="1186"/>
        <g fill="none" stroke="#174aa7" stroke-width="4.5" stroke-linecap="round">
          <path pathLength="1" d="M348 190 C453 178 488 375 342 389 C190 392 209 182 370 188"/>
          <path pathLength="1" d="M372 555 Q440 550 533 563"/>
          <path pathLength="1" d="M208 590 Q315 587 369 594 M210 494 Q273 486 346 494"/>
        </g>
      </g>
    </svg>`
  }

  function readerView(lesson) {
    const photo = linkQ(current)==='#enem-2023/46'
    return `<div class="sequence">
      ${photo?embroidery():'<div class="excerpt"></div>'}
      <div class="steps">${lesson.frames.map(([title], i) =>
        `<button aria-label="Passo ${i+1}, ${title}" onclick="oficina.step(${i})">${title}</button>`
      ).join('')}</div>
      <div class="caption" role="status"></div>
    </div>`
  }

  function step(i) {
    const lesson = leituras[linkQ(current)]
    const [title, note, quote] = lesson.frames[i]
    const panel = $('.sequence')
    panel.dataset.step = i
    panel.querySelectorAll('button').forEach((el,j)=>el.setAttribute('aria-pressed', String(i===j)))
    if (quote) {
      // Falha visível em desenvolvimento se a transcrição divergir do roteiro.
      const source = [...document.querySelectorAll('.stem blockquote')].find(el=>el.textContent.includes(quote))
      if (!source) {
        $('.excerpt').textContent = 'Confira o texto na questão original.'
      } else {
        const [before,after] = source.textContent.split(quote)
        const mark = document.createElement('mark')
        mark.textContent = quote
        $('.excerpt').replaceChildren((before.length>46?'…':'')+before.slice(-46),mark,after.slice(0,48)+(after.length>48?'…':''))
      }
    }
    $('.caption').innerHTML = `<span>0${i+1} / 03</span><p>${note}</p>`
  }

  function view() {
    if (!available()) return ''
    const lesson = leituras[linkQ(current)]
    return `<section id="workshop" aria-labelledby="lessonTitle">
      <h2 id="lessonTitle">${lesson?.title || 'Duas buscas, o mesmo índice'}</h2>
      ${isSearch()?searchView():readerView(lesson)}
      <small>Resolução experimental · IA sem revisão pedagógica</small>
    </section>`
  }
  function init() {
    if (!$('#workshop')) return
    if (isSearch()) trace(15)
    else step(0)
  }
  return { view, init, trace, step, available }
})()
