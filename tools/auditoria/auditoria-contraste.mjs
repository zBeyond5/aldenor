// Auditoria de contraste (r18): pares de texto reais do tema escuro
// contra os fundos de painel. Falha se algum texto < 4,5:1 (WCAG AA).
// Uso: node tools/auditoria/auditoria-contraste.mjs
import {readFileSync} from 'node:fs';
const _man=JSON.parse(readFileSync(new URL('../../src/manifest.json',import.meta.url),'utf8'));
const _bundle=k=>_man[k].map(f=>readFileSync(new URL('../../src/'+f,import.meta.url),'utf8')).join('');
const css=_bundle('css');
const root=css.slice(css.indexOf(':root'),css.indexOf('}',css.indexOf(':root')));
const vars={}; for(const m of root.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)) vars[m[1]]=m[2];
const lum=h=>{h=h.replace('#','');const[r,g,b]=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
 const f=c=>c<=0.03928?c/12.92:((c+0.055)/1.055)**2.4;return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b);};
const ratio=(a,b)=>{const[x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+0.05)/(y+0.05);};
const pairs=[];
// Pares reais de uso (não produto cartesiano): texto sobre painel,
// cartão e botão de aço; alerta sobre painel.
for(const fg of['parch','parch-dim','muted'])
 for(const bg of['panel','panel-2','steel']) if(vars[fg]&&vars[bg]) pairs.push([`--${fg}/--${bg}`,vars[fg],vars[bg]]);
for(const bg of['panel','panel-2']) pairs.push([`--danger/--${bg}`,vars.danger,vars[bg]]);
// --gold é texto sobre painel e borda/acento sobre aço (não texto).
for(const bg of['panel','panel-2']) pairs.push([`--gold/--${bg}`,vars.gold,vars[bg]]);
for(const m of css.matchAll(/\.lname\.rar-(\d) \{ color: (#[0-9a-fA-F]{6})/g))
 pairs.push([`nome raridade ${m[1]}/--panel`,m[2],vars.panel]);
let fail=0;
for(const[n,a,b]of pairs){const r=ratio(a,b);const ok=r>=4.5;if(!ok)fail++;
 console.log(`${ok?'OK  ':'FALHA'} ${n.padEnd(28)} ${r.toFixed(2)}:1`);}
if(fail){console.error(fail+' par(es) abaixo de 4,5:1');process.exit(1);}
console.log(pairs.length+' pares de texto ≥4,5:1');
