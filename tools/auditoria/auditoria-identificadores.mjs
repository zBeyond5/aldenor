// r264: caça identificador snake_case usado e nunca definido (classe do bug r263).
import {readdirSync,readFileSync} from 'node:fs';
const defined=new Set(),used=new Map(),quoted=new Set();
for(const dir of ['src/game','src/title'])for(const f of readdirSync(dir).filter(x=>x.endsWith('.js'))){
 let raw=readFileSync(dir+'/'+f,'utf8');
 for(const m of raw.matchAll(/["']([a-z][a-z0-9]*_[a-z0-9_]+)["']/g))quoted.add(m[1]);
 let t=raw
  .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g,'""')
  .replace(/\/\/.*|\/\*[\s\S]*?\*\//g,'');
 for(const m of t.matchAll(/\b(?:var|let|const|function)\s+([A-Za-z_$][\w$]*)/g))defined.add(m[1]);
 for(const m of t.matchAll(/(?<![.\w$])([a-z][a-z0-9]*_[a-z0-9_]+)\b(?!\s*:)/g))
  if(!used.has(m[1]))used.set(m[1],dir+'/'+f);
}
const bad=[...used].filter(([k])=>!defined.has(k)&&!quoted.has(k));
// r274: concatenacao "+ snake +" e uso real; string vizinha nao o define
// (restorative_cap escapou porque a remocao de strings atravessou aspas).
for(const dir of ['src/game','src/title'])for(const f of readdirSync(dir).filter(x=>x.endsWith('.js'))){
 const raw=readFileSync(dir+'/'+f,'utf8');
 for(const m of raw.matchAll(/\+\s*([a-z][a-z0-9]*_[a-z0-9_]+)\s*\+/g))
  if(!defined.has(m[1])&&!bad.some(([k])=>k===m[1]))bad.push([m[1],dir+'/'+f+' (concatenacao)']);
}
if(bad.length){console.error('indefinidos:',bad);process.exit(1)}
console.log('OK: nenhum identificador snake_case indefinido');
