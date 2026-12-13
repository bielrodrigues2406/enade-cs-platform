const questionsAll = [...questions.map(([topic,body,options,correct,why],i)=>({topic,stem:'<p>'+body+'</p>',opts:options.split('|'),correct,why,errors:authorErrors[i],no:1+i%3})),...enade,...enem]
const cadernos = [
 ...data.map(([title],i)=>({title,subtitle:'Treino autoral',slug:'treino-'+i,ids:[0,1,2].map(n=>n+3*i),family:i})),
 {title:'ENADE 2021',subtitle:'Ciência da Computação',ids:enade.map((_,i)=>15+i),slug:'enade-2021',pdf:volumes[1][3],key:inep+'2021_GB_bacharelado_ciencia_computacao.pdf',cover:'7.webp',family:1},
 {title:'ENEM 2023',subtitle:'Ciências Humanas',ids:enem.map((_,i)=>23+i),slug:'enem-2023',pdf:volumes[0][3],key:root+'enem/provas_e_gabaritos/2023_GB_impresso_D1_CD1.pdf',cover:'enem.webp',family:0}
]
const bookFor=k=>cadernos.find(b=>b.ids.includes(Number(k)))
const fmt=k=>bookFor(k).title+' · '+(bookFor(k).pdf?'Questão '+questionsAll[k].no:'Treino autoral')
const num=k=>String(questionsAll[k].no).padStart(2,'0')
const answered=k=>state.answers[k]!=null
const right=k=>answered(k)&&state.answers[k]===questionsAll[k].correct
const savedQ=k=>state.stars.includes(k)
const $=s=>document.querySelector(s)
const symbols={
 quit:'M14 5l-7 7 7 7',next:'M9 5l7 7-7 7',cross:'M6 6l12 12M6 18L18 6',
 mark:'M6 3h12v18l-6-4-6 4z',tick:'M4 13l5 5L20 6',orig:'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h5',
 note:'M5 7V4h8M5 7v13h15v-9M9 15l1-4L19 2l3 3-9 9z',
 cut:'M17.2 6C15.7 3 7 3 7 7.2c0 1.4.9 2.2 2.6 2.8M6.5 17.4C8.8 21 17 20.4 17 16.4c0-1.3-1-2-2.2-2.4M3 12h18',
 sheet:'M4 4h16v16H4zM4 9h16m-16 5h16M10 4v16',
 undo:'M4 4v6h6M4 10a8 8 0 1 1 1 7',sliders:'M3 6h4m4 0h10M3 17h10m4 0h4M7 3h4v6H7zm6 11h4v6h-4z',
 down:'M5 9l7 7 7-7',expand:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',book:'M3 4q5-1 9 2 4-3 9-2v15q-5-1-9 2-4-3-9-2zM12 6v15'
}
const ico=id=>icon('<path d="'+symbols[id]+'"/>').replace('<svg','<svg aria-hidden="true"')
const linkQ=k=>'#'+bookFor(k).slug+'/'+questionsAll[k].no
const message=k=>answered(k)?right(k)?'Acertou':'Errou':state.drafts[k]!=null?'Rascunho':'Em branco'
Object.assign(state,{drafts:state.drafts||{},cuts:state.cuts||{},notes:state.notes||{},attempts:state.attempts||{},size:state.size??1})
for(const k in state.answers)if(!state.attempts[k])state.attempts[k]=[state.answers[k]]
function entry(k){
 let q=questionsAll[k]
 return `<button class="result sessionItem" onclick="readQ(${k})"><span><small>${fmt(k)}</small><strong>${q.topic}</strong></span><span class="status ${answered(k)?right(k)?'yes':'no':''}">${message(k)}</span>${ico('next')}</button>`
}
function startAt(b){return b.ids.find(k=>!answered(k))??b.ids[0]}
function bookRow(b){
 let count=b.ids.filter(answered).length
 return `<div class=bookrow><button onclick="readQ(${startAt(b)})"><img src="${b.cover}" alt=""><span><b>${b.title}</b> ${b.subtitle}<small>${count?count+' de '+b.ids.length+' respondidas':b.ids.length+' questões oficiais'}</small></span></button><button class=link onclick="${count===b.ids.length?'summary('+b.ids[0]+')':'readQ('+startAt(b)+')'}">${count===b.ids.length?'Gabarito':count?'Continuar':'Resolver'}</button></div>`
}
function practices(){
 scope=-3
 show(`<section class="section compact">${back}<h1>Questões</h1><p class=sub>Seleções de provas do Inep. Os comentários são experimentais, gerados por IA e aguardam revisão.</p>${[5,6].map(i=>bookRow(cadernos[i])).join('')}
 <h2 class=bar>Treinos autorais</h2>${cadernos.slice(0,5).map(b=>item(b.title,'3 questões · '+b.ids.map(k=>questionsAll[k].topic).join(', '),'readQ('+startAt(b)+')')).join('')}</section>`)
}
function saved(){
 let keys=Object.keys(state.answers).map(Number),notes=Object.keys(state.notes).map(Number).filter(k=>state.notes[k].trim())
 show(`<section class="section compact">${back}<h1>Meu caderno</h1><p class=sub>${persist?'Progresso salvo neste navegador.':'O navegador não permitiu salvar. O progresso vale apenas nesta sessão.'}</p>
 ${state.last!=null?'<h2 class=bar>Retomar</h2>'+entry(state.last):'<button class=primary onclick="practices()">Escolher questões</button>'}
 ${[['Para revisar',keys.filter(k=>!right(k))],['Marcadas',state.stars],['Anotações',notes],['Respondidas',keys]].map(([s,ids])=>ids.length?'<h2 class=bar>'+s+'</h2>'+ids.map(entry).join(''):'').join('')}</section>`)
}
function launch(k){
 const ex=bookFor(k)
 return `<div class=runhead><div class=runwidth><button class=returnbtn onclick="exitRun()" aria-label="Sair da resolução">${ico('quit')}</button>
 <div class=runname>${ex.cover?'<img alt="" src="'+ex.cover+'">':''}<div><b>${ex.title}</b><span>${ex.subtitle}</span></div></div>
 <div class=topcontrols>
 <button onclick="reading()" aria-label="Tamanho do texto" title="Tamanho do texto"><b>Aa</b></button>
 <button class=mobilesheet onclick="sheet()">${ico('sheet')} Folha</button>
 <button class=desktoponly onclick="saved()">${ico('mark')} Meu caderno</button>
 </div></div></div>`
}
function exitRun(){
 if(history.state?.fromList)history.back()
 else practices()
}
function readQ(k){
 current=Number(k);if(state.review&&!state.review.includes(current))delete state.review
 pick=state.drafts[k]??null
 state.last=current;save()
 modal.close();modal.className=''
 document.body.classList.add('studying')
 paint()
}
function paint(jump='top'){
 let k=current,b=bookFor(k),q=questionsAll[k],n=b.ids.indexOf(k),done=answered(k),old=scrollY
 let doneAll=b.ids.every(answered)
 const reviewing=state.review?.includes(k)
 const another=reviewing && state.review.some(n=>n!==k)
 document.title='Questão '+num(k)+' • '+b.title+' | Caderno'
 app.innerHTML=launch(k)+`<div class=desk><div class=slip>
 <div class=questionhead><h1 tabindex="-1">Questão ${num(k)}</h1><div class=tools>
 ${q.img?`<button onclick="original()" title="Ver questão original">${ico('orig')} Original</button>`:''}
 <button id=markIt onclick="mark()" aria-label="Marcar para revisar" title="Marcar para revisar" aria-pressed="${savedQ(k)}">${ico('mark')}</button></div></div>
 <article id=exercise style="--body-size:${[1.04,1.17,1.32,1.48][state.size]}rem">
 <div class=stem>${q.stem}</div>
 <div class="alternatives ${q.no===34?'vectors':''}" role=group aria-label="Alternativas">${choices()}</div>
 <div class=under><button onclick="notePad()">${ico('note')} <span id=notelabel>${state.notes[k]?.trim()?'Minha anotação':'Anotar'}</span></button>
 ${done?'<button onclick="retry()">'+ico('undo')+' Refazer</button>':'<span>'+ico('cut')+' Riscar opção</span>'}</div>
 ${done?feedback():''}
 </article></div>
 <aside id=side>${answersPanel()}</aside></div>
 <div class=dock><div class=runwidth>
 <div class=movepair><button aria-label="Questão anterior" title="Anterior (←)" ${n===0?'disabled':''} onclick="moveQ(-1)">${ico('quit')}</button><button onclick="sheet()" aria-label="Abrir folha de respostas">${n+1} de ${b.ids.length}</button><button aria-label="Avançar uma questão" title="Próxima (→)" ${n===b.ids.length-1?'disabled':''} onclick="moveQ(1)">${ico('next')}</button></div>
 <div class=dockright>${done&&reviewing?`<button class=primary onclick="nextReview()">${another?'Próximo erro':'Ver gabarito'}</button>`:done?`<button id=check class=primary onclick="advance()">${n<b.ids.length-1?'Próxima questão':doneAll?'Ver gabarito':'Ver pendentes'}</button>`:`<button class=skip onclick="advance()">${n<b.ids.length-1?'Pular':'Resumo'}</button><button id=check class=primary onclick="answer()" ${pick==null?'disabled':''}>Confirmar</button>`}</div>
 </div></div>`
 oficina.init()
 if(jump==='feedback'){
  const target=$('#explain')
  target.focus({preventScroll:true})
  target.scrollIntoView({block:'start'})
 }else if(jump==='keep')scrollTo(0,old)
 else {scrollTo(0,0);$('.questionhead h1').focus({preventScroll:true})}
}
function choices(){
 const k=current,q=questionsAll[k],done=answered(k),sel=done?state.answers[k]:pick
 const label=q.no===34?'<div class=vectorlabels aria-hidden="true">'+[...'ABCDEFG'].map(c=>'<span>'+c+'</span>').join('')+'</div>':''
 return label+q.opts.map((s,j)=>{
 let hit=sel===j,correct=j===q.correct,cut=!done&&state.cuts[k]?.includes(j)
 const status=done?(correct?'keyed':hit?'miss':''):(hit?'chosen':cut?'struck':'')
 let tag=done?(correct?hit?'Sua resposta, correta':'Gabarito':hit?'Sua resposta, incorreta':''):''
 return `<div class="answerline ${status}"><button class=opt ${done?'disabled':''} aria-pressed="${hit}" onclick="choose(${j})">
 <span class=letter>${letters[j]}</span><span class=optiontext>${q.no===34&&q.img?'<span class=costs>'+s.match(/[A-G]: -?\d+/g).map(c=>'<span><span class=sr>'+c.slice(0,2)+'</span>'+c.slice(3)+'</span>').join('')+'</span>':esc(s)}
 ${tag?'<small>'+tag+'</small>':''}</span></button>
 ${done?tag?ico(correct?'tick':'cross'):'':`<button class=cut title="${cut?'Restaurar':'Riscar'} alternativa ${letters[j]}" aria-label="${cut?'Restaurar':'Riscar'} alternativa ${letters[j]}" onclick="strike(${j})" aria-pressed="${!!cut}">${ico('cut')}</button>`}</div>`
 }).join('')
}
function updateSelection(j,focus){
 state.drafts[current]=pick;save()
 $('.alternatives').innerHTML=choices()
 $('#side').innerHTML=answersPanel()
 $('#check').disabled=pick==null
 const node=document.querySelectorAll(focus)[j]
 node?.focus({preventScroll:true})
 if(node){const r=node.getBoundingClientRect();if(r.top<$('.runhead').offsetHeight||r.bottom>innerHeight-$('.dock').offsetHeight)node.scrollIntoView({block:'center'})}
}
function choose(j){
 if(answered(current)||j>=questionsAll[current].opts.length)return
 pick=pick===j?null:j
 state.cuts[current]=(state.cuts[current]||[]).filter(n=>n!==j)
 updateSelection(j,'.opt')
}
function strike(j){
 if(answered(current))return
 let a=state.cuts[current]??=[]
 if(a.includes(j))a.splice(a.indexOf(j),1);else a.push(j)
 if(pick===j)pick=null
 updateSelection(j,'.cut')
}
function answer(){
 if(answered(current)||pick==null)return
 state.answers[current]=pick
 ;(state.attempts[current]??=[]).push(pick)
 delete state.drafts[current];delete state.cuts[current]
 save();paint('feedback')
}
function retry(){
 delete state.answers[current];pick=null;save();paint()
}
function mark(){
 if(savedQ(current))state.stars=state.stars.filter(x=>x!==current)
 else state.stars.push(current)
 save();$('#markIt').setAttribute('aria-pressed',savedQ(current))
 $('#side').innerHTML=answersPanel()
 tell(savedQ(current)?'Marcada em Meu caderno':'Marcação removida')
}
function tell(text){
 const el=$('#notice')
 el.textContent=text;el.hidden=false
 clearTimeout(tell.timer);tell.timer=setTimeout(()=>el.hidden=true,2300)
}
function moveQ(step){
 const ids=bookFor(current).ids,k=ids[ids.indexOf(current)+step]
 if(k!=null)readQ(k)
}
function advance(){
 const ids=bookFor(current).ids
 if(current!==ids.at(-1))moveQ(1)
 else summary(current)
}
function answersPanel(){
 const b=bookFor(current),ids=b.ids,done=ids.filter(answered).length
 return `<div class=answerpaper><h2>Folha de respostas</h2>
 <p>${done} de ${ids.length} respondidas</p>
 <div class=bubbles>
 ${ids.map(k=>{
 const q=questionsAll[k],val=answered(k)?state.answers[k]:state.drafts[k]
 return `<button class="brow ${k===current?'here':''}" aria-label="Questão ${num(k)}, ${message(k)} ${val!=null?letters[val]:''}${answered(k)?', gabarito '+letters[q.correct]:''}${savedQ(k)?', marcada':''}" ${k===current?'aria-current=step':''} onclick="readQ(${k})"><b>${num(k)}</b>
 ${arr(5,j=>j>=q.opts.length?'<span></span>':`<span class="bubble ${val===j?(answered(k)?right(k)?'good':'bad':'draft'):answered(k)&&j===q.correct?'gold':''}">${letters[j]}</span>`)}
 <span class=statusicon>${savedQ(k)?ico('mark'):answered(k)?ico(right(k)?'tick':'cross'):''}</span></button>`
 }).join('')}</div>
 <button class=seesummary onclick="summary(current)">Ver gabarito</button>
 <small>${ids.some(k=>!answered(k)&&state.drafts[k]!=null)?'Círculo azul indica resposta ainda não confirmada.':done===ids.length?'Todas as questões desta seleção foram respondidas.':'O gabarito aparece após confirmar cada resposta.'}</small></div>
 ${b.pdf?'<div class=sourcebar><a target=_blank rel=noopener href="'+b.pdf+'">Prova do Inep (PDF)</a></div>':''}
 <button class=helpbtn onclick="help()">Atalhos de teclado</button>`
}
function overlay(title,body,kind=''){
 modal.className='workmodal '+kind
 modal.setAttribute('aria-label',title)
 modal.innerHTML=`<div class=modaltop><h2>${title}</h2><button aria-label="Fechar" onclick="modal.close()">${ico('cross')}</button></div>`+body
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function sheet(){overlay('Questões',answersPanel(),'floatSheet')}
function help(){
 overlay('Atalhos de teclado','<dl>'+[['A a E','Selecionar ou desmarcar'],['Enter','Confirmar a alternativa em foco'],['← e →','Trocar de questão'],['M','Marcar para revisar'],['F','Abrir a folha'],['Esc','Fechar janela']].map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('')+'</dl>')
}
function reading(){
 overlay('Tamanho do texto',`<div class=typepicker>${['Pequeno','Padrão','Grande','Maior'].map((s,i)=>`<button aria-pressed="${state.size===i}" onclick="state.size=${i};save();modal.close();paint('keep')">${s} ${state.size===i?ico('tick'):''}</button>`).join('')}</div>`)
}
function original(){
 const q=questionsAll[current],b=bookFor(current)
 overlay('Questão '+num(current)+' original',`<p>${b.title} · ${q.page?'Página '+q.page:'1º dia, caderno azul'}</p><button class=zoomcontrol onclick="this.nextElementSibling.classList.toggle('large');this.innerText=this.innerText==='Ampliar'?'Ajustar':'Ampliar'">Ampliar</button><div class=scan><img src="${q.img}" alt="Recorte da questão ${q.no} do Inep" onerror="this.alt='Imagem indisponível. Abra o PDF abaixo.'"></div><a href="${b.pdf}${q.page?'#page='+q.page:''}" target="_blank" rel="noopener">Abrir prova do Inep em PDF</a>`,'originalScan')
}
function notePad(){
 overlay('Anotação da questão '+num(current),`<textarea id=memo aria-label="Anotação" placeholder="Escreva seu raciocínio…" maxlength="6000"></textarea><div class="row actions"><span class=muted id=saveNote></span><button class=primary onclick="modal.close()">Concluir</button></div>`)
 const memo=$('#memo')
 memo.value=state.notes[current]||''
 memo.oninput=()=>{state.notes[current]=memo.value;save();$('#saveNote').textContent=persist?'Salva neste navegador':'Somente nesta sessão';$('#notelabel').textContent=memo.value.trim()?'Minha anotação':'Anotar'}
 memo.focus()
}
document.addEventListener('keydown',e=>{
 if(!document.body.classList.contains('studying')||modal.open||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
 const k=e.key.toUpperCase()
 if(k==='ARROWRIGHT'||k==='ARROWLEFT'){
  if(e.target.closest('pre'))return
  e.preventDefault();moveQ(k==='ARROWLEFT'?-1:1)
 }else if(/^[A-E]$/.test(k))choose(letters.indexOf(k))
 else if(k==='M')mark()
 else if(k==='F')sheet()
 else if(k==='ENTER'&&!answered(current)&&pick!=null&&(e.target.matches('.opt[aria-pressed=true]')||e.target.matches('.questionhead h1'))){e.preventDefault();answer()}
})


function feedback(){
 const k=current,q=questionsAll[k],j=state.answers[k],ok=right(k),past=state.attempts[k]
 const other=q.opts.map((s,n)=>n===q.correct||n===j?'':`<details class=other><summary><b>${letters[n]}</b><span>${esc(s)}</span>${ico('down')}</summary><p>${q.errors[n]}</p></details>`).join('')
 return `<section id=explain tabindex="-1" aria-label="Correção">
 <div class=verdict><b class="${ok?'yes':'no'}">${ico(ok?'tick':'cross')} ${ok?'Você acertou':'Você marcou '+letters[j]}</b>
 <span>${q.img?'Gabarito do Inep':'Resposta correta'} <b>${letters[q.correct]}</b></span></div>
 ${q.no===34?compareCosts(q,j):'<p class=keyline>'+esc(q.opts[q.correct])+'</p>'}
 ${!ok?'<div class=reason><b>Por que não é '+letters[j]+'?</b>'+(q.no===34?'':'<p class=chosenText>'+esc(q.opts[j])+'</p>')+'<p>'+q.errors[j]+'</p></div>':''}
 ${oficina.view()}
 <h2>${q.title||q.topic}</h2>
 ${q.clue&&!oficina.available()?'<blockquote>'+q.clue+'</blockquote>':''}
 <p>${q.why}</p>
 ${q.no===34?'<div class=experiment id=demo>'+simulation(0)+'</div>':''}
 ${related(k)}
 <div class=others><h3>Outras alternativas</h3>${other}</div>
 ${past.length>1?'<p class=history>Tentativas nesta questão: '+past.map((v,i)=>letters[v]+(v===q.correct?' ✓':' ×')).join(' · ')+'</p>':''}
 <p class=credit>Comentário experimental de IA, sem revisão pedagógica.${q.img?' <a href="'+bookFor(k).key+'" target="_blank" rel="noopener">Conferir gabarito do Inep (PDF)</a>':''}</p>
 <button class=link onclick="scrollTo(0,0);$(\'.questionhead h1\').focus({preventScroll:true})">Reler questão</button></section>`
}
function compareCosts(q,j){
 const nums=opt=>opt.match(/-?\d+/g)
 const a=nums(q.opts[j]),b=nums(q.opts[q.correct])
 return '<table class=compare><thead><tr><th>Vértice</th>'+[...'ABCDEFG'].map(n=>'<th>'+n+'</th>').join('')+'</tr></thead><tbody>'+[a,b].map((row,i)=>'<tr><th>'+(i?'Inep':'Você')+'</th>'+row.map((c,k)=>'<td class="'+(a[k]===b[k]?'':i?'diff solution':'diff')+'">'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
function simulation(s){
 const costs=[['−1','−1','−1',0,'−1','−1','−1'],[5,9,'−1',0,5,1,'−1'],[5,9,'−1',0,4,1,2]]
 return `<div class=stages>${['Início','1ª rodada','2ª rodada'].map((t,n)=>`<button onclick="stepGraph(${n})" aria-pressed="${n===s}">${t}</button>`).join('')}</div>
 ${graph(s)}
 <table aria-label="Custo desde D"><thead><tr>${[...'ABCDEFG'].map(l=>'<th>'+l+'</th>').join('')}</tr></thead><tbody><tr>${costs[s].map((c,j)=>'<td class="'+(s&&c!==costs[s-1][j]?'changed':'')+'">'+c+'</td>').join('')}</tr></tbody></table>
 <p role=status>${['A distância de D até ele mesmo é zero. O −1 indica os vértices que ainda não foram alcançados.','Retire D. Os arcos em azul dão as primeiras estimativas de A, B, E e F. O próximo é F, com custo 1.','Retire F. Os custos de E e G mudam para 4 e 2. Pare aqui, antes de retirar G.'][s]}</p>`
}
function stepGraph(i){
 $('#demo').innerHTML=simulation(i)
 $('#demo button[aria-pressed=true]').focus({preventScroll:true})
}
function summary(k){
 delete state.review;save();current=Number(k)
 const b=bookFor(current),ids=b.ids,hits=ids.filter(right).length,wrong=ids.filter(n=>answered(n)&&!right(n)),blank=ids.filter(n=>!answered(n))
 show(`<section class="section compact score"><button class=link onclick="readQ(${current})">Voltar à questão ${num(current)}</button><h1>Gabarito</h1>
 <p class=sub>${b.title} · ${b.subtitle}</p>
 <p class=tally>${blank.length===ids.length?'Nenhuma resposta confirmada.':hits+' '+(hits===1?'acerto':'acertos')+' em '+(ids.length-blank.length)+' '+(ids.length-blank.length===1?'resposta':'respostas')+'.'} ${blank.length?(blank.length===1?'Falta 1 questão.':'Faltam '+blank.length+' questões.'):''}</p>
 <div class=ledger><div class=columnnames><span>Questão</span><span>Você</span><span>${b.pdf?'Inep':'Resposta'}</span><span>Situação</span></div>
 ${ids.map(n=>`<button onclick="openResult(${n})"><span><b>${num(n)}</b><span>${answered(n)?questionsAll[n].topic:''}</span>${savedQ(n)?ico('mark'):''}</span><span>${letters[state.answers[n]??state.drafts[n]]||'—'}</span><span>${answered(n)?letters[questionsAll[n].correct]:'—'}</span><span class="${answered(n)?right(n)?'yes':'no':''}">${message(n)}</span></button>`).join('')}</div>
 <p class=muted>Toque numa questão para ${blank.length?'responder ou ver o comentário. O gabarito das pendentes fica oculto.':'ver o comentário e suas tentativas.'}</p>
 <div class=finish>
 ${blank.length?'<button class=primary onclick="readQ('+blank[0]+')">Continuar treino</button>':''}
 ${wrong.length?'<button class="'+(blank.length?'link':'primary')+'" onclick="repeatWrong('+wrong[0]+')">'+(wrong.length>1?'Refazer erros':'Refazer erro')+'</button>':''}
 ${!blank.length&&!wrong.length?'<button class=primary onclick="practices()">Escolher outro treino</button>':''}
 <button class=link onclick="saved()">Meu caderno</button></div>
 ${b.key?'<p class=credit><a target=_blank rel=noopener href="'+b.key+'">Ver gabarito completo do Inep (PDF)</a></p>':''}</section>`)
}
function openResult(k){readQ(k);if(answered(k)){$('#explain').focus({preventScroll:true});$('#explain').scrollIntoView({block:'start'})}}
function repeatWrong(k){state.review=bookFor(k).ids.filter(n=>answered(n)&&!right(n));reviewOne(k)}
function reviewOne(k){
 delete state.answers[k];readQ(k)
}
function nextReview(){
 state.review=state.review.filter(k=>k!==current)
 if(state.review.length)reviewOne(state.review[0]);else finishReview()
}
function finishReview(){
 delete state.review;save();summary(current)
}


let restoring=false
const screens={article,home,catalog,course,guides,guide,family,saved,practices,readQ,summary}
for(const [key,fn] of Object.entries(screens)){
 window[key]=(...params)=>{
 let next={key,params}
 if(!restoring){
  let prev=history.state
  if(prev&&document.getElementById('term'))history.replaceState({...prev,q:term.value},'')
  const inRun=key==='readQ'||key==='summary'
  const wasRun=prev?.key==='readQ'||prev?.key==='summary'
  const url=location.pathname+location.search+(key==='article'?'#como-cai/'+artigos[params[0]].slug:inRun?linkQ(params[0])+(key==='summary'?'/gabarito':''):'')
  next.fromList=inRun&&(wasRun?prev.fromList:!!prev)
  const replace=!prev||(wasRun&&inRun)||(prev.key===key&&JSON.stringify(prev.params)===JSON.stringify(params))
  history[replace?'replaceState':'pushState'](next,'',url)
 }
 fn(...params)
 }
}
function restore(route){
 restoring=true
 const [slug,n,end]=location.hash.slice(1).split('/')
 const b=cadernos.find(book=>book.slug===slug)
 const k=b?.ids.find(id=>questionsAll[id].no===Number(n))
 if(k!=null){route={key:end==='gabarito'?'summary':'readQ',params:[k],fromList:!!route?.fromList};history.replaceState(route,'')}
 if(slug==='como-cai'){
  const i=artigos.findIndex(a=>a.slug===n)
  route=i<0?null:{key:'article',params:[i]}
  history.replaceState(route,'')
 }
 if(slug==='questoes'){route={key:'practices',params:[]};history.replaceState(route,'')}
 if(!route||!Object.hasOwn(screens,route.key)){route={key:'home',params:[]};history.replaceState(route,'')}
 screens[route.key](...route.params)
 if(route.q&&document.getElementById('term')){term.value=route.q;findNow()}
 restoring=false
}
onpopstate=e=>restore(e.state)
