const data=[
['ENEM','Ensino médio','#3860c4','#fff9df',24,-5,'Exame Nacional do Ensino Médio','Matemática','Linguagens','Ciências da Natureza'],
['ENADE','Graduação','#f37548','#311f19',21,3,'Ciência da Computação · Bacharelado','Algoritmos','Redes','Banco de dados'],
['POSCOMP','Pós-graduação','#f5ce56','#29271a',16.7,-3,'Exame de ingresso na pós-graduação em Computação','Lógica','Estruturas de dados','Matemática'],
['Concursos','Serviço público','#28604c','#f6efcc',17,5,'Seleção de cadernos por carreira','Português','Raciocínio lógico','Informática'],
['PND','Docência','#ab9acc','#271c39',25,2,'Prova Nacional Docente','Didática','Avaliação','Inclusão']]
const arr=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(''),icon=(p)=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>',arrow=icon('<path d="M4 12h16m-7-7 7 7-7 7"/>'),lens=icon('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>')
const search=(ph='Buscar prova, ano ou assunto')=>`<form class=search onsubmit="event.preventDefault();findNow(true)">${lens}<input type=search id=term aria-label="${ph}" placeholder="${ph}" oninput="findNow()"><button aria-label="Buscar">${arrow}</button></form>`
const questions=[
['Porcentagem','Um curso custa R$ 250. Para pagamento à vista, a escola oferece 12% de desconto. Quanto o estudante pagará se escolher essa opção?','R$ 200|R$ 210|R$ 220|R$ 225|R$ 238',2,'12% de R$ 250 equivalem a R$ 30. Subtraindo o desconto de R$ 250, chegamos a R$ 220.'],
['Interpretação de texto','“Embora o céu estivesse limpo, levou o guarda-chuva.” Que relação a palavra “embora” estabelece entre as duas ideias?','Causa|Concessão|Finalidade|Tempo|Condição',1,'A primeira oração apresenta uma circunstância que poderia impedir a ação, mas não a impede.'],
['Energia elétrica','Uma lâmpada de 10 W fica ligada por 5 horas por dia. Qual é o consumo dessa lâmpada em 30 dias?','0,15 kWh|0,5 kWh|1 kWh|1,5 kWh|15 kWh',3,'São 150 horas de uso. Multiplicando por 0,01 kW, obtemos 1,5 kWh.'],
['Busca binária','Em um vetor ordenado, uma busca descarta metade dos elementos restantes a cada comparação. Qual é a ordem de crescimento do número de comparações no pior caso?','O(1)|O(log n)|O(n)|O(n log n)|O(n²)',1,'Após k divisões restam cerca de n/2ᵏ elementos. Para chegar a um elemento, k cresce como log₂ n.'],
['Redes de computadores','Qual protocolo de transporte fornece à aplicação um fluxo de bytes confiável e ordenado?','UDP|IP|TCP|ARP|ICMP',2,'O TCP numera os bytes e usa confirmações e retransmissões para entregar os dados em ordem.'],
['SQL','Uma consulta agrupa vendas por loja. Qual cláusula permite manter apenas os grupos cuja soma das vendas supera mil reais?','WHERE|ORDER BY|DISTINCT|HAVING|LIMIT',3,'HAVING filtra os grupos após a agregação. WHERE filtra linhas antes do agrupamento.'],
['Lógica proposicional','Qual expressão é equivalente à negação de “P e Q”?','Não P e não Q|Não P ou não Q|P ou Q|P e não Q',1,'Pela lei de De Morgan, negamos cada proposição e trocamos a conjunção pela disjunção.'],
['Filas','Em uma fila inicialmente vazia entram, nessa ordem, os valores 4, 8 e 2. Após uma remoção, qual valor está no início da fila?','2|4|8|Nenhum',2,'Em uma fila, o primeiro a entrar é o primeiro a sair. Removido o 4, o 8 passa a ocupar o início.'],
['Probabilidade','Uma urna contém três bolas verdes e duas azuis. Duas bolas são retiradas sem reposição. Qual é a probabilidade de ambas serem verdes?','20%|30%|36%|60%',1,'A probabilidade é (3/5) × (2/4) = 3/10.'],
['Concordância verbal','Qual frase segue a norma-padrão de concordância verbal?','Haviam vagas abertas.|Fazem dois anos.|Existem novas vagas.|Existe muitos cargos.|Houveram mudanças.',2,'O verbo existir concorda com o sujeito plural “novas vagas”.'],
['Porcentagem','Um setor recebeu 80 pedidos e resolveu 60. Qual percentual dos pedidos ainda está pendente?','15%|20%|25%|60%|75%',2,'Restam 20 pedidos. A razão 20/80 corresponde a 25%.'],
['Planilhas','Em uma planilha, qual referência mantém fixas a coluna A e a linha 1 ao copiar uma fórmula?','A1|$A1|A$1|$A$1|A:A',3,'O símbolo $ fixa a dimensão que vem depois dele.'],
['Didática','Qual atividade permite identificar conhecimentos prévios antes de iniciar uma unidade?','Prova final|Sondagem inicial|Registro de presença|Entrega de notas',1,'A sondagem permite conhecer as ideias iniciais dos estudantes e planejar intervenções.'],
['Avaliação formativa','Qual prática exemplifica o uso formativo da avaliação?','Classificar por nota|Arquivar os erros|Dar devolutiva e propor revisão|Apenas contar acertos',2,'A devolutiva orienta o estudante enquanto ainda pode rever o trabalho.'],
['Acessibilidade','Qual recurso torna um gráfico mais acessível a estudantes que usam leitores de tela?','Descrição textual dos dados|Cores adicionais|Sombras|Fundo decorativo',0,'Uma descrição comunica valores, relações e tendências por meio de texto legível por tecnologia assistiva.']]
const editions=[['2025','2024','2023'],['2021','2017','2014'],['2025','2024','2023'],['Tribunais','Bancária','Administrativa'],['2025']],photos=[null,[7,5,3],[12,11,10]],letters='ABCDE'
let state={answers:{},stars:[]},scope=-1,current,pick,persist=true
try{const existing=JSON.parse(localStorage.getItem('caderno-demo'));if(existing?.answers&&Array.isArray(existing.stars))state=existing}catch{persist=false}
function save(){try{localStorage.setItem('caderno-demo',JSON.stringify(state))}catch{if(persist)tell('Sem espaço para salvar. Progresso apenas nesta sessão.');persist=false}}
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),back='<button class=back onclick="home()">← Acervo</button>'
function show(html){document.body.classList.remove("studying");document.title="Caderno · Acervo de provas";modal.close();modal.className='';app.innerHTML=html;scrollTo(0,0)}
function land(j){if(collection.hidden){term.value='';findNow()}const a=[...document.querySelectorAll('.fan button')].reverse(),b=[...document.querySelectorAll('.shelf button')];let reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;b[0].scrollIntoView({block:'center',behavior:reduced?'instant':'smooth'});a.forEach((el,k)=>{let x=el.getBoundingClientRect(),y=b[k].firstElementChild.getBoundingClientRect();if(!reduced)b[k].firstElementChild.animate([{transform:'translate('+(x.left-y.left)+'px,'+(x.top-y.top)+'px) rotate('+((k-1)*14)+'deg)'},{transform:'none'}],{duration:550,easing:'ease-out'})});if(j!=null)b[j].focus({preventScroll:true})}
document.addEventListener('keydown',e=>{if(e.key==='/'&&document.querySelector('#term')&&document.activeElement!==term){e.preventDefault();term.focus()}})
const root='https://download.inep.gov.br/',inep=root+'enade/provas_e_gabaritos/',old=root+'educacao_superior/enade/provas/'
const courses=[
['Administração','Bacharelado',[[2022,'administracao'],[2018,old+'2018/administracao.pdf']]],
['Ciência da Computação','Bacharelado',[[2021,'bacharelado_ciencia_computacao'],[2017,old+'2017/03_CIE_COM_BACHAREL_BAIXA.pdf'],[2014,old+'2014/03_computacao_bacharelado.pdf']]],
['Direito','Bacharelado',[[2022,'direito']]],
['Engenharia Civil','Bacharelado',[[2023,'engenharia_civil']]],
['Pedagogia','Licenciatura',[[2021,'licenciatura_pedagogia'],[2017,old+'2017/37_PEDAGORIA_LICENCIATURA_BAIXA.pdf']]],
['Sistemas de Informação','Bacharelado',[[2021,'bacharelado_sistema_informacao']]]]
const books=[
['Matemática','Porcentagem no dia a dia','Calcule descontos, aumentos e variações sucessivas.','Comece pela base','A porcentagem indica quantas partes de cada cem você considera. Para calcular p% de um valor, multiplique esse valor por p e divida por 100.','Em um produto de R$ 80, o desconto de 15% vale R$ 12. O preço final é R$ 68.','Mudanças sucessivas','Se um preço sobe 10% e depois cai 10%, a segunda operação usa uma base maior. R$ 100 viram R$ 110 e depois R$ 99. Multiplique os fatores 1,10 e 0,90 para obter 0,99.',0],
['Linguagens','Interpretação de texto','Reconheça as relações entre orações e a intenção do autor.','Observe os conectivos','Leia primeiro a frase completa. Identifique os dois fatos que ela aproxima. Pergunte se um deles explica o outro, se ambos se somam ou se há uma expectativa contrariada.','“Apesar da chuva, o jogo continuou.” A chuva poderia impedir a partida. A expressão “apesar de” introduz uma concessão.','Teste uma substituição','Troque o conectivo por outro com o mesmo sentido. “Embora chovesse, o jogo continuou” preserva a relação original. Com “porque”, a chuva passaria a ser a causa da continuação.',1],
['Computação','Busca binária','Entenda o que torna uma busca logarítmica.','Ordenação e intervalo','Em uma lista ordenada, compare o alvo com o elemento central. Se o alvo for menor, descarte o centro e a metade direita. Se for maior, faça o inverso.','Para encontrar 13 em [2, 4, 7, 9, 13], compare com 7. Restam [9, 13]. Comparando com 9, sobra apenas 13.','Quando parar','Pare quando encontrar o alvo ou quando o limite inferior ultrapassar o superior. Como o intervalo cai pela metade a cada passo, dobrar o tamanho da lista acrescenta aproximadamente uma comparação no pior caso.',3]]
const colors=['#2253ac','#604d9f','#257775','#365e9a','#764c77']
const volumes=[
 ['ENEM 2023','enem','1º dia · Caderno azul',root+'enem/provas_e_gabaritos/2023_PV_impresso_D1_CD1.pdf',0],
 ['ENADE 2021',7,'Ciência da Computação',inep+'2021_PV_bacharelado_ciencia_computacao.pdf',1],
 ['POSCOMP 2024',11,'Exame de pós-graduação','https://www.sbc.org.br/wp-content/uploads/2025/02/0905.001_Exame_POSCOMP_2024.pdf',2],
 ['ENADE 2017',5,'Ciência da Computação',old+'2017/03_CIE_COM_BACHAREL_BAIXA.pdf',1],
 ['POSCOMP 2023',10,'Exame de pós-graduação','https://www.sbc.org.br/wp-content/uploads/2025/02/0761.001_Exame_POSCOMP_2023.pdf',2]]
