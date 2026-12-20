const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
test('r166 Ivo sprite/loja anti-arbitragem solo+coop',()=>{
 const c=fs.readFileSync('src/game/mundo/04-costa-e-minas.js','utf8');
 const shop=c.match(/var FAROL_SHOP = \[([\s\S]*?)\];/)[1];
 assert.match(shop,/tonico_salino.*price: 8/); assert.match(shop,/infusao_da_mare.*price: 12/);
 // mesmos preços do Tomas: sem loop de arbitragem
 const costa=c.match(/var COSTA_SHOP = \[([\s\S]*?)\];/)[1];
 for(const id of['tonico_salino','infusao_da_mare']){
  const p=s=>Number(s.match(new RegExp(id+'.*price: (\\d+)'))[1]);
  assert.equal(p(shop),p(costa),id);}
 const maps=fs.readFileSync('src/game/mundo/00-mapas-e-sprites.js','utf8');
 assert.match(maps,/id: "ivo"/); assert.match(maps,/IVO_SPR/);
 assert.match(fs.readFileSync('src/coop/servidor/room.js','utf8'),/ivo: shopOffers/);
});
