const assert=require('node:assert/strict');const test=require('node:test');const fs=require('node:fs');
test('aura neon só Lendário/Mítico, fumaça em espiral, acessibilidade',()=>{
 const src=fs.readFileSync('src/game/mundo/12-cenario-e-personagens.js','utf8');
 assert.match(src,/function drawNeonAura/);
 assert.match(src,/if \(rarity < 4\) return;/);
 assert.match(src,/prefReduceMotion \? 0 : tick/);
 assert.match(src,/prefReduceFlash/);
 assert.match(src,/drawNeonAura\(cx \+ sway, footY \+ bob \+ bobP, auraRarity, false\)/);
 assert.match(src,/drawNeonAura\(cx \+ sway, footY \+ bob \+ bobP, auraRarity, true\)/);
});
