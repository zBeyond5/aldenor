const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const b=fs.readFileSync('build.js','utf8'),t=fs.readFileSync('src/index.template.html','utf8');
test('r157 precache dedup + resiliente, timeout navegação, offline pt-BR',()=>{
 assert.match(b,/SHELL = \['index\.html'/); assert.doesNotMatch(b,/SHELL = \['\.\//);
 assert.match(b,/Promise\.allSettled/); assert.match(b,/setTimeout\(\(\) => r\(hit\), 2500\)/);
 assert.match(b,/sem conexão/); assert.doesNotMatch(b,/new Response\('offline'/);});
test('r157 reg.update periódico e ao voltar',()=>{assert.match(t,/reg\.update\(\)/);assert.match(t,/visibilitychange/);});
