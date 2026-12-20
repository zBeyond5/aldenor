const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const fx=fs.readFileSync('src/game/arte/08-efeitos-e-acessibilidade.js','utf8');
const sc=fs.readFileSync('src/game/mundo/13-renderizacao-das-cenas.js','utf8');
test('451-455 barreira status habilidade impacto',()=>{
 assert.match(sc,/var R = \(30 \+ 18 \*/);assert.match(sc,/\.42 \+ \.28/);
 assert.match(sc,/1 \+ \.55 \* Math\.max/);assert.match(fx,/e\.small \? 30 : 66/);
 assert.match(fx,/cfg\[0\]!==SKILL_FX\[element\]\[0\]/);
 assert.match(fx,/grande:  \{ trauma: 0\.75, hitStop: 110/);});
test('456-459 morte vitoria timing',()=>{
 assert.match(fx,/dissolve: 1000/);assert.match(fx,/qi < \(\(e\.h/);
 assert.match(fx,/count: strong \? 12 : 5/);
 assert.match(fx,/sk_burst: 520/);assert.match(sc,/barAge \/ 12/);});
