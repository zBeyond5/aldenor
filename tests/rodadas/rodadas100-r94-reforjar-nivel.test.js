// r94 (L5-2): reforjar nível do Amanhecer.
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs';
import {reforgeLevelCostOf,itemStatsAtLevel} from '../../src/shared/regras/loot.js';
import {newCoopCampaign,room,makeCmd} from '../support/coop.js';
test('custo max(2,delta) e stats escalam (simulação spec)',()=>{
  assert.equal(reforgeLevelCostOf(1,8),7);
  assert.equal(reforgeLevelCostOf(1,11),10);
  assert.equal(reforgeLevelCostOf(8,10),2);
  assert.equal(reforgeLevelCostOf(8,8),null);
  assert.equal(reforgeLevelCostOf(9,8),null);
  // Espada Lendária ATK 6 nv1 → 17 nv8 → 21 nv11 (medido leva8)
  assert.equal(itemStatsAtLevel('espada',4,1).atk,6);
  assert.equal(itemStatsAtLevel('espada',4,8).atk,17);
  assert.equal(itemStatsAtLevel('espada',4,11).atk,21);
  assert.deepEqual(itemStatsAtLevel('armadura',3,8),{atk:0,def:9,hp:28,mp:0});
});
test('coop: servidor valida custo/nível/Lua/catalog; equipado mantém',()=>{
  const s=newCoopCampaign(7); const a=s.players.a;
  a.level=8; a.fragments=20;
  a.inventory=[{id:1,slot:'espada',name:'Espada do Amanhecer',rarity:4,level:1,atk:6,def:0,hp:0,mp:0,weaponType:'espada'},
               {id:2,slot:'anel',name:'Anel da Lua',rarity:4,level:1,atk:5,def:0,hp:0,mp:1,luaArte:'anel'}];
  a.equipped={espada:1};
  const send=makeCmd(); const cmd=(itemId,extra={})=>send(s,'a','inventory.reforgeLevel',{itemId,...extra});
  assert.equal(cmd(2).ok,false); // Lua recusa
  assert.equal(cmd(1,{cost:1}).ok,false); // payload forjado recusado (exactKeys)
  const r=cmd(1); assert.equal(r.ok,true,JSON.stringify(r));
  assert.equal(a.inventory[0].level,8);
  assert.equal(a.inventory[0].atk,17);
  assert.equal(a.fragments,13);
  assert.equal(a.equipped.espada,1);
  assert.equal(cmd(1).ok,false); // já no nível
});
test('solo: dois toques com antes→depois; recusas pt-BR',()=>{
  const s=fs.readFileSync(new URL('../../src/game/sistemas/06-estado-e-equipamentos.js',import.meta.url),'utf8');
  assert.match(s,/reforgeConfirmId/); assert.match(s,/Toque de novo para confirmar/);
  assert.match(s,/já está no seu nível/);
  const m=fs.readFileSync(new URL('../../src/game/ui/21-menu.js',import.meta.url),'utf8');
  assert.match(m,/Reforjar nível/);
});
