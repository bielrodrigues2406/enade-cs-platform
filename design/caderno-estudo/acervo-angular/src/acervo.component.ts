import {Component, ElementRef, HostListener, ViewEncapsulation, computed, signal,viewChild} from '@angular/core';
import {itens as retratos} from './retratos';
import {media} from './media';
import {Livro,Referencia,autorais,questoes,livros,familias,norm,cursos,temIndice,grafoId,vetorId} from './acervo';
type Tela='inicio'|'familia'|'curso'|'mapa'|'busca'|'questao'|'resposta'|'salvas';
type Historico={tela:Tela, scroll:number};
const chave='cc:acervo:locais:v1';
function restaurar(){
  try{
    const ids:unknown=JSON.parse(localStorage.getItem(chave)??'[]');
    if(Array.isArray(ids))return ids.filter((x):x is string=>typeof x==='string');
  }catch{}
  return [];
}

@Component({selector:'cc-acervo',standalone:true,encapsulation:ViewEncapsulation.ShadowDom,
  templateUrl:'./acervo.component.html',styleUrl:'./acervo.component.css'})
export class AcervoComponent {
  readonly media=media;
  readonly familias=familias;
  readonly itens=[...questoes,...autorais];
  readonly autorais=autorais;
  readonly indexados=temIndice;
  readonly grafoId=grafoId;
  readonly vetorId=vetorId;
  readonly anosEnem=[...new Set(livros.filter(l=>l.fam===0).map(l=>l.ano))].sort((a,b)=>a-b);
  readonly anosPos=[...new Set(livros.filter(l=>l.fam===2).map(l=>l.ano))].sort((a,b)=>a-b);
  readonly tela=signal<Tela>('inicio');
  readonly hist:Historico[]=[];
  readonly tipo=signal(0);
  readonly ano=signal(2024);
  readonly dia=signal(1);
  readonly curso=signal('');
  readonly cursoBusca=signal('');
  readonly area=signal('');
  readonly idioma=signal('Inglês');
  readonly filtro=signal(-1);
  readonly termo=signal('');
  readonly soTreino=signal(false);
  readonly limite=signal(12);
  readonly livro=signal(livros[0]);
  readonly atual=signal(questoes[0]);
  readonly marcada=signal(-1);
  readonly ciclo=signal(false);
  readonly troca=signal(false);
  readonly alvo=signal(7);
  readonly leitura=signal(-1);
  readonly retrato=computed(()=>this.atual().livro.id==='enem-2023-1'?retratos.find(r=>r.id===this.atual().numero):undefined);
  readonly evidencia=computed(()=>{
    const r=this.retrato(), item=r?.comment[this.leitura()];
    if(!r||!item)return;
    const i=r.passage.indexOf(item.phrase);
    if(i<0)return;
    const start=i>48?r.passage.indexOf(' ',i-48)+1:0;
    const end=i+item.phrase.length;
    const after=r.passage.lastIndexOf(' ',end+48);
    const stop=after>end&&end+48<r.passage.length?after:r.passage.length;
    return {...item,before:(start?'…':'')+r.passage.slice(start,i),after:r.passage.slice(end,stop)+(stop<r.passage.length?'…':'')};
  });
  readonly proxima=computed(()=>{
    const atual=this.atual();
    return this.itens.find(q=>q.livro.id===atual.livro.id&&q.numero===atual.numero+1&&q.treino);
  });
  continuar(q:Referencia){this.hist.splice(-2);this.ver(q)}
  readonly dialog=viewChild<ElementRef<HTMLDialogElement>>('zoom');
  readonly salvas=signal<string[]>(restaurar());
  readonly memorias=computed(()=>this.salvas().map(id=>[...questoes,...autorais].find(r=>r.id===id)).filter((r):r is Referencia=>!!r));
  readonly semSalvar=signal(false);
  readonly anos=computed(()=>this.tipo()===0?this.anosEnem:this.anosPos);
  readonly edicoes=computed(()=>this.anos().map(y=>livros.find(l=>l.fam===this.tipo() && l.ano===y && (this.tipo()!==0 || l.curso===this.dia()+'º dia'))!));
  readonly selecionado=computed(()=>this.edicoes()[this.anos().indexOf(this.ano())]);
  readonly totalCursos=cursos.length;
  readonly cursos=computed(()=>cursos.filter(x=>norm(x).includes(norm(this.cursoBusca()))));
  readonly provas=computed(()=>livros.filter(l=>l.fam===1&&l.curso===this.curso()).sort((a,b)=>b.ano-a.ano));
  readonly refs=computed(()=>questoes.filter(q=>q.livro.id===this.livro().id&&(!q.idioma||q.idioma===this.idioma())));
  readonly areas=computed(()=>[...new Set(this.refs().map(q=>q.area))]);
  readonly grupo=computed(()=>this.refs().filter(q=>q.area===this.area()));
  readonly resultados=computed(()=>{
    const palavras=norm(this.termo().trim()).split(/\s+/);
    const itens=this.itens;
    return itens.filter(q=>(this.filtro()===-1||q.livro.fam===this.filtro()) &&
      (!this.soTreino()||q.treino) && palavras.every(t=>q.busca.includes(t)))
      .sort((a,b)=>Number(!!b.treino)-Number(!!a.treino));
  });
  readonly pontos=[[153,28],[86,80],[219,80],[39,151],[116,151],[192,151],[269,151]];
  readonly ligacoes=[[0,1],[0,2],[1,3],[1,4],[2,5],[2,6]];
  readonly vetor=[1,3,5,7,9,11,13,15,17,19];
  readonly caminho=computed(()=>{
    const caminho:number[]=[];
    let i=0,f=this.vetor.length-1;
    while(i<=f){
      const m=Math.floor((i+f)/2);
      caminho.push(m);
      if(m===this.alvo())break;
      if(m<this.alvo())i=m+1; else f=m-1;
    }
    return caminho;
  });

