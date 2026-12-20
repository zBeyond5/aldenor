import test from 'node:test'; import assert from 'node:assert/strict';
import {newCoopCampaign,room} from '../support/coop.js';
test('r17: snapshot por destinatário não carrega inventário do parceiro',()=>{
 const s=newCoopCampaign(7);
 for(let i=0;i<40;i++) s.players.b.inventory.push({id:100+i,slot:'anel',name:'Anel do Amanhecer',rarity:2,level:3,atk:2,def:0,hp:0,mp:1});
 const full=JSON.stringify(room.snapshot(s)).length;
 const mine=room.snapshot(s,{forPlayer:'a'});
 const mineLen=JSON.stringify(mine).length;
 assert.equal(mine.players.b.inventory,undefined);
 assert.ok(Array.isArray(mine.players.a.inventory));
 assert.ok(mine.players.b.name && mine.players.b.pos && mine.players.b.hp>0);
 console.log('snapshot completo',full,'projetado',mineLen);
 assert.ok(mineLen<full*0.65,`${mineLen} vs ${full}`);
 const cmd=room.snapshotForCommand(s,'battle.choose',{ok:true,events:[]},'a');
 assert.equal(cmd.players.b.inventory,undefined);
});
