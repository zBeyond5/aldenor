const assert=require('node:assert/strict');const test=require('node:test');
test('snapshot de batalha é leve e menor que o completo',async()=>{
 const room=await import('../../src/coop/servidor/room.js');
 await import('../support/coop.js');
 const s=room.newCampaign('camp-p',7);
 room.addPlayer(s,{playerId:'a',name:'Kael',tokenHash:'ha',recoveryHash:'ra'});
 room.addPlayer(s,{playerId:'b',name:'Lia',tokenHash:'hb',recoveryHash:'rb'});
 const full=JSON.stringify(room.snapshot(s)).length;
 const battle=room.snapshotForCommand(s,'battle.choose',{ok:true,events:[]});
 assert.equal(battle.light,true);
 assert.equal(battle.campaign,null);
 const battleLen=JSON.stringify(battle).length;
 assert.ok(battleLen<full*0.8,`leve ${battleLen} vs completo ${full}`);
 const shop=room.snapshotForCommand(s,'shop.buy',{ok:true,events:[]});
 assert.equal(shop.light,false);
});