  private painel=viewChild.required<ElementRef<HTMLElement>>('painel');
  private touchX=0;
  private touchY=0;
  private ir(t:Tela){
    const p=this.painel().nativeElement;
    this.hist.push({tela:this.tela(),scroll:p.scrollTop});
    this.tela.set(t);
    this.posicao(0);
  }
  private posicao(top:number){
    const p=this.painel().nativeElement;
    p.scrollTop=0;
    requestAnimationFrame(()=>{
      p.scrollTop=top;
      p.querySelector<HTMLElement>('h1')?.focus({preventScroll:true});
    });
  }
  @HostListener('window:keydown.escape')
  voltar(){
    if(this.dialog()?.nativeElement.open)return;
    const prev=this.hist.pop();
    if(!prev)return;
    this.tela.set(prev.tela);
    this.posicao(prev.scroll);
  }
  abrir(i:number){
    this.tipo.set(i);
    this.ano.set(2024);
    this.dia.set(1);
    this.cursoBusca.set('');
    this.ir('familia');
  }
  abrirCurso(nome:string){this.curso.set(nome);this.ir('curso')}
  mapa(l:Livro){
    this.livro.set(l);
    this.area.set(this.areas()[0]);
    this.idioma.set('Inglês');
    this.ir('mapa');
  }
  contar(a:string){return this.refs().filter(q=>q.area===a).length}
  busca(){
    this.filtro.set(-1);this.termo.set('');this.soTreino.set(false);this.limite.set(12);
    this.ir('busca');
  }
  escolher(i:number){this.filtro.set(i);this.limite.set(12)}
  abrirSalvas(){this.ir('salvas')}
  ver(q:Referencia){
    this.marcada.set(-1);
    this.leitura.set(-1);
    this.ciclo.set(false);this.troca.set(false);
    this.alvo.set(7);
    this.atual.set(q);
    this.ir('questao');
  }
  conferir(){
    if(this.marcada()>=0){this.leitura.set(this.marcada());this.ir('resposta')}
  }
  salvar(){
    const id=this.atual().id;
    this.salvas.update(xs=>xs.includes(id)?xs.filter(x=>x!==id):[id,...xs]);
    try{localStorage.setItem(chave,JSON.stringify(this.salvas()))}catch{this.semSalvar.set(true)}
  }
  inicioGesto(e:TouchEvent){
    this.touchX=e.touches[0].clientX;
    this.touchY=e.touches[0].clientY;
  }
  fimGesto(e:TouchEvent){
    const dx=e.changedTouches[0].clientX-this.touchX;
    const dy=e.changedTouches[0].clientY-this.touchY;
    if(Math.abs(dx)<45||Math.abs(dy)>Math.abs(dx))return;
    const y=this.anos()[this.anos().indexOf(this.ano())+(dx>0?-1:1)];
    if(y)this.ano.set(y);
  }
}
