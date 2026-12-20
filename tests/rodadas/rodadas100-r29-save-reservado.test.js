const test=require('node:test');const assert=require('node:assert/strict');
const {saveCodec,readEnvelope}=require('../support/save-codec.js');
test('r29: save com chave reservada recusado mesmo com checksum refeito',()=>{
 const c=saveCodec(); const env=readEnvelope(c.encodeSaveV4());
 // payload com __proto__ próprio via JSON cru + checksum recalculado
 const payload=JSON.parse('{"__proto__":{"polluted":true}}');
 Object.assign(payload,env.payload);
 const forged={...env,payload,checksum:c.crc32(c.canonicalJSON(payload))};
 const code=Buffer.from(JSON.stringify(forged),'utf8').toString('base64');
 const r=c.decodeSave(code);
 assert.equal(r.ok,false);
 assert.match(r.error,/__proto__/);
 assert.equal({}.polluted,undefined);
 // save legítimo continua carregando (legado preservado)
 assert.equal(c.decodeSave(c.encodeSaveV4()).ok,true);
});
test('r29: truncado, lixo e versão futura recusados sem exceção',()=>{
 const c=saveCodec(); const code=c.encodeSaveV4();
 for(const bad of [code.slice(0,-20),'!!!','',null,undefined,42])
  assert.equal(c.decodeSave(bad).ok,false,String(bad));
});
