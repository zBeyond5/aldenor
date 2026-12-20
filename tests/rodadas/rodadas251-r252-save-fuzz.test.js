const test=require('node:test');const assert=require('node:assert/strict');
const {saveCodec,readEnvelope}=require('../support/save-codec.js');
test('r252: fuzz do codigo de save nunca lanca; aceito so com payload identico',()=>{
 const c=saveCodec();const code=c.encodeSaveV4();
 const payloadOriginal=JSON.stringify(readEnvelope(code).payload);
 let seed=251;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
 let recusados=0,aceitosMeta=0;
 for(let i=0;i<500;i++){
  const a=code.split('');const pos=Math.floor(rnd()*a.length);
  const novo='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'[Math.floor(rnd()*64)];
  if(novo===a[pos])continue;a[pos]=novo;
  let r;assert.doesNotThrow(()=>{r=c.decodeSave(a.join(''))});
  if(r.ok){aceitosMeta++;assert.equal(JSON.stringify(r.payload),payloadOriginal)}
  else{recusados++;assert.ok(r.error&&r.error.length>10)}
 }
 assert.ok(recusados>=450,`recusados ${recusados} aceitosMeta ${aceitosMeta}`);
 assert.equal(c.decodeSave(code).ok,true);
});
