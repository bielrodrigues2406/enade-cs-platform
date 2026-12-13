import {signal} from '@angular/core';
import {itens} from './questoes';

interface Progresso {
  respostas:number[][];
  marcadas:(number|null)[];
  indice:number;
  refazendo:boolean[];
}

const chave = 'cc:retratos:enem-2023-azul:v1';
function inicio():Progresso {
  return {respostas:itens.map(()=>[]), marcadas:itens.map(()=>null), indice:0, refazendo:itens.map(()=>false)};
}
export const opcao = (n:number) => Number.isInteger(n) && n>=0 && n<5;

// Escopo por instância. A troca pelo adaptador autenticado fica restrita a esta fronteira.
export class SessaoLocal {
  readonly salvo = signal(true);
  private readonly estado = signal(this.ler());
  readonly sessao = this.estado.asReadonly();

  private ler():Progresso {
    try {
      const p:Progresso=JSON.parse(localStorage.getItem(chave) ?? 'null');
      if (p && Number.isInteger(p.indice) && itens[p.indice] &&
        [p.respostas,p.marcadas,p.refazendo].every(a=>Array.isArray(a) && a.length===itens.length) &&
        itens.every((_,i)=>Array.isArray(p.respostas[i]) && p.respostas[i].every(opcao) &&
          (p.marcadas[i]===null || opcao(p.marcadas[i]!)) && typeof p.refazendo[i]==='boolean')) return p;
    } catch { this.salvo.set(false); }
    return inicio();
  }

  guardar(edit:(p:Progresso)=>void){
    const p=structuredClone(this.sessao());
    edit(p);
    this.estado.set(p);
    try {localStorage.setItem(chave,JSON.stringify(p));this.salvo.set(true);}
    catch {this.salvo.set(false);}
  }

  limpar(){
    this.estado.set(inicio());
    try {localStorage.removeItem(chave);} catch {this.salvo.set(false);}
  }
}
