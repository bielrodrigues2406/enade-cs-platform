import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { audit } from '../tools/triagem.mjs'

const bytes = Buffer.from('fixture')
const sha256 = createHash('sha256').update(bytes).digest('hex')
const id = 'exame'
function fixture() {
  const frag = {file:'Q1-1.webp',page:1,sha256,byteSize:bytes.length,box:{x0:1,x1:4,y0:1,y1:4}}
  const common = {key:'Q1',kind:'OBJECTIVE',number:1,answer:'A'}
  const source = {examId:id,examSha256:sha256,answerKeyDefinitive:true,answerKeySha256:sha256}
  const manifest = {document:id,examSha256:sha256,renderer:{pages:[{page:1,width:5,height:5}]},
    items:[{...common,fragments:[frag]}]}
  const report = {document:id,items:[{...common,source,explanation:'não enviar'}]}
  return {manifest,report,frag,run:()=>audit(id,manifest,report,async()=>bytes)}
}

test('a fila contém apenas a referência visual', async()=>{
  const {run,frag} = fixture()
  const result = await run()
  assert.deepEqual(result.blind,[{key:'Q1',fragments:[{file:frag.file,page:1,sha256}]}])
  assert.equal(result.objectiveImagesChecked,1)
})
test('divergências bloqueiam a fila inteira', async()=>{
  for (const edit of [
    f=>f.frag.box.x1=6, f=>f.frag.box.x0=4, f=>f.frag.page=7,
    f=>f.frag.sha256='0'.repeat(64), f=>f.frag.file='../x.webp',
    f=>f.report.items[0].answer='B', f=>f.report.items[0].key='Q2',
    f=>f.report.items[0].source.examSha256='1'.repeat(64)
  ]) {
    const f = fixture()
    edit(f)
    const r = await f.run()
    assert.ok(r.issues.length)
    assert.deepEqual(r.blind,[])
  }
})
test('não usa situação provisória ou anulada para resolver às cegas', async()=>{
  for (const answer of ['A','ANULADA']) {
    const f = fixture()
    f.manifest.items[0].answer=f.report.items[0].answer=answer
    f.report.items[0].source.answerKeyDefinitive = answer!=='A'
    const r = await f.run()
    assert.equal(r.review.length,1)
    assert.equal(r.blind.length,0)
  }
})
test('recusa duplicatas', async()=>{
  const f = fixture()
  f.manifest.items.push(f.manifest.items[0])
  await assert.rejects(f.run,/repetida/)
})
test('ignora os bytes das anuladas e bloqueia imagem objetiva ausente', async()=>{
  const f = fixture()
  let reads = 0
  const missing = async()=>{ reads++; throw Object.assign(Error('missing'),{code:'ENOENT'}) }
  const run = () => audit(id,f.manifest,f.report,missing)
  assert.equal((await run()).issues.length,1)
  f.manifest.items[0].answer=f.report.items[0].answer='ANULADA'
  assert.equal((await run()).issues.length,0)
  assert.equal(reads,1)
})
