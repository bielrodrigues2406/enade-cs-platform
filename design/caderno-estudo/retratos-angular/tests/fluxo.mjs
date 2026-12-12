// npm run build && npm test. Testes sem servidor ou internet.
import chrome from '@sparticuz/chromium';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {mkdirSync, readFileSync, writeFileSync, existsSync} from 'node:fs';
import assert from 'node:assert/strict';

const target = pathToFileURL('dist/Caderno-Retratos.html').href;
const browser = await chromium.launch({args:chrome.args, executablePath:process.env.CHROME||await chrome.executablePath()});
const errors = [];
mkdirSync('resultados',{recursive:true});
const page=await browser.newPage({reducedMotion:'reduce'});
page.on('pageerror', error=>errors.push(error.message));
page.on('request', req=>{if(req.url().startsWith('http'))errors.push(req.url())});
page.setDefaultTimeout(4200);
const q = selector=>page.locator(selector);
const tap = selector=>q(selector).click();
const wait = selector=>q(selector).waitFor({state:'visible'});
const text = selector=>q(selector).innerText();
const key = key=>page.keyboard.press(key);
const pressChoice = letter=>tap('[data-alt='+letter+']');
const disabled = async selector=>assert(await q(selector).isDisabled());
const reload = async()=>{
  await page.goto(target);
  await wait('#start');
  await page.evaluate(()=>document.fonts.ready);
};
let width;
async function shot(name) {
  const size=await q('main').evaluate(el=>[el.scrollWidth,el.clientWidth]);
  assert.equal(size[0],size[1],name+' com rolagem lateral em '+width);
  const file=width+'-'+name+'.png';
  const reference='tests/referencias/'+file;
  if(process.env.CAPTURAS || (process.env.VISUAL && existsSync(reference))){
    const buffer=await page.screenshot();
    writeFileSync('resultados/'+file, buffer);
    if(process.env.VISUAL && existsSync(reference)){
      assert(buffer.equals(readFileSync(reference)), 'Compare resultados/'+file+' com '+reference);
      console.log('Referência visual idêntica · '+file);
    }
  }
}
async function fluxo(w,h){
  width=w;
  await page.setViewportSize({width:w,height:h});
  await reload();
  await page.evaluate(()=>localStorage.clear());
  await page.reload();
  await wait('#start');
  await page.evaluate(()=>document.fonts.ready);
  assert((await q('h1').boundingBox()).height>64);
  await shot('capa');
  await tap('#start');
  await disabled('#confirm');
  await shot('questao');
  await tap('.original');
  await wait('.scaler');
  await tap('.scaler');
  await wait('.scaler.big');
  await key('Escape');
  await pressChoice('B');
  await key('a');
  await wait('[data-alt=A][aria-pressed=true]');
  await page.reload();
  await tap('#start');
  await wait('[data-alt=A][aria-pressed=true]');
  await shot('rascunho');
  await key('Enter');
  await wait('#compare');
  await shot('errada');
  for(const letter of 'ABCDE'){
    await tap('[data-letra='+letter+']');
    await wait('[data-letra='+letter+'][aria-pressed=true]');
    assert.equal(await text('.option strong'),letter);
  }
  await tap('#compare');
  await wait('[data-letra=C][aria-pressed=true]');
  await shot('comentario');
  await tap('#next');
  await wait('blockquote');
  await shot('longa');
  await pressChoice('D');
  await tap('#confirm');
  await wait('#next');
  assert.equal(await text('mark'),'nem recebiam bilhetinhos');
  await shot('texto');
  await tap('#next');
  await wait('.question');
  await q('main').evaluate(el=>el.scrollTop=el.scrollHeight);
  await shot('alternativas');
  await pressChoice('A');
  await tap('#confirm');
  await wait('#next');
  assert.equal(await text('mark'),'tornam-se propriedade privada');
  await tap('#next');
  await wait('#again');
  assert.match(await text('h1'),/2 de 3/);
  await shot('resultado');
  await tap('#again');
  await disabled('#confirm');
  await pressChoice('C');
  await tap('#confirm');
  await tap('#next');
  await wait('.finish');
  assert.match(await text('h1'),/3 de 3/);
  assert.match(await text('.stats'),/4 tentativas/);
  await shot('revisao');
  await tap('header .icon:last-child');
  await shot('indice');
  assert.match(await text('[data-ir="46"]'),/A.*→.*C/);
  await tap('[data-ir="46"]');
  await wait('.read');
  await key('Escape');
  await wait('.question');
  await disabled('[data-alt=A]');
  await key('Escape');
  await wait('.contents');
  await tap('.contents');
  await tap('.clear');
  await tap('dialog .primary');
  await tap('#start');
  await disabled('#confirm');
  console.log(w+' × '+h+' · 3 questões, índice, histórico, teclado, zoom e limpeza ok');
}
try{
  for(const [w,h] of [[320,568],[375,667],[390,844],[430,932],[768,1024],[1440,900]])await fluxo(w,h);
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('sem persistência')}}));
  await page.reload();
  await wait('.invitation small');
  await tap('#start');
  await key('c');
  await tap('#confirm');
  await wait('#next');
  assert.deepEqual(errors,[]);
  console.log('Armazenamento indisponível · continuação em memória ok. Sem chamadas externas.');
}finally{await browser.close()}
