import test from 'node:test'; import assert from 'node:assert/strict';
test('r14: sem socket não há presença; recover revoga e exige hello novo', async()=>{
 const room=await import('../../src/coop/servidor/room.js');
 const s=room.newCampaign('t',7);
 room.addPlayer(s,{playerId:'a',name:'A',tokenHash:'ha',recoveryHash:'ra',connected:false});
 room.addPlayer(s,{playerId:'b',name:'B',tokenHash:'hb',recoveryHash:'rb',connected:false});
 assert.equal(room.setReady(s,'a').ok,false); // fantasma não marca pronto
 room.setConnected(s,'a',true); room.setConnected(s,'b',true);
 room.setReady(s,'a'); room.setReady(s,'b');
 const gen=s.players.b.connectionGeneration;
 const rec=room.recover(s,'rb','hb2'); assert.equal(rec.ok,true);
 assert.equal(s.players.b.connected,false); assert.equal(s.players.b.ready,false);
 assert.ok(s.players.b.connectionGeneration>gen); // socket antigo revogado
 assert.equal(room.validateSessionStart(s,'a').ok,false); // não inicia com fantasma
 room.setConnected(s,'b',true); room.setReady(s,'b');
 assert.equal(room.validateSessionStart(s,'a').ok,true);
});
test('r14: HTTP create/join nascem desconectados, stream conecta', async()=>{
 const {startServer}=await import('../../src/coop/servidor/node-server.js');
 const {mkdtempSync}=await import('node:fs'); const {tmpdir}=await import('node:os'); const {join}=await import('node:path');
 const srv=await startServer({port:0,dataDir:mkdtempSync(join(tmpdir(),'aldenor-r14-')),seed:5});
 try{
  const base=`http://127.0.0.1:${srv.port}`;
  const created=await (await fetch(base+'/campaigns',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Kael'})})).json();
  assert.equal(created.snapshot.players[created.playerId].connected,false);
  const joined=await (await fetch(`${base}/campaigns/${created.campaignId}/join`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({invite:created.invite,name:'Aliada'})})).json();
  assert.equal(joined.snapshot.players[joined.playerId].connected,false);
  const {RemoteGameAdapter}=await import('../../src/coop/cliente/remote-adapter.js');
  const b=new RemoteGameAdapter(base); Object.assign(b,joined);
  await b.connectEvents();
  const snap=await b.refresh();
  assert.equal(snap.snapshot.players[joined.playerId].connected,true);
  b.eventsAbort.abort();
 } finally { await srv.close(); }
});
