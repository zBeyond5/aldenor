const assert=require('node:assert/strict');const test=require('node:test');const fs=require('node:fs');
test('tiles sem xadrez (x+y)%2 na base',()=>{
 const src=fs.readFileSync('src/game/mundo/11-terreno-e-decoracao.js','utf8');
 assert.ok(!src.includes('(x + y) % 2'));
 assert.match(src,/function patchTone/);
});
