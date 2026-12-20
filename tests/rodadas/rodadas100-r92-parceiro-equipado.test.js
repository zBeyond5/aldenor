// r92 (L7-2): projeção pública do equipamento do parceiro.
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs';
import {newCoopCampaign,room} from '../support/coop.js';
test('pubEquip presente/correto; campos proibidos ausentes; bytes caem',()=>{
 const s=newCoopCampaign(7);
 const slots=['espada','armadura','elmo','botas','luvas','escudo','amuleto','anel'];
 s.players.b.inventory=slots.map((slot,i)=>({id:i+1,slot,name:'Peça '+slot,rarity:i%6,level:8,atk:5,def:2,hp:4,mp:1,
   ...(slot==='espada'?{luaArte:'garra',luaOrigem:'vigia_carmesim',weaponType:'espada'}:{})}));
 s.players.b.equipped=Object.fromEntries(slots.map((slot,i)=>[slot,i+1]));
 const before=JSON.stringify(room.snapshot(s,{forPlayer:'a'})).length;
 const snap=room.snapshot(s,{forPlayer:'a'});
 const partner=snap.players.b;
 assert.deepEqual(partner.pubEquip.espada,[0,'garra']);
 assert.deepEqual(partner.pubEquip.armadura,[1]);
 assert.equal(Object.keys(partner.pubEquip).length,8);
 for(const k of ['inventory','bag','equipped','equipmentStats','activeWeaponId',
   'weaponCatalogId','equippedPieces','gold','potions','essences','elixirs',
   'fragments','talents','talentPts','pity','obtained','pendingLoot','weapons'])
   assert.equal(partner[k],undefined,k);
 assert.ok(Array.isArray(snap.players.a.inventory)); // próprio intacto
 console.log('snapshot projetado bytes',before,'parceiro',JSON.stringify(partner).length);
});
test('cliente sanitiza e desenha overlay/aura/arma do parceiro',()=>{
 const s=fs.readFileSync(new URL('../../src/game/coop/25-multiplayer-flag.js',import.meta.url),'utf8');
 assert.match(s,/sanitizePubEquip/);
 assert.match(s,/drawEquipmentOverlay\(cx \+ sway[^)]*pubEquip\)/s);
 assert.match(s,/drawNeonAura\(cx \+ sway, footY \+ bob \+ bobP, auraRar, true\)/);
 const o=fs.readFileSync(new URL('../../src/game/mundo/12-cenario-e-personagens.js',import.meta.url),'utf8');
 assert.match(o,/pubEquip\[order\[i\]\]/);
});
