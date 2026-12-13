import {Component, computed, signal, ElementRef, inject, ViewEncapsulation, HostListener, viewChild} from '@angular/core';
import {itens} from './questoes';
import {SessaoLocal, opcao} from './sessao-local';
import {media} from './media';

type Tela = 'inicio' | 'prova' | 'leitura' | 'fim';
type Painel = 'indice' | 'original' | 'excluir';
@Component({
  selector:'cc-retratos', standalone:true, encapsulation:ViewEncapsulation.ShadowDom,
  templateUrl:'./retratos.component.html', styleUrl:'./retratos.component.css'
})
export class RetratosComponent {
  private host = inject(ElementRef<HTMLElement>);
  private modal = viewChild.required<ElementRef<HTMLDialogElement>>('modal');
  private viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
  readonly img = media;
  readonly letras = 'ABCDE';
  readonly itens = itens;
  readonly tela = signal<Tela>('inicio');
  readonly painel = signal<Painel>('indice');
  private readonly local = new SessaoLocal();
  readonly salvo = this.local.salvo;
  readonly sessao = this.local.sessao;
  readonly idx = computed(()=>this.sessao().indice);
  readonly q = computed(()=>itens[this.idx()]);
  readonly marcada = computed(()=>this.sessao().marcadas[this.idx()]);
  readonly historico = computed(()=>this.sessao().respostas);
  readonly atual = computed(()=>this.historico()[this.idx()].at(-1) ?? -1);
  readonly corrigida = computed(()=>this.atual()>=0 && !this.sessao().refazendo[this.idx()]);
  readonly respondidas = computed(()=>this.historico().filter(a=>a.length).length);
  readonly completa = computed(()=>this.respondidas()===itens.length && !this.sessao().refazendo.some(Boolean));
  readonly emCurso = computed(()=>!!this.respondidas() || this.sessao().marcadas.some(v=>v!==null) || this.idx()>0);
  readonly acertos = computed(()=>this.historico().filter((a,i)=>a.at(-1)===itens[i].key).length);
  readonly tentativas = computed(()=>this.historico().reduce((n,arr)=>n+arr.length,0));
  readonly foco = signal(0);
  readonly comentario = computed(()=>this.q().comment[this.foco()]);
  readonly trecho = computed(()=>{
    const p=this.q().passage, frase=this.comentario().phrase;
    const n=p.indexOf(frase);
    const sentence=p.slice(0,n).lastIndexOf('. ')+2;
    const end=p.indexOf('.',n+frase.length);
    const left=sentence>1?sentence:0;
    const right=end<0?p.length:end+1;
    return [p.slice(left,n),frase,p.slice(n+frase.length,right)];
  });
  readonly comparar = computed(()=>this.atual()!==this.q().key && this.foco()!==this.q().key);
  readonly proxima = computed(()=>{
    for (let k=1;k<=itens.length;k++) {
      const i=(this.idx()+k)%itens.length;
      if(!this.historico()[i].length || this.sessao().refazendo[i]) return i;
    }
    return -1;
  });
  readonly revisar = computed(()=>this.historico().findIndex((a,i)=>a.length>0 && a.at(-1)!==itens[i].key));
  readonly zoom = signal(false);
  readonly destaque = computed(()=> [
    'M216 589 Q257 583 355 594',
    'M252 548 Q333 539 531 555',
    'M249 550 Q288 538 344 545 T529 556',
    'M481 599 Q526 593 566 602 M219 632 Q286 628 370 635',
    'M347 551 Q417 545 529 554'
  ][this.foco()]);

  ir(t:Tela){
    this.fechar();
    this.tela.set(t);
    const viewport=this.viewport().nativeElement;
    viewport.scrollTop=0;
    requestAnimationFrame(()=>{
      viewport.scrollTop=0;
      viewport.querySelector<HTMLElement>('h1')?.focus({preventScroll:true});
    });
  }
  abrir(i:number, verProva=false){
    if(!itens[i]) return;
    this.local.guardar(p=>p.indice=i);
    if(this.corrigida() && !verProva) this.lerResposta();
    else this.ir('prova');
  }
  retomar(){
    if(this.completa())this.ir('fim');
    else this.abrir(this.idx());
  }
  marcar(j:number){
    if(this.corrigida() || !opcao(j))return;
    this.local.guardar(p=>p.marcadas[p.indice]=j);
  }
  confirmar(){
    if(this.tela()!=='prova')return;
    if(!this.corrigida()){
      const j=this.marcada();
      if(j===null)return;
      this.local.guardar(p=>{
        p.respostas[p.indice].push(j);
        p.refazendo[p.indice]=false;
      });
    }
    this.lerResposta();
  }
  // O recorte parte das coordenadas do bordado na prova e termina no enquadramento da pista.
  lerResposta(){
    const panel=this.viewport().nativeElement;
    const anterior=panel.querySelector('.fabric svg')?.getBoundingClientRect();
    this.foco.set(this.atual());
    this.ir('leitura');
    if(!anterior || anterior.bottom<=0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    requestAnimationFrame(()=>{
      const destino=panel.querySelector<SVGSVGElement>('.detail');
      if(!destino)return;
      const rect=destino.getBoundingClientRect();
      const px=anterior.width/490;
      const x=anterior.x + (166-116)*px-rect.x;
      const y=anterior.y + (397-54)*px-rect.y;
      const k=px*418/rect.width;
      destino.animate([
        {transform:'translate('+x+'px,'+y+'px) scale('+k+')',clipPath:'inset(-128% -5% -60% -12%)'},
        {transform:'none',clipPath:'inset(0% 0% 0% 0%)'}
      ],{duration:670, easing:'cubic-bezier(.24,.72,.19,1)'});
    });
  }
  avanca(){
    if(this.proxima()<0)this.ir('fim');
    else this.abrir(this.proxima());
  }
  refazer(i:number){
    this.local.guardar(p=>{
      p.refazendo[i]=true;
      p.marcadas[i]=null;
    });
    this.abrir(i);
  }
  limpar(){
    this.local.limpar();
    this.ir('inicio');
  }
  mostrar(p:Painel){
    this.painel.set(p);
    this.zoom.set(false);
    const d=this.modal().nativeElement;
    if(!d.open)d.showModal();
    requestAnimationFrame(()=>d.querySelector('button')?.focus({preventScroll:true}));
  }
  fechar(){
    const d=this.modal().nativeElement;
    if(d.open)d.close();
  }
  @HostListener('window:keydown',['$event'])
  atalhos(e:KeyboardEvent){
    if(e.altKey || e.ctrlKey || e.metaKey || e.repeat || this.modal().nativeElement.open)return;
    const ativo=this.host.nativeElement.shadowRoot?.activeElement;
    if(this.tela()==='prova'){
      if(/^[abcde]$/i.test(e.key))this.marcar(this.letras.indexOf(e.key.toUpperCase()));
      if(e.key==='Enter' && (!(ativo instanceof HTMLButtonElement) || ativo.hasAttribute('data-alt'))){
        e.preventDefault();this.confirmar();
      }
    }
    if(e.key==='Escape' && this.tela()!=='inicio'){
      if(this.tela()==='leitura')this.abrir(this.idx(),true);
      else this.ir('inicio');
    }
  }
}
