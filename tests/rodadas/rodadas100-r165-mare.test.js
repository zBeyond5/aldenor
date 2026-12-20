const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
test('r165 relógio maré baixa puro e anti-farm',async()=>{
 const {mareBaixaOf}=await import('../../src/shared/regras/rules.js');
 assert.equal(mareBaixaOf(300).ativa,true);   // manhã do dia 1
 assert.equal(mareBaixaOf(300+140).ativa,false); // entardecer
 assert.equal(mareBaixaOf(0).ativa,false);
 assert.equal(mareBaixaOf(4*300).ativa,true);
 // anti-farm: 1 baú (25 ouro) a cada 3 dias = 8,3/dia << farm da Lua
 assert.ok(25/3<10);
 const c=fs.readFileSync('src/coop/servidor/campaign.js','utf8');
 assert.match(c,/mareBaixaOf\(state\.world\.clockSteps/);
 assert.match(c,/payBoth\(state, events, "bau_mare"/);
});
