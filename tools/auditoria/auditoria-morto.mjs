// Auditoria de código morto (r49): funções declaradas em src/game
// sem nenhuma outra referência no cliente (contagem em passagem
// única — regex por nome é quadrática e trava). init*/bind* são
// chamadas por concatenação no boot; exportadas do Core são API.
// Uso: node tools/auditoria/auditoria-morto.mjs  (exit 1 se achar morta)
import {readFileSync, readdirSync} from 'node:fs';
const _man=JSON.parse(readFileSync(new URL('../../src/manifest.json',import.meta.url),'utf8'));
const _bundle=k=>_man[k].map(f=>readFileSync(new URL('../../src/'+(k==='game'?'game/':'')+f,import.meta.url),'utf8')).join('');
const files=readdirSync(new URL('../../src/game',import.meta.url),{recursive:true})
  .filter(f=>f.endsWith('.js')).map(f=>'src/game/'+f);
const texts=new Map(files.map(f=>[f,readFileSync(new URL('../../'+f,import.meta.url),'utf8')]));
const all=[...texts.values()].join('\n')+
  readFileSync(new URL('../../src/index.template.html',import.meta.url),'utf8')+
  _bundle('title');
const counts=new Map();
for(const m of all.matchAll(/[A-Za-z_$][\w$]*/g))
  counts.set(m[0],(counts.get(m[0])||0)+1);
let dead=0;
for(const [f,t] of texts)
  for(const m of t.matchAll(/function\s+([A-Za-z_$][\w$]*)\s*\(/g)){
    const name=m[1];
    if(/^(init|bind)/.test(name)) continue;
    if((counts.get(name)||0)<=1){console.log('morta:',name,f);dead++;}
  }
// r69 (paralelo C1): classe CSS sem uso fora do CSS também é
// morta (rar-*/rar-frame-* são construídas por concatenação).
const css=_bundle('css');
const appText=all+readFileSync(new URL('../../src/game/arte/appearance.js',import.meta.url),'utf8');
for(const cls of new Set([...css.matchAll(/\.([A-Za-z][\w-]*)/g)].map(m=>m[1]))){
  if(/^rar(-frame)?-\d$/.test(cls)) continue;
  const re=new RegExp('(?<![-\\w])'+cls.replace(/-/g,'\\-')+'(?![-\\w])');
  if(!re.test(appText)){console.log('classe morta:',cls);dead++;}
}
console.log(dead?`auditoria-morto: ${dead} morto(s)`:'auditoria-morto: nenhuma função/classe morta');
process.exit(dead?1:0);
