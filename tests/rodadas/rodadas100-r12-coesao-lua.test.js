import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const src=f=>readFileSync(new URL('../../src/game/'+(JSON.parse(readFileSync(new URL('../../src/manifest.json',import.meta.url),'utf8')).game.find(e=>e.endsWith('/'+f))||f),import.meta.url),'utf8');
test('r12: Lua não é Amanhecer (conjunto, reroll, raridade, save)', async()=>{
 assert.match(src('06-estado-e-equipamentos.js'),/!isLuaItem\(it\) && !it\.talismaVigilia\) n\+\+/);
 assert.match(src('06-estado-e-equipamentos.js'),/Fragmentos do Amanhecer não a reforjam/);
 assert.match(src('22-salvamento.js'),/LUA_NAME_BY_ARTE\[arte\]/);
 assert.match(src('21-menu.js'),/LUA_FLAVOR/);
 const {inventoryReroll,inventoryUpgradeRarity,refreshPlayer}=await import('../../src/coop/servidor/campaign.js');
 const actor={fragments:99,level:3,inventory:[{id:1,slot:'espada',name:'Garra do Vigia',rarity:4,luaOrigem:'vigia_carmesim',luaArte:'garra',atk:9,def:0,hp:0,mp:0}],equipped:{espada:1},obtained:{}};
 assert.match(inventoryReroll({},actor,1,{next:()=>0},[]).error,/Lua Sangrenta/);
 assert.match(inventoryUpgradeRarity({},actor,1,[]).error,/Lua Sangrenta/);
 assert.equal(actor.fragments,99); // recusado sem gastar
 refreshPlayer(actor,{preserveCurrent:true});
 assert.equal(actor.equippedPieces,0); // não conta conjunto no coop
});
