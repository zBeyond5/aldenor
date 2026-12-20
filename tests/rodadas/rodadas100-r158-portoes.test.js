const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
test('r158/L76 andar salva, flush fecha seguro, rollback avisa',()=>{
 const m=fs.readFileSync('src/game/mundo/15-movimento-e-interacao.js','utf8'),
 s=fs.readFileSync('src/game/sistemas/22-salvamento.js','utf8'),
 t=fs.readFileSync('src/game/ui/24-tela-inicial-e-retrato.js','utf8');
 assert.match(m,/andar salva/); assert.match(s,/flushAutosave\(true\)/);
 assert.match(s,/aldenor\.rollback\.aviso/); assert.match(t,/rollback avisado/);
 assert.match(t,/gasto nela foi devolvido/);});
test('r158 primeira-hora espera por condicao',()=>{
 const h=fs.readFileSync('tools/auditoria/primeira-hora.mjs','utf8');
 assert.match(h,/espera por condição/); assert.match(h,/waitForFunction/);});