const signs=['M5 3h10l4 4v14H5ZM14 3v5h5M8 12h8M8 16h6','M2 9l10-5 10 5-10 5ZM6 12v5q6 5 12 0v-5M22 9v7','M4 4h16v13H4zM2 20h20M10 8l-2 2 2 2m4-4 2 2-2 2','M2 9l10-6 10 6ZM5 12v6m5-6v6m4-6v6m5-6v6M2 21h20','M2 3h20v14H2ZM12 17v5M6 22l3-5m9 5-3-5M6 8h10m-10 4h6']
const tiles=()=>'<div class=paths>'+[0,1,3,2,4].map(i=>`<button class=path onclick="family(${i})">${icon('<path d="'+signs[i]+'"/>')}${arrow}<strong>${data[i][0]}</strong><small>${data[i][1]}</small></button>`).join('')+'</div>'
let front=0
function rotateFan(step=0){
 front=(front+step+volumes.length)%volumes.length
 const wrap=document.querySelector('.pile')
 const v=volumes[front]
 const oldRects=new Map([...wrap.children].map(b=>[b.dataset.num,b.getBoundingClientRect()]))
 wrap.innerHTML=[-1,1,0].map(n=>{let k=(front+volumes.length+n)%volumes.length,x=volumes[k];return `<button class="doc pos${n}" data-num="${k}" aria-label="Abrir ${x[0]} · ${x[2]}" onclick="openDoc(${k})"><img src="${x[1]}.webp" alt=""></button>`}).join('')
 if(step&&!matchMedia('(prefers-reduced-motion:reduce)').matches)for(const el of wrap.children){
 let last=oldRects.get(el.dataset.num),now=el.getBoundingClientRect()
 el.animate(last?[{translate:(last.x-now.x)+'px '+(last.y-now.y)+'px'},{translate:'0 0'}]:[{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:380,easing:'cubic-bezier(.2,.7,.2,1)'})}
 document.querySelector('.nameplate').innerHTML='<b>'+v[0]+'</b> · '+v[2]
}
function openDoc(k){
 let v=volumes[k];modal.className='original';modal.setAttribute("aria-label",v[0])
 modal.innerHTML=`<div class=row><h2>${v[0]}</h2><button aria-label="Fechar" onclick="modal.close()">✕</button></div><p class=muted>${v[2]}</p><img src="${v[1]}.webp" alt="Capa de ${v[0]}"><div class="row actions">${k<2?'<button class=primary onclick="readQ('+startAt(cadernos[k===0?6:5])+')">Resolver questões</button>':''}<button class=link onclick="family(${v[4]},true)">Ver edições</button><a class=link href="${v[3]}" target=_blank rel=noopener>PDF oficial</a></div>`
 modal.showModal()
}
function home(){scope=-1;show(`<section class=opening><div class=intro><h1>Estude com<br><em>provas oficiais.</em></h1><p>Explore edições anteriores, resolva questões e revise com apostilas por assunto.</p>${search('Buscar prova ou assunto')}<div class=quick>Isso já caiu? ${['Porcentagem','Sertão','Busca binária'].map(t=>`<button onclick="term.value=this.innerText;findNow(true)">${t}</button>`).join('')}</div></div><div class=showcase><div class=pile></div><div class=flipper><button aria-label="Capa anterior" onclick="rotateFan(-1)">${arrow}</button><button aria-live=polite class=nameplate onclick="openDoc(front)"></button><button aria-label="Próxima capa" onclick="rotateFan(1)">${arrow}</button></div></div></section><div id=results></div><div id=collection>${state.last!=null?heading('Continuar estudando','Meu caderno','saved()')+entry(state.last):''}${heading('Explorar por prova','Todas as provas','catalog()')}${tiles()}<h2 class=bar>Como cai</h2>${articleIndex()}${heading('Questões comentadas','Ver treinos','practices()')}<div class=homesets>${bookRow(cadernos[6])}${bookRow(cadernos[5])}</div>${heading('Apostilas','Ver apostilas','guides()')}${notes()}</div>`);rotateFan()}
const heading=(label,action,call)=>`<div class="row bar"><h2>${label}</h2><button class=link onclick="${call}">${action} ${arrow}</button></div>`
function item(a,b,fn,i=0){return `<button class=result onclick="${fn}"><div class=dot style="background:${colors[i]}"></div><span><strong>${a}</strong><small>${b}</small></span>${arrow}</button>`}
const courseItem=i=>item(courses[i][0],'ENADE · '+courses[i][1]+' · '+courses[i][2].map(v=>v[0]).join(' · '),'course('+i+')',1)
function catalog(){scope=-1;show(`<section class=section>${back}<h1>Todas as provas</h1>${search('Buscar prova, curso ou ano')}<div id=results></div><div id=collection>${tiles()}<h2 class=bar>Como cai</h2>${articleIndex()}<h2 class=bar>Cursos do ENADE</h2><div class=sheet>${arr(courses.length,courseItem)}</div></div></section>`)}
function notes(ids=[0,1,2]){return '<div class=notes>'+ids.map(i=>`<button class=note onclick="guide(${i})">${icon('<path d="M12 6Q6 2 2 4V19Q6 17 12 21Q18 17 22 19V4Q18 2 12 6V21"/>')} <span class=muted>${books[i][0]}</span><b>${books[i][1]}</b><small>${books[i][2]}</small></button>`).join('')+'</div>'}
function guides(){scope=-2;show(`<section class=section>${back}<h1>Apostilas</h1><p class=sub>Leituras curtas com exemplos e uma questão para praticar.</p>${search('Buscar matéria ou assunto')}<div id=results></div><div id=collection>${notes()}</div></section>`)}
function guide(i){let a=books[i];show(`<div class="section reader"><button onclick="guides()">← Apostilas</button><article class="paper material section"><div class=eyebrow>${a[0]}</div><h1 class=smalltitle>${a[1]}</h1><h2>${a[3]}</h2><p>${a[4]}</p><p class=example>${a[5]}</p><h2>${a[6]}</h2><p>${a[7]}</p><button class=primary onclick="readQ(${a[8]})">Praticar com uma questão →</button></article></div>`)}
function pdf(title,url){modal.className='pdf';modal.setAttribute('aria-label',title);modal.innerHTML=`<div class=row><h2>${title}</h2><button aria-label="Fechar" onclick="modal.close()">✕</button></div><a href="${url}" target="_blank" rel="noopener">Abrir PDF original do Inep ↗</a><iframe title="${title}" src="${url}#page=1&view=FitH"></iframe>`;modal.showModal()}
function resource(t,y,file){let url=file.startsWith('https')?file:inep+y+'_PV_'+file+'.pdf';return item(t+' · '+y,'Inep · Prova oficial em PDF',`pdf('${t} · ${y}','${url}')`,1)}
function course(j){if(j===1)return family(1,true);scope=1;let [name,type,years]=courses[j];show(`<section class=section><button onclick="family(1)">← Cursos do ENADE</button><h1>${name}</h1><p class=sub>ENADE · ${type}</p><h2 class=bar>Edições disponíveis</h2>${years.map(([y,file])=>resource(name,y,file)).join('')}<button class="pill section" onclick="family(1)">Escolher outro curso</button></section>`)}
function posPdfs(){return '<h2 class=bar>Provas em PDF</h2>'+['https://raw.githubusercontent.com/amimaro/Provas-POSCOMP/d054d1578c8dfe064933175bf366be4ee7d8b86c/2025/caderno_2025.pdf','https://www.sbc.org.br/wp-content/uploads/2025/02/0905.001_Exame_POSCOMP_2024.pdf','https://www.sbc.org.br/wp-content/uploads/2025/02/0761.001_Exame_POSCOMP_2023.pdf'].map((url,i)=>'<a class=result target="_blank" rel="noopener" href="'+url+'"><span>POSCOMP '+(2025-i)+'<small>'+(i?'SBC':'Cópia do acervo no GitHub')+'</small></span>↗</a>').join('')}
function family(i,skip=false){scope=i;let d=data[i],ed=editions[i]
if(i===1&&!skip)return show(`<section class=section>${back}<h1>ENADE</h1><p class=sub>Escolha o curso para ver suas edições.</p>${search('Buscar curso, modalidade ou ano')}<div id=results></div><div id=collection class=sheet>${arr(courses.length,courseItem)}</div></section>`)
let fan=i===0?'<button class=single onclick="openDoc(0)"><img src="enem.webp" alt="ENEM 2023 · Caderno azul"></button>':photos[i]?`<div class=fan>${ed.map((y,j)=>`<button style="--n:${j-1};--d:${Math.abs(j-1)};z-index:${j==1?3:1}" aria-label="Ver ${y}" onclick="land(${j})"><img class=cover src="${photos[i][j]}.webp" alt=""></button>`).reverse().join('')}</div>`:''
show(`<section class=section>${i==1?'<button onclick="family(1)">← Cursos do ENADE</button>':back}<div class="${fan?'split':''}"><div><h1>${d[0]}</h1><p class=sub>${d[6]}</p>${i<2?'<button class=primary onclick="readQ('+startAt(cadernos[i===0?6:5])+')">Resolver questões de '+(i===0?'2023':'2021')+'</button>':photos[i]?'<button class=primary onclick="land()">Escolher uma prova ↓</button>':''}</div>${fan}</div><div class="row bar"><h2>Isso já caiu?</h2>${search('Buscar nesta coleção')}</div><div id=results></div><div id=collection>${i===0?'<h2 class=bar>Provas oficiais</h2>'+ed.map(y=>resource('ENEM · 1º dia · Azul',y,root+'enem/provas_e_gabaritos/'+y+'_PV_impresso_D1_CD1.pdf')).join(''):''}${photos[i]?'<p class=sub>Selecione uma capa para abrir o caderno oficial.</p><div class=shelf>'+ed.map((y,j)=>`<button onclick="edition(${i},${j})"><img class=cover src="${photos[i][j]}.webp" alt=""><b>${y}</b></button>`).join('')+'</div>':''}${i===1?'<h2 class=bar>Provas oficiais</h2>'+courses[1][2].filter(y=>y[1]).map(([y,f])=>resource('Computação',y,f)).join(''):''}${i===2?posPdfs():''}<h2 class=bar>Treino autoral</h2>${arr(3,j=>entry(i*3+j))}</div></section>`)}
function findNow(submit=false){let q=norm(term.value.trim());document.querySelector('.opening')?.classList.toggle('searching',!!q);collection.hidden=!!q;results.innerHTML='';if(!q){term.focus();return}if(submit)term.blur();
let matches=s=>q.split(/\s+/).every(w=>norm(s).includes(w)),each=(a,f)=>a.map((v,k)=>f(v,k)?k:-1).filter(k=>k>=0),out=''
if(scope===-1)out+=each(data,v=>matches(v[0]+' '+v[1]+' '+v[6])).map(i=>item(data[i][0],data[i][1],'family('+i+')',i)).join('')
let isCourses=scope===1&&collection.classList.contains('sheet')
if(scope===-1||isCourses)out+=each(courses,v=>matches('ENADE '+v.flat(2).filter(x=>typeof x=='number'||x===v[0]||x===v[1]).join(' '))).map(courseItem).join('')
if(scope===-1||scope===0)out+=editions[0].filter(y=>matches('ENEM '+y+' azul 1º dia')).map(y=>resource('ENEM · 1º dia · Azul',y,root+'enem/provas_e_gabaritos/'+y+'_PV_impresso_D1_CD1.pdf')).join('')
if(!isCourses&&scope!==-2){out+=volumes.map((v,k)=>v[4]!==0&&(scope===-1||scope===v[4])&&matches(v[0]+' '+v[2])?item(v[0],'Prova oficial · '+v[2],'openDoc('+k+')',v[4]):'').join('')}
if(scope!==-2&&!isCourses){let real=questionsAll.map((q,k)=>k).filter(k=>k>=15&&(scope===-1||scope===bookFor(k).family)&&matches([fmt(k),questionsAll[k].stem.replace(/<[^>]*>/g,' '),questionsAll[k].topic,bookFor(k).subtitle].join(' ')));if(real.length)out+='<h2 class=bar>Questões oficiais</h2>'+real.map(entry).join('');let ids=each(questions,(v,k)=>{let i=Math.floor(k/3);return (scope===-1||scope===i)&&matches([fmt(k),data[i][6],data[i][7+k%3],v[0],v[1]].join(' '))});if(ids.length)out+='<h2 class=bar>Questões de treino</h2>'+ids.map(entry).join('')}
if(scope===-1){
 const suggestions=articleIndex(a=>matches(a.title+' '+a.query))
 if(suggestions)out+='<h2 class=bar>Como cai</h2>'+suggestions
}
if(scope<0){let ids=each(books,v=>matches('apostilas '+v.slice(0,3).join(' ')));if(ids.length)out+='<h2 class=bar>Apostilas</h2>'+notes(ids)}
results.innerHTML='<div class="row bar"><b>Resultados da busca</b><button onclick="term.value=\'\';findNow()">Limpar ×</button></div>'+(out||'<p class=sub>Nenhum resultado nesta amostra. Tente outro termo.</p>')}

function edition(i,j){
 if(i===1&&j===0)return readQ(startAt(cadernos[5]))
 if(i===1&&j===1)return openDoc(3)
 if(i===1)return pdf('Computação 2014',courses[1][2][2][1])
 if(j>0)return openDoc(j===1?2:4)
 const a=document.querySelector('.shelf ~ a');if(a)a.click()
}
let swipeOrigin
document.addEventListener('touchstart',e=>{
 const t=e.touches[0]
 swipeOrigin=e.target.closest('.pile')&&e.touches.length===1?[t.clientX,t.clientY]:null
},{passive:true})
document.addEventListener('touchend',e=>{
 if(!swipeOrigin)return
 const t=e.changedTouches[0],x=t.clientX-swipeOrigin[0],y=t.clientY-swipeOrigin[1]
 swipeOrigin=null
 if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.5){if(e.cancelable)e.preventDefault();rotateFan(x<0?1:-1)}
},{passive:false})
