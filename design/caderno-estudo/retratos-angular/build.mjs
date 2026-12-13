import {transformAsync} from "@babel/core"
import linker from "@angular/compiler-cli/linker/babel"
import {build} from 'esbuild'
import {readFileSync, writeFileSync, readdirSync, mkdirSync} from 'node:fs'
import {extname} from 'node:path'

// Produce a self-contained local demo, even on file://. Production can serve the files by URL.
const assets = readdirSync('src/assets').filter(name => !name.endsWith('.txt'))
const mime = { '.ttf':'font/ttf', '.webp':'image/webp', '.png':'image/png' }
const uri = name => 'data:' + mime[extname(name)] + ';base64,' + readFileSync('src/assets/' + name).toString('base64')
mkdirSync('.build',{recursive:true})
writeFileSync('.build/media.js', 'export const media=' + JSON.stringify(Object.fromEntries(assets.filter(n=>!n.endsWith('ttf')).map(n=>[n,uri(n)]))))
const result=await build({entryPoints:['.build/main.js'],bundle:true, write:false,
  plugins:[{name:"angular-linker",setup(b){b.onLoad({filter:/@angular.*mjs$/},async ({path})=>{
    const raw=readFileSync(path,"utf8"); if(!raw.includes("ɵɵngDeclare")) return;
    const t=await transformAsync(raw,{filename:path,configFile:false,babelrc:false,plugins:[linker]});
    return {contents:t.code,loader:"js"}
  })}}],
  minify:true,format:'iife',target:'es2022',define:{ngDevMode:'false',ngJitMode:'false'},
  legalComments:'eof'})
let html = readFileSync('src/index.html','utf8')
for(const name of assets.filter(n=>n.endsWith('ttf'))) html=html.replace('assets/'+name,uri(name))
html=html.replace('/*APP*/',()=>result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
mkdirSync('dist',{recursive:true})
writeFileSync('dist/Caderno-Retratos.html',html)
