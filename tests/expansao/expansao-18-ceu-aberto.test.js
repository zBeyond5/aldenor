const test=require("node:test"),assert=require("node:assert/strict");
let E; test.before(async()=>{E=await import("../../src/shared/expansao/expansao-especies.js")});
test("18 besouro reflete so direto sem ciclo e gaviao pousa",()=>{
 const b=E.especieIntent("besouro_de_ambar",0),a=E.especieIntent("besouro_de_ambar",1);
 assert.equal(b.estado,"refletindo");assert.match(b.aviso,/Defenda|espere/i);
 assert.equal(E.especieReflete("besouro_de_ambar","refletindo","attack"),true);
 assert.equal(E.especieReflete("besouro_de_ambar","refletindo","magic"),false);
 assert.equal(E.especieReflete("besouro_de_ambar","abertura","attack"),false);
 assert.ok(E.especieDanoRecebido("besouro_de_ambar",20,a.estado)>=20);
 const g=[0,1,2].map(i=>E.especieIntent("gaviao_do_meio_dia",i));
 assert.deepEqual(g.map(x=>x.estado),["circulando","mergulho","pousado"]);
 assert.equal(g[2].distancia,0);assert.ok(E.especieDanoRecebido("gaviao_do_meio_dia",20,"pousado")>20);
 assert.equal(E.especiePresente("besouro_de_ambar",{atual:"ceu_aberto",janela:0,semente:1}),true);
 assert.equal(E.especiePresente("besouro_de_ambar",{atual:"chuva",janela:1,semente:1}),false);
});
test("18 recompensa idempotente e uso cosmetico",()=>{
 const col={},r=E.especieRecompensa(col,"besouro_de_ambar","e1",0.9,false);
 assert.equal(r.item,"elitro_solar");assert.equal(r.trofeu,true);
 assert.equal(E.especieRecompensa(col,"besouro_de_ambar","e1",0,false).repetida,true);
 const bag={elitro_solar:1},u=E.especieUsarDrop(bag,col,"besouro_de_ambar");
 assert.equal(u.ok,true);assert.equal(bag.acabamento_dourado_escudo,1);assert.equal(col.cosmeticos.acabamento_dourado_escudo,true);
});
