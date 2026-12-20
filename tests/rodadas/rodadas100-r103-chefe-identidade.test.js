// r103 (L12-2/L12-4): carga da Rainha com nome dela nos dois lados,
// bestiário de chefe declara couraça, painel enxuto.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import {challengeOfOf, elementFactorOf} from '../../src/shared/regras/elements.js';
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('Rainha: Ruptura da Rainha, mesmos cadeados; fator couraça',()=>{
  const ch=challengeOfOf({id:'harpia_rainha',archetype:'harpia_rainha',boss:true,tier:2});
  assert.equal(ch.charges[0].name,'Ruptura da Rainha');
  assert.deepEqual(ch.charges[0].locks.map(l=>l.type),['status','elemento','dano']);
  assert.equal(elementFactorOf('sombra',{id:'harpia_rainha',archetype:'harpia_rainha',boss:true,tier:2}),1);
  assert.equal(elementFactorOf('luz',{id:'harpia_rainha',archetype:'harpia_rainha',boss:true,tier:2}),0.85);
  assert.match(read('src/game/combate/02-missoes-classes-e-combate.js'),/Ruptura da Rainha/);
});
test('bestiário chefe sem ×2; painel sem linha permanente de consumíveis',()=>{
  assert.match(read('src/game/ui/21-menu.js'),/couraça de chefe: /);
  assert.doesNotMatch(read('src/game/ui/20-painel-e-hud.js'),/Consumíveis nesta batalha/); // playtest: sem linha permanente
  assert.doesNotMatch(read('src/game/combate/17-encontros-de-batalha.js'),/Abra todos para interromper; cada cadeado aberto/);
});
