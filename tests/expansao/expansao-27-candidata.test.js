const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
let S;test.before(async()=>{S=await import("../../src/shared/expansao/expansao-save.js")});
test("27 rollback/backup: falha de atualizacao preserva copia boa",()=>{
 const store=new Map([["save","bom"]]);let fail=false;
 const storage={get:k=>store.get(k)??null,set:(k,v)=>{if(fail&&k==="save")throw new Error("queda");store.set(k,v)}};
 assert.equal(S.writeSaveWithBackup(storage,"save","novo",()=>true).ok,true);
 assert.equal(store.get("save.bak1"),"bom");
 fail=true;const r=S.writeSaveWithBackup(storage,"save","quebrado",()=>true);
 assert.equal(r.ok,false);assert.equal(store.get("save.bak1"),"novo"); // rollback ao anterior integro
 assert.equal(S.writeSaveWithBackup(storage,"save","x",()=>false).ok,false);
});
test("27 cliente incompativel: recusa segura, par antigo sem expansao",()=>{
 assert.equal(S.expansaoCoopCapability({clientProtocol:1,serverProtocol:2}).recusarPar,true);
 const antigo=S.expansaoCoopCapability({clientProtocol:2,serverProtocol:2,clientCapabilities:[],serverCapabilities:["expansao-ordem-v1"]});
 assert.equal(antigo.enabled,false);assert.equal(antigo.recusarPar,false);
});
test("27 migracao idempotente e NG+",()=>{
 const antigo={lvl:5};const m1=S.migrateExpansaoSave(antigo);const m2=S.migrateExpansaoSave(m1);
 assert.deepEqual(m1,m2);assert.ok(m1.expansao.campanha.pistas);
 const ng=S.expansaoNgPlusReset(m1);assert.deepEqual(ng.campanha.pistas,{});
});
test("27 candidata identificada, roteiro e pacote local documentados",()=>{
 const doc=fs.readFileSync(path.join(__dirname,"../../docs/expansao/CANDIDATA-27.md"),"utf8");
 assert.match(doc,/candidata local/i);assert.match(doc,/buildId/);assert.match(doc,/NÃO publicar|não publicar/i);
 assert.match(doc,/Roteiro Android.*10 min/i);assert.match(doc,/restaurar/i);
 assert.match(doc,/p50.*p95.*p99/s);assert.match(doc,/NOT RUN|não executado/i);
});
