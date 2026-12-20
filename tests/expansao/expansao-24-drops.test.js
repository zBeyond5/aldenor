const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
let E;test.before(async()=>{E=await import("../../src/shared/expansao/expansao-especies.js")});
test("24 cobertura: toda especie tem drop exclusivo, zero orfaos",()=>{
 const inv=JSON.parse(fs.readFileSync("docs/expansao/INVENTARIO.json","utf8"));
 const especies=inv.categorias.especies.map(e=>e.id);
 const cob=E.dropsCobertura(especies);
 assert.equal(cob.orfaos.length,0,JSON.stringify(cob.orfaos));
 assert.equal(cob.compartilhados.length,0,JSON.stringify(cob.compartilhados));
 assert.equal(cob.linhas.length,especies.length);
 for(const id of["enxame_olhos","vigia_carmesim","tecela_carmesim","golem_sangue","king","dragon"])
  assert.ok(cob.linhas.find(l=>l.especie===id),id);
 assert.equal(E.ESPECIES_EXPANSAO.length+1,12); // 11 + Caramujo
});
test("24 trofeu chefe nao repete premio, unico nao vende, 1000 vitorias distribuicao",()=>{
 const col={};let r=E.especieRecompensa(col,"king","k1",0,false);
 assert.equal(r.trofeu,true);r=E.especieRecompensa(col,"king","k2",0,false);
 assert.equal(r.item,null);
 assert.equal(E.trofeuPodeVender({coroa_rei_esqueleto:1},"coroa_rei_esqueleto"),false);
 assert.equal(E.trofeuPodeVender({coroa_rei_esqueleto:2},"coroa_rei_esqueleto"),true);
 // 1000 vitórias simuladas por família: taxa efetiva com garantia
 for(const id of["slime","besouro_de_ambar"]){
  const c={};let drops=0;let seed=42;const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for(let i=0;i<1000;i++){const x=E.especieRecompensa(c,id,"e"+i,rnd(),false);if(x.item)drops++;}
  assert.ok(drops>200&&drops<450,id+" "+drops); // 20% bruto + garantia + troféu
 }
});
test("24 migracao/entrega offline pendente recuperavel",()=>{
 const col={};const r=E.especieRecompensa(col,"slime","s1",0,true);
 assert.ok(r.pendente);assert.equal(E.especieResgatarPendente(col,"slime"),r.pendente);
 assert.equal(E.especieResgatarPendente(col,"slime"),null);
});
