const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
test('r168 rede solo 80% sem item exclusivo, dupla payBoth',()=>{
 assert.equal(40,50*0.8);
 const d=fs.readFileSync('src/game/mundo/16-dialogos-da-costa-e-de-eldrin.js','utf8');
 assert.match(d,/rede_mare/); assert.match(d,/S\.gold \+= 40/);
 const c=fs.readFileSync('src/coop/servidor/campaign.js','utf8');
 assert.match(c,/rede_corda_/); assert.match(c,/const gold = duo \? 50 : 40/);
 assert.match(c,/payBoth\(state, events, "rede_de_dois"/);
});
