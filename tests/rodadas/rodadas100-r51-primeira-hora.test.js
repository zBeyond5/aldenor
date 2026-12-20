import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const t=readFileSync(new URL('../../tools/auditoria/primeira-hora.mjs',import.meta.url),'utf8');
const r=readFileSync(new URL('../../tools/provas/regressao.mjs',import.meta.url),'utf8');
test('r51: primeira hora cronometrada vira portão do --smoke',()=>{
 assert.match(t,/Nova aventura/); assert.match(t,/ACEITAR A MISSÃO/);
 assert.match(t,/comandosIntro <= \(process\.argv\.includes\('--reduzir'\) \? 2 : 4\)/);
 assert.match(t,/comandosEldrin <= \(process\.argv\.includes\('--reduzir'\) \? 4 : 8\)/);
 assert.match(r,/primeira-hora/);
});
