// Demonstração reproduzível. O ponto translúcido pertence à gravação, não ao aplicativo.
// Requer ffmpeg com libx264. Executar a partir da pasta do package.json.
import chrome from '@sparticuz/chromium';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const fps=30, dpr=Number(process.env.DPR||3);
const browser=await chromium.launch({args:chrome.args,executablePath:process.env.CHROME||await chrome.executablePath()});
const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:dpr,isMobile:true,hasTouch:true});
p.on('pageerror',e=>{throw e});
await p.addInitScript(()=>{
 const tracked=new Map(); let t=0;
 const freeze=()=>{
  const root=document.querySelector('cc-retratos')?.shadowRoot;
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
await p.goto(pathToFileURL('dist/Caderno-Retratos.html').href);
await p.evaluate(async()=>{
  await document.fonts.ready;
  const root=document.querySelector('cc-retratos').shadowRoot;
  await Promise.all([...root.querySelectorAll('img')].map(i=>i.decode()));
  const dot=document.createElement('span');dot.id='toque';
  dot.style.cssText='position:fixed;z-index:999;pointer-events:none;width:32px;height:32px;border-radius:50%;border:1.4px solid white;box-shadow:0 0 0 1px #123e8755,0 2px 7px #12357420;background:#89befe99;opacity:0';
  document.body.appendChild(dot);
});
const client=await p.context().newCDPSession(p);
mkdirSync('resultados',{recursive:true});
const film=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','-','-an','-c:v','libx264','-threads','5','-preset','fast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart','resultados/Caderno-Retratos.mp4'],{stdio:['pipe','inherit','inherit']});
let n=0, previous;
async function play(frames, scroll=0, dot=null){
  for(let j=0;j<frames;j++){
    const draw=await p.evaluate(([time,j,frames,scroll,dot])=>{
      const m=document.querySelector('cc-retratos').shadowRoot.querySelector('main');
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
  const dot=await p.locator(sel).evaluate(e=>{
   const r=e.getBoundingClientRect();
   const x=r.x+(e.matches('.choice')?23:r.width*.73), y=r.top+r.height*.5;
   const target=e.getRootNode().elementFromPoint(x,y);
   if(!e.contains(target))throw Error('Botão encoberto '+e.innerText);
   return {x,y}
  });
  console.log((n/fps).toFixed(1),sel);
  await play(9,0,dot);
  await p.touchscreen.tap(dot.x,dot.y);
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
}
await play(85);
await tap('#start');await play(66);
await tap('[data-alt="A"]');await play(23);
await tap('#confirm');await play(91);
await tap('#compare');await play(97);
await tap('#next');await play(36);await play(20,1);await play(12);
await tap('[data-alt="D"]');await play(15);await tap('#confirm');await play(61);
await tap('#next');await play(38);await play(30,1);await play(13);
await tap('[data-alt="A"]');await play(15);await tap('#confirm');await play(61);
await tap('#next');await play(90);
await tap('#again');await play(31);
await tap('[data-alt="C"]');await play(18);await tap('#confirm');await play(47);
await tap('#next');await play(99);
const done=once(film,'close');
film.stdin.end();
await browser.close();
const [code]=await done;console.log({frames:n,code});process.exitCode=code;
