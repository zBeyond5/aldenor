const assert=require('node:assert/strict');const test=require('node:test');
test('coop: ids reservados recusados sem mutar recibos',async()=>{
 const room=await import('../../src/coop/servidor/room.js');
 const s=room.newCampaign('camp-x',7);
 room.addPlayer(s,{playerId:'a',name:'Kael',tokenHash:'ha',recoveryHash:'ra'});
 for(const id of['__proto__','constructor','prototype']){
  const r=room.applyCommand(s,{id,actorId:'a',type:'session.ready',payload:{},revision:s.revision},1000);
  assert.equal(r.ok,false,id);
 }
 assert.equal(Object.keys(s.receipts).length,0);
 assert.equal({}.polluted,undefined);
 const r2=room.applyCommand(s,{id:'ok-1',actorId:'__proto__',type:'session.ready',payload:{},revision:s.revision},1000);
 assert.equal(r2.ok,false);
});
