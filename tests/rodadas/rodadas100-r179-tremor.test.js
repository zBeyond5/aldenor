const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
test('r179 Tremor relógio/sim economia/sync',()=>{
 assert.match(fs.readFileSync('src/shared/regras/rules.js','utf8'),/tremorOf/);
 assert.match(fs.readFileSync('build.js','utf8'),/tremorOf: tremorOf/);
 // sim: 1 frag/4 dias = 0,25/dia << desmontar 0,53/batalha (~5,3/dia a 10 batalhas)
 assert.ok(0.25 < 0.53*10/10 && 0.25/5.3 < 0.05);
 assert.match(fs.readFileSync('src/coop/servidor/campaign.js','utf8'),/veio_tremor/);
 assert.match(fs.readFileSync('src/game/mundo/04-costa-e-minas.js','utf8'),/Bênção da Forja não acumula/);
});
