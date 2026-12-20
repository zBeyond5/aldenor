const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
test('r163 enguia ficha/sprite/encontro comum solo+coop',()=>{
 const m=fs.readFileSync('src/game/combate/02-missoes-classes-e-combate.js','utf8');
 assert.match(m,/enguia_de_vidro.*hp: 40, atk: 13, def: 1.*atordoamento/);
 assert.match(m,/descarga_de_vidro/);
 const maps=fs.readFileSync('src/game/mundo/00-mapas-e-sprites.js','utf8');
 const g=maps.match(/var ENGUIA_VIDRO = \[([\s\S]*?)\];/)[1].match(/"[^"]*"/g).map(s=>s.slice(1,-1));
 assert.equal(g.length,16); g.forEach(r=>assert.equal(r.length,16,r));
 const c=fs.readFileSync('src/game/mundo/04-costa-e-minas.js','utf8');
 assert.match(c,/enguia_pocas.*comum: true/);
 assert.match(fs.readFileSync('src/coop/servidor/campaign.js','utf8'),/enc\.farol \|\| enc\.comum/);
});
