// Apenas leitura. Rode a partir da raiz do repositório. O resultado não concede aprovação.
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const isHash = value => /^[a-f0-9]{64}$/.test(value)
const isImage = name => /^[A-Za-z0-9_-]+\.webp$/.test(name)

function indexByKey(items, field) {
  if (!Array.isArray(items) || !items.length) throw Error(field + ' vazio')
  const index = new Map()
  for (const item of items) {
    if (!item.key || index.has(item.key)) throw Error(field + ' com chave ausente ou repetida')
    index.set(item.key, item)
  }
  return index
}

function fits(box, page) {
  return page && box && [box.x0, box.x1, box.y0, box.y1, page.width, page.height].every(Number.isFinite)
    && box.x0 >= 0 && box.x0 < box.x1 && box.x1 <= page.width + 0.01
    && box.y0 >= 0 && box.y0 < box.y1 && box.y1 <= page.height + 0.01
}

export async function audit(id, manifest, report, readImage) {
  if (manifest.document !== id || report.document !== id || !isHash(manifest.examSha256)) {
    throw Error('Identidade da edição inválida')
  }
  const crops = indexByKey(manifest.items, 'manifesto')
  const rows = indexByKey(report.items, 'relatório')
  const pages = new Map(manifest.renderer.pages.map(p => [p.page, p]))
  const issues = []
  const review = []
  const blind = []
  const seen = new Set()
  let checkedImages = 0
  for (const key of new Set([...crops.keys(), ...rows.keys()])) {
    const crop = crops.get(key)
    const item = rows.get(key)
    const fail = reason => issues.push({key, reason})
    if (!crop || !item) {
      fail('chave ausente em uma das entradas')
      continue
    }
    if (item.source?.examSha256 !== manifest.examSha256 || item.source?.examId !== id) fail('origem divergente')
    if (crop.kind !== item.kind || crop.number !== item.number) fail('tipo ou número divergente')
    if ((crop.answer ?? null) !== (item.answer ?? null)) fail('resposta divergente')
    if (!Array.isArray(crop.fragments) || !crop.fragments.length) {
      fail('sem recorte')
      continue
    }
    if (crop.warnings?.length) review.push({key, reason:'aviso de extração'})
    if (crop.fragments.length > 1) review.push({key, reason:'conferir continuidade'})
    // Discursivas têm acervo próprio. Anuladas podem constar apenas no manifesto.
    const objective = item.kind === 'OBJECTIVE' && /^[A-E]$/.test(item.answer)
    for (const frag of crop.fragments) {
      if (!fits(frag.box, pages.get(frag.page))) fail('caixa ou página inválida')
      if (!isImage(frag.file) || seen.has(frag.file) || !isHash(frag.sha256)) {
        fail('arquivo inválido ou repetido')
        continue
      }
      seen.add(frag.file)
      if (readImage && objective) {
        const bytes = await readImage(frag.file).catch(error => {
          if (error.code !== 'ENOENT') throw error
          return null
        })
        if (!bytes) {
          fail('recorte objetivo ausente')
          continue
        }
        checkedImages++
        if (bytes.length !== frag.byteSize || digest(bytes) !== frag.sha256) fail('bytes divergentes')
      }
    }
    if (!objective) {
      review.push({key, reason:'fluxo separado para discursiva, anulação ou ausência de letra'})
      continue
    }
    if (!isHash(item.source?.answerKeySha256) || item.source?.answerKeyDefinitive !== true) {
      review.push({key, reason:'conferir fonte ou situação do gabarito'})
      continue
    }
    // Lista positiva de campos. Nunca passar o objeto de entrada inteiro ao resolvedor.
    blind.push({key, fragments:crop.fragments.map(({file, page, sha256}) => ({file, page, sha256}))})
  }
  return {id, items:crops.size, files:seen.size, objectiveImagesChecked:checkedImages, issues, review, blind:issues.length?[]:blind}
}

async function run([id, mode, ...extra]) {
  const modes = ['--metadata', '--blind']
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(id ?? '') || extra.length || (mode && !modes.includes(mode))) {
    throw Error('Informe uma edição e, opcionalmente, --metadata ou --blind')
  }
  const load = async dir => JSON.parse(await readFile(join('data',dir,id+'.json'),'utf8'))
  const image = file => readFile(join('data','question-crops',id,file))
  const result = await audit(id, await load('question-crop-manifests'), await load('question-reports'),
    mode === '--metadata' ? null : image)
  const { blind, ...report } = result
  if (result.issues.length) process.exitCode = 1
  if (mode === '--blind' && !blind.length) throw Error('Fila vazia ou bloqueada. Rode a triagem completa.')
  const output = mode === '--blind' ? {id,items:blind} : {...report, candidates:blind.length}
  console.log(JSON.stringify(output,null,2))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run(process.argv.slice(2)).catch(error => {
    console.error(error.code ?? error.message)
    process.exitCode = 1
  })
}
