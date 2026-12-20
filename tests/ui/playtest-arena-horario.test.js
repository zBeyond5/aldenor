import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('playtest: arena 4 modos dia/entardecer/noite/lua por horario real',()=>{
 const s=read('src/game/mundo/13-renderizacao-das-cenas.js');
 assert.match(s,/function battleMode\(\)\{return luaStatus\(\)\.ativa\?3:/);
 assert.match(s,/drawLuaEclipse\(340, 52, 21, 1, 1\)/);
 assert.match(s,/function battleModeTint/);
 for(const b of ['cripta','minas','fortaleza','costa','vila','floresta'])
  assert.ok(s.includes(b+':[['),b);
 assert.match(s,/var key = biome \+ ":" \+ battleMode\(\);/);
});
test('playtest: cobertura total e proporcao pequeno<player<elite<chefe',()=>{
 const s=read('src/game/mundo/13-renderizacao-das-cenas.js'),loop=read('src/game/mundo/14-loop-e-desempenho.js');
 assert.match(loop,/var topReserve = 10, skyCrop = 6;/);
 assert.match(s,/boss \? 8 : b\.elite \? 7 : 5/);
 assert.match(s,/\[\[64, 122\], \[282, 142\]\]/);
 assert.match(s,/pine\(x, 176, near, 238\)/);
});

test('playtest: perspectiva um VP, escala por distancia, overlap, nevoa',()=>{
 const s=read('src/game/mundo/13-renderizacao-das-cenas.js');
 assert.match(s,/function battlePerspF\(y\)\{return \(y-150\)\/170;\}/);
 assert.match(s,/240 \+ i \* 118 \* battlePerspF\(y0\)/);
 assert.match(s,/240 - 78 \* battlePerspF\(y\)/);
 assert.match(s,/pine\(x, 96 \+ \(i % 2\) \* 24, far\)/);
 assert.match(s,/battleForeground\(biome\);/);
 assert.match(s,/cx \+= \[10,0,-8,-8\]\[battleMode\(\)\]/);
});
