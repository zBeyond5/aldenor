// r102 (D3 leva11 + L12-1): herói inteiro na arena, placa do chefe
// abaixo do HUD a 320, aura na escala do corpo.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('escala do chefe cede até caber placa+selo (piso 5)',()=>{
  assert.match(read('src/game/mundo/13-renderizacao-das-cenas.js'),
    /while \(es > 5 && 202 - \(anchor \+ 1\) \* es - hover < 62\) es--/);
});
test('herói deslocado p/ dentro do recorte e aura u=5',()=>{
  const s=read('src/game/mundo/13-renderizacao-das-cenas.js');
  assert.match(s,/drawSprite\(hsBattle\.map, hsBattle\.pal, 50 \+ \(b\.pLunge/);
  assert.match(s,/heroAuraRarity, false, 5/);
});
test('retrato reserva topo do HUD, centra conteúdo e fonte compensa',()=>{
  const l=read('src/game/mundo/14-loop-e-desempenho.js');
  assert.match(l,/topReserve = 10, skyCrop = 6/);
  assert.match(l,/CAM\.battleScale = s/);
  assert.match(read('src/game/mundo/13-renderizacao-das-cenas.js'),/1 \/ \(CAM\.battleScale \|\| 1\)/);
});
