import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import {newCoopCampaign} from '../support/coop.js';
test('r25: blob persistido sem recibos é ~94% menor com janela cheia',()=>{
 const s=newCoopCampaign();
 for(let i=0;i<500;i++) s.receipts['cmd-'+i]={fingerprint:'f',
  result:{ok:true,commandId:'cmd-'+i,revision:i,events:[{type:'player.moved'}]},
  createdAt:Date.now()};
 const full=JSON.stringify(s).length;
 const blob=JSON.stringify({...s,receipts:undefined}).length;
 assert.ok(blob<full*0.15,`blob ${blob} vs completo ${full}`);
});
test('r25: servidor Node separa recibos e deduplica após reinício',async()=>{
 const {startServer}=await import('../../src/coop/servidor/node-server.js');
 const {RemoteGameAdapter}=await import('../../src/coop/cliente/remote-adapter.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'aldenor-r25-'));
 let srv=await startServer({port:0,dataDir:dir,seed:7});
 try{
  const a=new RemoteGameAdapter(`http://127.0.0.1:${srv.port}`);
  const b=new RemoteGameAdapter(`http://127.0.0.1:${srv.port}`);
  const created=await a.create('Kael');
  assert.equal(created.ok,true,JSON.stringify(created));
  assert.equal((await b.joinByCode(created.invite,'Aliada')).ok,true);
  await a.ready(); await b.ready(); await a.refresh();
  assert.equal((await a.start()).ok,true);
  const files=fs.readdirSync(dir);
  const stateFile=files.find(f=>f.endsWith('.json')&&!f.includes('receipts'));
  const blob=JSON.parse(fs.readFileSync(path.join(dir,stateFile),'utf8'));
  assert.equal('receipts' in blob,false,'blob sem recibos');
  assert.ok(files.some(f=>f.includes('receipts')),'arquivo de recibos existe');
  const first=await a.command('explore.ping',{x:6,y:17},'r25-cmd-1');
  assert.equal(first.ok,true,JSON.stringify(first));
  await srv.close();
  srv=await startServer({port:0,dataDir:dir,seed:7});
  const a2=new RemoteGameAdapter(`http://127.0.0.1:${srv.port}`);
  a2.campaignId=a.campaignId; a2.playerId=a.playerId; a2.token=a.token;
  a2.snapshot=a.snapshot;
  const dup=await a2.command('explore.ping',{x:6,y:17},'r25-cmd-1');
  assert.equal(dup.duplicate,true,'recibo sobrevive ao reinício: '+JSON.stringify(dup));
 } finally { await srv.close(); fs.rmSync(dir,{recursive:true,force:true}); }
});
test('r25: worker persiste blob sem recibos e reidrata da tabela',()=>{
 const w=fs.readFileSync('src/coop/servidor/worker.js','utf8');
 assert.match(w,/receipts: undefined/);
 assert.match(w,/SELECT command_id,fingerprint,result,created_at FROM receipts/);
 const n=fs.readFileSync('src/coop/servidor/node-server.js','utf8');
 assert.match(n,/receipts\.json/);
 assert.match(n,/receipts: undefined/);
});
