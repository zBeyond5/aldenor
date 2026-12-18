const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
test('r177 turno memorial payBoth + bênção save aditivo',()=>{
 assert.match(fs.readFileSync('src/game/04-costa-e-minas.js','utf8'),/O TURNO QUE NÃO VOLTOU/);
 assert.match(fs.readFileSync('server/campaign.js','utf8'),/payBoth\(state, events, "o_turno_que_nao_voltou"/);
 assert.match(fs.readFileSync('server/campaign.js','utf8'),/unique: "bencaoForja"/);
 assert.match(fs.readFileSync('src/game/06-estado-e-equipamentos.js','utf8'),/bencaoForjaAtiva/);
 assert.match(fs.readFileSync('src/game/12-cenario-e-personagens.js','utf8'),/kind: "memorial"/);
});
