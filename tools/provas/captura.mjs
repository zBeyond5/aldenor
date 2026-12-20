// Captura reutilizável das rodadas (r19): jogo real em viewport de
// celular, com save injetado opcional (itens da Lua equipados).
// Uso: node tools/provas/captura.mjs --out /tmp/x.png [--tab Mochila]
//      [--width 390] [--height 844] [--lua] [--mundo]
// Requer: node build.js antes (dist/index.html) e playwright-core.
import {chromium} from 'playwright-core';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const args={}; for(let i=2;i<process.argv.length;i++){const a=process.argv[i];
  if(a.startsWith('--')){const v=process.argv[i+1];args[a.slice(2)]=(v&&!v.startsWith('--'))?process.argv[++i]:true;}}
const out=args.out||'/tmp/aldenor-captura.png';
const width=Number(args.width||390), height=Number(args.height||844);
let code=null;
if(args.lua){
  const {saveCodec}=require('../../tests/support/save-codec.js');
  const codec=saveCodec();
  const items=[["espada","Garra do Vigia",4,"garra"],["amuleto","Íris do Vigia",3,"iris"],
    ["elmo","Elmo do Olho que Não Dorme",2,"elmo_vigia"],["armadura","Couraça do Golem de Sangue",5,"couraca"],
    ["escudo","Escudo Crânio do Golem",4,"escudo"],["anel","Anel dos Mil Olhares",2,"anel"]];
  codec.S.inventory=items.map((a,i)=>({id:i+1,slot:a[0],name:a[1],rarity:a[2],luaArte:a[3],
    luaOrigem:"vigia_carmesim",level:3,atk:5,def:2,hp:4,mp:1}));
  codec.S.equipped={espada:1,amuleto:2,elmo:3,armadura:4,escudo:5,anel:6};
  codec.S.nextItemId=10; code=codec.encodeSaveV4();
}
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH,args:['--no-sandbox']}:{});
const page=await browser.newPage({viewport:{width,height}});
const errors=[]; page.on('pageerror',e=>errors.push(e.message));
await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:''}));
if(code) await page.addInitScript(({k,c})=>localStorage.setItem(k,c),{k:'aldenor.autosave.v3',c:code});
await page.goto(new URL('../../dist/index.html',import.meta.url).href);
if(code){
  await page.getByRole('button',{name:'Continuar'}).click();
  await page.getByRole('button',{name:'Retomar jornada'}).click();
  await page.waitForTimeout(900); // véu de entrada assenta
  if(args.tab){
    await page.getByRole('button',{name:'Menu',exact:true}).click();
    await page.waitForTimeout(300);
    await page.locator('.tab-btn').filter({hasText:new RegExp(args.tab,'i')}).first().click();
    await page.waitForTimeout(400);
  }
} else await page.waitForTimeout(800);
const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
await page.screenshot({path:out});
await browser.close();
console.log(JSON.stringify({out,width,height,overflow,errors}));
if(errors.length||overflow>0) process.exit(1);
