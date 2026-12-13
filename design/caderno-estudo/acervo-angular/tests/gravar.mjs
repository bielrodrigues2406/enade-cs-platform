// Demonstração reproduzível. O ponto translúcido pertence à gravação, não ao aplicativo.
// Requer ffmpeg com libx264. Executar a partir da pasta do package.json.
import chrome from '@sparticuz/chromium';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const id=process.argv[2]||'01-enade';
if(!['01-enade','02-enem','03-questoes','04-concursos'].includes(id))throw Error(id);
const fps=30, dpr=Number(process.env.DPR||3);
const browser=await chromium.launch({args:chrome.args,executablePath:process.env.CHROME||await chrome.executablePath()});
const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:dpr,isMobile:true,hasTouch:true});
p.on('pageerror',e=>{throw e});
await p.addInitScript(()=>{
 const tracked=new Map(); let t=0;
 const freeze=()=>{
  const root=document.querySelector('cc-acervo')?.shadowRoot;
  if(root) for(const a of root.getAnimations()){
   if(!tracked.has(a)){a.pause();tracked.set(a,t);a.currentTime=0}
  }
 };
 function loop(){freeze();requestAnimationFrame(loop)}
 requestAnimationFrame(loop);
 window.frame=(ms)=>{
   freeze();
   t=ms;
   let changed=false;
   for(const [a,start] of tracked){
     const end=a.effect.getComputedTiming().endTime;
     if(a.playState==='idle'||!a.effect.target.isConnected){tracked.delete(a);continue}
     if(a.currentTime<end || start===t){
       a.currentTime=Math.min(end,ms-start);
       changed=true;
     }
   }
   return changed
 };
});
await p.goto(pathToFileURL('dist/Caderno-Acervo.html').href);
await p.evaluate(async()=>{
  await document.fonts.ready;
  const root=document.querySelector('cc-acervo').shadowRoot;
  await Promise.all([...root.querySelectorAll('img')].map(i=>i.decode()));
  const dot=document.createElement('span');dot.id='toque';
  dot.style.cssText='position:fixed;z-index:999;pointer-events:none;width:32px;height:32px;border-radius:50%;border:1.4px solid white;box-shadow:0 0 0 1px #123e8755,0 2px 7px #12357420;background:#89befe99;opacity:0';
  document.body.appendChild(dot);
});
const client=await p.context().newCDPSession(p);
mkdirSync('resultados',{recursive:true});
const film=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','-','-an','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','resultados/'+id+'.mp4'],{stdio:['pipe','inherit','inherit']});
let n=0, previous;
async function play(frames, scroll=0, dot=null){
  for(let j=0;j<frames;j++){
    const draw=await p.evaluate(([time,j,frames,scroll,dot])=>{
      const m=document.querySelector('cc-acervo').shadowRoot.querySelector('main');
      const change=window.frame(time);
      if(scroll)m.scrollTop=(m.scrollHeight-m.clientHeight)*(.5-.5*Math.cos(Math.PI*(j+1)/frames));
      const mark=document.querySelector('#toque');
      if(dot){
        const f=j/(frames-1);
        mark.style.left=dot.x-16+'px';mark.style.top=dot.y-16+'px';
        mark.style.opacity=Math.min(1,5*f,2*(1-f));mark.style.transform='scale('+(.6+.6*f)+')';
      }else mark.style.opacity=0;
      return j<2||change||scroll||dot
    },[1000*n/fps,j,frames,scroll,dot]);
    if(draw||!previous){
      const {data}=await client.send('Page.captureScreenshot',{format:'jpeg',quality:97,fromSurface:true,optimizeForSpeed:true,clip:{x:0,y:0,width:390,height:844,scale:dpr}});
      previous=Buffer.from(data,'base64');
    }
    if(!film.stdin.write(previous))await once(film.stdin,'drain');
    n++;
  }
}
async function tap(sel){
  const dot=await p.locator(sel).first().evaluate(e=>{
   const r=e.getBoundingClientRect();
   const x=r.x+(e.matches('.choice')?23:r.width*(r.width < 110 ? .5 : .73)), y=r.top+r.height*.5;
   const target=e.getRootNode().elementFromPoint(x,y);
   if(!e.contains(target))throw Error('Botão encoberto '+e.innerText);
   return {x,y}
  });
  console.log((n/fps).toFixed(1),sel);
  await play(8,0,dot);
  await p.touchscreen.tap(dot.x,dot.y);
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
}

async function step(sel,frames=45){await tap(sel);await play(frames)}
async function type(sel,word){
  await step(sel,7);
  for(const l of word){
    await p.keyboard.insertText(l);
    await p.waitForTimeout(25);
    await play(5)
  }
  await play(34);
}
await play(57);
switch(id){
  case '01-enade':
    await step('[data-fam="1"]',58);
    await type('.search input','enfer');
    await step('[data-course="Enfermagem"]',61);
    await step('#back',24);
    await p.locator('.search input').fill('');await play(19);
    await type('.search input','comp');
    await step('[data-course="Ciência da Computação"]',56);
    await step('[data-volume="2021"]',40);
    await step('[data-area="1"]',43);
    await step('[data-q="20"]',43);
    await step('#enlarge',45);await step('#closeZoom',22);
    await play(25,1);await play(32);
    await step('[data-alt="0"]',23);
    await step('#send',75);
    await step('[data-index="9"]',51);
    await step('[data-index="4"]',54);
    await step('[data-index="7"]',40);
    await play(17,1);await play(69);
    break;
  case '02-enem':
    await step('[data-fam="0"]',69);
    await step('[data-year="2021"]',48);
    await step('[data-year="2023"]',53);
    await step('[data-day="2"]',47);
    await step('[data-day="1"]',38);
    await step('#seeMap',58);
    await step('[data-area="1"]',47);
    await step('[data-q="46"]',71);
    await step('#bookmark',18);
    await step('[data-alt="0"]',24);
    await step('#send',95);
    await step('[data-note="2"]',114);
    await step('#return',61);
    break;
  case '03-questoes':
    await step('[data-fam="2"]',61);
    await step('#seeMap',49);
    await step('[data-area="1"]',44);
    await step('[aria-label="Buscar no acervo"]',64);
    await type('#term','grafo');
    await step('[data-filter="2"]',40);
    await step('#ready',45);
    await step('.entry',76);
    await step('#bookmark',19);
    await step('[data-alt="0"]',20);
    await step('#send',99);
    await step('#edge',99);
    await step('#edge',57);
    await step('#return',33);
    await step('[aria-label="Questões salvas"]',55);
    break;
  case '04-concursos':
    await step('[data-fam="3"]',72);
    await step('[data-author="1"]',80);
    await step('[data-alt="1"]',23);
    await step('#send',70);
    await step('#swap',73);
    await step('#bookmark',24);
    await step('#next',82);
    await step('[data-alt="0"]',19);
    await step('#send',83);
    await step('#return',37);
    await step('#back',30);
    await step('#saved',52);
    break;
}
const done=once(film,'close');
film.stdin.end();
await browser.close();
const [code]=await done;console.log({frames:n,code});process.exitCode=code;
