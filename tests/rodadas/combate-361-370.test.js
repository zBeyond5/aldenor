const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync(f,'utf8');
test('361-370 piso usa paleta unica por bioma/lua/fase',()=>{
 const s=read('src/game/mundo/13-renderizacao-das-cenas.js');
 assert.match(s,/function battleFloorPal/);
 assert.match(s,/var pal = battleFloorPal\(biome\)/);
 assert.doesNotMatch(s,/vila:\["#3E5C3B"/);
 assert.match(s,/ctx\.moveTo\(188, 320\); ctx\.lineTo\(292, 320\)/);
});
test('361-370 deck desabilita MP insuficiente e item zerado',()=>{
 const s=read('src/game/ui/20-painel-e-hud.js');
 assert.match(s,/mp-low/);assert.match(s,/S\.potions<=0/);
 assert.match(s,/intent-line"\)\.classList\.add\("danger"\)/);
});
