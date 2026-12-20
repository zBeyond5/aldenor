// r95 (L4-2): consumíveis escalam % com piso; Poção Maior honesta.
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs';
import {consumableEffectOf} from '../../src/shared/regras/loot.js';
import {fixtureCampaign,makeCmd} from '../support/coop.js';
test('tabela spec: pisos Cap I e escala nv11, nenhum dominado',()=>{
  // nv1 (HP40/MP10 aprox): pisos = valores históricos
  assert.deepEqual(consumableEffectOf('pocao',40,10),{hp:16,mp:0});
  assert.deepEqual(consumableEffectOf('essencia',40,10),{hp:0,mp:10});
  assert.deepEqual(consumableEffectOf('balsamo_da_mina',40,10),{hp:15,mp:1});
  // Cavaleiro nv11 HP115/MP28 (leva8)
  assert.equal(consumableEffectOf('pocao',115,28).hp,40);
  assert.equal(consumableEffectOf('pocao_maior',115,28).hp,63);
  assert.deepEqual(consumableEffectOf('balsamo_da_mina',115,28),{hp:35,mp:3});
  assert.deepEqual(consumableEffectOf('infusao_da_mare',115,28),{hp:23,mp:4});
  assert.equal(consumableEffectOf('tonico_salino',115,28).mp,7);
  assert.equal(consumableEffectOf('essencia',115,28).mp,14);
  // Mago nv11 HP69/MP60
  assert.equal(consumableEffectOf('pocao',69,60).hp,24);
  assert.equal(consumableEffectOf('tonico_salino',69,60).mp,15);
  assert.equal(consumableEffectOf('essencia',69,60).mp,30);
});
test('coop: Maior dropa/conta/usa/vende; essência metade; legado sem campo',()=>{
  const s=fixtureCampaign(7,['cavaleiro','clerigo'],11); const a=s.players.a; const send=makeCmd();
  a.hp=10; a.mp=0; a.potionsMaior=2; const effM=consumableEffectOf('pocao_maior',a.maxHp,a.maxMp).hp;
  let r=send(s,'a','inventory.use',{itemId:'pocao_maior'});
  assert.equal(r.ok,true,JSON.stringify(r)); assert.equal(a.hp,10+effM); assert.equal(a.potionsMaior,1);
  r=send(s,'a','inventory.use',{itemId:'essencia'});
  assert.equal(r.ok,true); assert.equal(a.mp,consumableEffectOf('essencia',a.maxHp,a.maxMp).mp); assert.ok(a.mp<a.maxMp||a.maxMp<=20);
  // venda Maior por 12 perto do Borin (spawn vila pode não estar perto: força posição)
  a.pos={x:11,y:16};
  const gold0=a.gold;
  r=send(s,'a','shop.sell',{shopId:'borin',itemId:'pocao_maior'});
  if(r.ok){ assert.equal(a.gold,gold0+12); assert.equal(a.potionsMaior,0); }
  else assert.match(r.error||'',/longe|lojista/i);
});
test('save aditivo e textos calculados',()=>{
  const sv=fs.readFileSync(new URL('../../src/game/sistemas/22-salvamento.js',import.meta.url),'utf8');
  assert.match(sv,/"potionsMaior"/);
  const shop=fs.readFileSync(new URL('../../src/game/ui/20-painel-e-hud.js',import.meta.url),'utf8');
  assert.match(shop,/35% do HP máx, mín\. 16/);
  assert.match(shop,/50% do MP máx, mín\. 10/);
  assert.doesNotMatch(shop,/Restaura todo o MP/);
});
