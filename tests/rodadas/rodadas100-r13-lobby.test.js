import test from 'node:test'; import assert from 'node:assert/strict';
import {newCoopCampaign,makeCmd,room} from '../support/coop.js';
function lobby(){ const s=room.newCampaign('t',7);
 room.addPlayer(s,{playerId:'a',name:'A',tokenHash:'ha',recoveryHash:'ra'});
 room.addPlayer(s,{playerId:'b',name:'B',tokenHash:'hb',recoveryHash:'rb'});
 room.setReady(s,'a'); room.setReady(s,'b'); return s; }
test('r13: transferir anfitrião desfaz prontidões e novo anfitrião inicia',()=>{
 const s=lobby(), cmd=makeCmd();
 assert.equal(cmd(s,'b','session.transfer',{playerId:'a'}).ok,false); // convidado não
 const r=cmd(s,'a','session.transfer',{playerId:'b'}); assert.equal(r.ok,true);
 assert.equal(s.hostId,'b'); assert.equal(s.players.a.ready,false); assert.equal(s.players.b.ready,false);
 room.setReady(s,'a'); room.setReady(s,'b');
 assert.equal(cmd(s,'a','session.start',{}).ok,false);
 assert.equal(cmd(s,'b','session.start',{}).ok,true);
 // depois de iniciar, lobby fechado
 assert.equal(cmd(s,'b','session.kick',{playerId:'a'}).ok,false);
});
test('r13: expulsar libera vaga, identidade some, convite renova',()=>{
 const s=lobby(), cmd=makeCmd();
 assert.equal(cmd(s,'b','session.kick',{playerId:'a'}).ok,false);
 assert.equal(cmd(s,'a','session.kick',{playerId:'a'}).ok,false);
 const r=cmd(s,'a','session.kick',{playerId:'b'}); assert.equal(r.ok,true);
 assert.equal(s.players.b,undefined); assert.equal(s.players.a.ready,false);
 assert.equal(room.authenticate(s,'hb'),null);
 assert.equal(room.renewInvite(s,'a','hash-novo',Date.now()+60000).ok,true);
 const j=room.joinWithInvite(s,'hash-novo',Date.now(),{playerId:'c',name:'C',tokenHash:'hc',recoveryHash:'rc'});
 assert.equal(j.ok,true); assert.equal(s.players.c.slot,1);
});
test('r13: dois clientes HTTP reais — expulsar e novo convite', async()=>{
 const {startServer}=await import('../../src/coop/servidor/node-server.js');
 const {RemoteGameAdapter}=await import('../../src/coop/cliente/remote-adapter.js');
 const {mkdtempSync}=await import('node:fs'); const {tmpdir}=await import('node:os'); const {join}=await import('node:path');
 const srv=await startServer({port:0,dataDir:mkdtempSync(join(tmpdir(),'aldenor-r13-')),seed:5});
 try{
  const base=`http://127.0.0.1:${srv.port}`;
  const a=new RemoteGameAdapter(base), b=new RemoteGameAdapter(base), c=new RemoteGameAdapter(base);
  const created=await a.create('Kael'); await b.join(created.campaignId,created.invite,'Aliada');
  await a.refresh();
  assert.equal((await a.command('session.kick',{playerId:b.playerId})).ok,true);
  assert.equal((await b.refresh()).status,401); // identidade expulsa não autentica
  const ren=await a.renewInvite(); assert.equal(ren.ok,true);
  assert.equal((await c.join(created.campaignId,ren.invite,'Nova')).ok,true);
 } finally { await srv.close(); }
});
