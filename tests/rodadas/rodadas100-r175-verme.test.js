const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
test('r175 Verme elite telegraph + defensivas legíveis',()=>{
 const m=fs.readFileSync('src/game/combate/02-missoes-classes-e-combate.js','utf8');
 assert.match(m,/verme_de_brasa.*elite: true.*hp: 72/); assert.match(m,/carga_de_brasa/);
 const maps=fs.readFileSync('src/game/mundo/00-mapas-e-sprites.js','utf8');
 const g=maps.match(/var VERME_BRASA = \[([\s\S]*?)\];/)[1].match(/"[^"]*"/g).map(s=>s.slice(1,-1));
 assert.equal(g.length,16); g.forEach(r=>assert.equal(r.length,16,r));
 assert.match(fs.readFileSync('src/game/mundo/04-costa-e-minas.js','utf8'),/verme_do_canal/);
 assert.match(fs.readFileSync('src/game/mundo/13-renderizacao-das-cenas.js','utf8'),/telegraph de chão/);
 assert.match(fs.readFileSync('src/game/combate/18-turnos-e-desfechos.js','utf8'),/reusar não consome MP nem turno/);
 assert.match(fs.readFileSync('src/game/ui/21-menu.js','utf8'),/vence contra golpe pesado/);
});
