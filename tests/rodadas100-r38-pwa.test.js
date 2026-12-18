const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const vm=require('node:vm');
// Simula o SW gerado (build.js) com caches/fetch falsos.
function loadSw(fetchImpl){
  const build=fs.readFileSync('build.js','utf8');
  const tpl=build.match(/writeFileSync\(join\(dist, 'sw\.js'\), `([\s\S]*?)`, 'utf8'\)/)[1]
    .replace('${buildHash}','teste');
  const handlers={};const store=new Map();
  const cache={addAll:async()=>{},add:async()=>{},put:async(req,res)=>store.set(req.url||req,res),
    match:async(req)=>store.get(typeof req==='string'?req:req.url)};
  const ctx={console,URL,Response,setTimeout,clearTimeout,
    fetch:fetchImpl,
    caches:{open:async()=>cache,keys:async()=>[ ],delete:async()=>true,
      match:async(req)=>cache.match(req)},
    self:{location:{origin:'https://aldenor.example'},
      addEventListener:(t,f)=>handlers[t]=f,skipWaiting:async()=>{},
      clients:{claim:async()=>{}}}};
  ctx.self.caches=ctx.caches;
  vm.createContext(ctx);vm.runInContext(tpl,ctx);
  return {handlers,store};
}
async function dispatchFetch(sw,url,mode='cors'){
  let out;const req={url,method:'GET',mode};
  sw.handlers.fetch({request:req,respondWith:(p)=>out=p});
  return out;
}
test('r38: SW nao cacheia erro HTTP e cai para o shell offline',async()=>{
  const notFound=new Response('nope',{status:404});
  // Response de teste precisa type basic
  Object.defineProperty(notFound,'type',{value:'basic'});
  let sw=loadSw(async()=>notFound);
  const res=await dispatchFetch(sw,'https://aldenor.example/index.html');
  assert.equal(res.status,404);
  await new Promise(r=>setTimeout(r,10));
  assert.equal(sw.store.size,0,'404 fora do cache');
  // offline com shell em cache: navegacao recebe o shell
  sw=loadSw(async()=>{throw new Error('offline')});
  const shell=new Response('<html>aldenor</html>',{status:200});
  sw.store.set('index.html',shell);
  const nav=await dispatchFetch(sw,'https://aldenor.example/alguma-rota','navigate');
  assert.equal(await nav.text(),'<html>aldenor</html>');
  // offline sem cache e sem navegacao: 504 explicito, nao undefined
  const other=await dispatchFetch(sw,'https://aldenor.example/icon-192.png');
  assert.equal(other.status,504);
});
