// Ensaio local e somente de leitura. Node 24 com --expose-gc.
// O argumento é um arquivo de resposta pública de GET /api/collection em UTF-8.
// Nenhuma chamada de rede ou dado de aluno.
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { performance } from 'node:perf_hooks'
import assert from 'node:assert/strict'

const raw = readFileSync(process.argv[2], 'utf8')
const actual = JSON.parse(raw)
const samples = actual.tracks.flatMap(t => t.editions)
const source = samples.flatMap(e => e.questions)
const hash = label => createHash('sha256').update(label).digest('hex')
const synthetic = {tracks:Array.from({length:200},(_,i)=>{
  const id='curso-'+String(i).padStart(3,'0')
  const editions=Array.from({length:10},(_,j)=>{
    const year=2025-j
    const path='/enade/'+id+'/'+year+'-bacharelado'
    const base=samples[(10*i+j)%samples.length].cover
    const cover=base?{...base,images:base.images.map((entry,k)=>({...entry,url:'/api/exam-covers/'+hash(path+'-'+k)+'.webp'}))}:null
    const questions=Array.from({length:40},(_,q)=>{
      const template=source[((10*i+j)*40+q)%source.length]
      const url=path+'/q'+(q+1)
      return {...template,number:q+1,versionId:hash(url).slice(0,template.versionId.length),path:url}
    })
    return {path,shortLabel:year+' · Bacharelado',year,questionCount:40,cover,questions}
  })
  return {id,editions}
})}
function index(catalog){
  return {tracks:catalog.tracks.map(t=>({id:t.id,editions:t.editions.map(({questions,...e})=>({...e,positions:questions.map(q=>q.number),firstPath:questions[0]?.path??null}))}))}
}
for(const [kind,data] of [['local',actual],['sintetico',synthetic]]){
 const lite=index(data)
 for(const [i,t] of data.tracks.entries())for(const [j,e] of t.editions.entries()){
   const x=lite.tracks[i].editions[j]
   assert.deepEqual(x.positions,e.questions.map(q=>q.number))
   assert.equal(x.firstPath,e.questions[0]?.path??null)
   assert.equal(x.path,e.path)
   assert.deepEqual(x.cover,e.cover)
 }
 const trial=[['completo',data],['indice',lite]]
 if(kind==='sintetico')trial.push(['pagina20',{tracks:lite.tracks.slice(0,2)}])
 for(const [type,view] of trial){
   const str=type==='completo'&&kind==='local'?raw:JSON.stringify(view)
   const gz=gzipSync(str,{level:6}).length
   const result=[]
   for(let i=0;i<105;i++){
     global.gc()
     const start=performance.now()
     const parsed=JSON.parse(str)
     const time=performance.now()-start
     assert.equal(parsed.tracks.length,view.tracks.length)
     if(i>=5)result.push(time)
   }
   result.sort((a,b)=>a-b)
   console.log([kind,type,view.tracks.length,view.tracks.flatMap(t=>t.editions).length,Buffer.byteLength(str),gz,result[49].toFixed(3),result[94].toFixed(3)].join(';'))
 }
}
