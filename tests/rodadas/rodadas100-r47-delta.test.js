import test from 'node:test'; import assert from 'node:assert/strict';
import '../support/coop.js'; import * as room from '../../src/coop/servidor/room.js';
test('r47: delta de movimento leva só quem moveu',()=>{
 const s=room.newCampaign('m',7);
 room.addPlayer(s,{playerId:'a',name:'Kael',tokenHash:'ha',recoveryHash:'ra'});
 room.addPlayer(s,{playerId:'b',name:'Aliada',tokenHash:'hb',recoveryHash:'rb'});
 room.setReady(s,'a'); room.setReady(s,'b'); room.startSession(s,'a');
 const r=room.applyCommand(s,{id:'m1',actorId:'a',type:'explore.move',
   payload:{dx:1,dy:0,seq:1},revision:s.revision},10000);
 assert.equal(r.ok,true,r.error);
 const d=room.snapshotForCommand(s,'explore.move',r);
 assert.deepEqual(Object.keys(d.players),['a']);
 assert.ok(JSON.stringify(d).length<400,'delta '+JSON.stringify(d).length+'B');
});
