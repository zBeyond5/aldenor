const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
test('r174 Mineira anti-spam ficha/sprite/encontro/bestiário',()=>{
 const m=fs.readFileSync('src/game/combate/02-missoes-classes-e-combate.js','utf8');
 assert.match(m,/mineira_afogada.*hp: 44, atk: 14.*anti_assinatura/);
 assert.match(m,/picaretada_fria/);
 const maps=fs.readFileSync('src/game/mundo/00-mapas-e-sprites.js','utf8');
 const g=maps.match(/var MINEIRA_AFOGADA = \[([\s\S]*?)\];/)[1].match(/"[^"]*"/g).map(s=>s.slice(1,-1));
 assert.equal(g.length,16); g.forEach(r=>assert.equal(r.length,16,r));
 assert.match(fs.readFileSync('src/game/mundo/04-costa-e-minas.js','utf8'),/galeria_mineira/);
 assert.match(fs.readFileSync('src/shared/regras/combat.js','utf8'),/anti_assinatura.*0\.6/);
 assert.match(fs.readFileSync('src/shared/regras/coop-combat.js','utf8'),/anti_assinatura.*0\.6/);
 assert.match(fs.readFileSync('src/game/ui/21-menu.js','utf8'),/mineira_afogada: "Galeria Inundada/);
});
