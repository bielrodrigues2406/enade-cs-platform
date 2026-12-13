import volumes from './volumes.json';
import referencias from './referencias.json';
import {itens} from './retratos';

export const familias = [
  {nome:'ENEM',tipo:'Ensino médio'},
  {nome:'ENADE',tipo:'Graduação'},
  {nome:'POSCOMP',tipo:'Pós-graduação'},
  {nome:'Concursos',tipo:'Serviço público'}
];
export const norm = (s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export const livros=volumes.map(([id,f,y,curso,pdf,capa])=>({
  id:String(id),fam:Number(f),ano:Number(y),curso:String(curso),pdf:String(pdf),capa:String(capa)
}));
export type Livro=typeof livros[number];
export interface Atividade {
  comando:string;
  opcoes:string[];
  correta:number;
  porque:string;
  credit?:string;
  leitura?:string;
  palavras?:string;
}
export const atividades:Record<string,Atividade>={};
export const grafoId='poscomp-2024-exam/5';
export const vetorId='enade-2021-bacharelado-exam/20';
atividades[grafoId]={
  comando:'Em um grafo simples não direcionado com n vértices, a quantidade máxima de arestas é dada por n(n−1)/2. Qual é o número máximo de arestas que um grafo não direcionado G com 7 vértices pode ter sem formar um ciclo?',
  opcoes:['6.','7.','10.','11.','21.'],correta:0,palavras:'grafos árvores arestas',
  porque:'Sem ciclos, cada aresta une dois grupos antes separados. Começamos com 7 vértices isolados. Depois de 6 ligações, resta um só grupo. Tente ligar mais dois vértices.'
};
atividades[vetorId]={
  comando:'É correto o que se afirma em',
  
  opcoes:['I, apenas.','III, apenas.','I e II, apenas.','II e III, apenas.','I, II e III.'],
  correta:0,palavras:'busca binária busca linear algoritmo vetor',
  porque:'As duas funções devolvem o índice 7. A segunda busca divide o intervalo ao meio, chama a si mesma e tem menor custo no pior caso. Só I é verdadeira.'
};
for(const item of itens){
  atividades['enem-2023-1/'+item.id]={
    comando:item.stem,opcoes:item.options,correta:item.key,porque:item.comment[item.key].body,
    credit:item.credit,leitura:item.id!==46?item.passage:undefined,palavras:item.topic
  };
}
export const percursos=[
  {nome:'Língua portuguesa',comando:'Em “Embora chovesse, a prova começou no horário”, qual relação é expressa pela palavra “embora”?',
   opcoes:['Causa.','Concessão.','Finalidade.','Condição.'],correta:1,
   porque:'A chuva poderia atrasar a prova. O início no horário contraria essa expectativa. “Ainda que chovesse” preserva a mesma relação de concessão.'},
  {nome:'Raciocínio lógico',comando:'Todo processo digital recebe um número. O processo de Ana é digital. O que podemos concluir?',
   opcoes:['O processo de Ana recebeu um número.','Apenas processos digitais recebem números.','Todo processo numerado é digital.','Ana foi a primeira a protocolar um pedido.'],correta:0,
   porque:'A regra vale para todo processo digital, inclusive o de Ana. Ela nada diz sobre processos em papel ou sobre a ordem de atendimento.'},
  {nome:'Informática',comando:'Em uma planilha, qual referência mantém a coluna e a linha fixas ao copiar a fórmula?',
   opcoes:['A1','$A1','A$1','$A$1'],correta:3,
   porque:'O primeiro cifrão fixa a coluna A. O segundo fixa a linha 1. Ao copiar a fórmula, a referência continua apontando para a mesma célula.'}
];
export interface Referencia {
  livro:Livro; numero:number; area:string; pagina:number; trecho:string; idioma:string;
  id:string; busca:string; treino?:Atividade;
}
const indice=new Map(livros.map(b=>[b.id,b]));
export const questoes:Referencia[]=referencias.map(([doc,num,p,area,trecho,lang])=>{
  const livro=indice.get(String(doc))!;
  const id=[doc,num,lang].filter(Boolean).join('/');
  const treino=atividades[id];
  const texto=id===vetorId?'Observe o código em C e avalie as afirmações sobre as duas funções de busca em um vetor.':String(trecho);
  const busca=norm([familias[livro.fam].nome,livro.curso,livro.ano,num,area,lang,texto,treino?.palavras].join(' '));
  return {livro,numero:Number(num),pagina:Number(p),area:String(area),trecho:texto,idioma:String(lang),id,busca,treino};
});
export const autorais:Referencia[]=percursos.map((a,i)=>({
  livro:{id:'autoral',fam:3,curso:'Treino autoral',ano:0,pdf:'',capa:''},numero:i+1,
  area:a.nome,pagina:0,trecho:a.comando,idioma:'',id:'autoral/'+(i+1),busca:norm('concursos treino autoral '+a.nome+' '+a.comando),treino:a
}));
export const cursos=[...new Set(livros.filter(l=>l.fam===1).map(l=>l.curso))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
export const temIndice=new Set(questoes.map(r=>r.livro.id));
