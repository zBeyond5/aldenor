// Densidade visual (r96): cores/dominante do canvas na posição dada.
// Uso: node tools/auditoria/densidade.mjs <mapId> <x> <y> <out.png> (build antes)
import {chromium} from 'playwright-core';
const map=process.argv[2]||'vila',x=+(process.argv[3]??10),y=+(process.argv[4]??10),out=process.argv[5]||'/tmp/densidade.png';
if(!Number.isFinite(x)||!Number.isFinite(y)){console.error('uso: node tools/auditoria/densidade.mjs <mapId> <x> <y> <out.png>');process.exit(2);}
const b=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH,args:['--no-sandbox']}:{});const page=await b.newPage({viewport:{width:390,height:844}});
const errs=[];page.on('pageerror',e=>errs.push(e.message));
await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:''}));
await page.goto(new URL('../../dist/index.html',import.meta.url).href);
await page.waitForTimeout(700);
const info=await page.evaluate(({map,x,y})=>{
 const S=window.__ALDENOR_CH2__.state();
 document.getElementById('gameUI').hidden=false;
 if(window.AldenorTitle)window.AldenorTitle.setActive(false);
 S.mode='explore';S.mapId=map;S.px=x;S.py=y;
 return new Promise(res=>setTimeout(()=>{
  const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0];const g=c.getContext('2d');
  const d=g.getImageData(0,0,c.width,c.height).data;const counts=new Map();
  for(let i=0;i<d.length;i+=4){const k=d[i]+','+d[i+1]+','+d[i+2];counts.set(k,(counts.get(k)||0)+1);}
  const total=c.width*c.height;const dom=Math.max(...counts.values())/total*100;
  res({colors:counts.size,dominant:+dom.toFixed(1),w:c.width,h:c.height});
 },900));
},{map,x,y});
await page.screenshot({path:out});
console.log(map,x,y,JSON.stringify(info),'errs',errs);
await b.close();
