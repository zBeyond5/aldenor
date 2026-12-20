const test=require("node:test"),assert=require("node:assert/strict");
let E;test.before(async()=>{E=await import("../../src/shared/expansao/expansao-especies.js")});
test("22 neve passo: lobo dois botes defesa quebra, ibex bloqueio vulneravel",()=>{
 assert.equal(E.climaRegional({janela:2},"passo"),"neve");
 assert.equal(E.especiePresente("lobo_de_geada",{janela:2}),true);
 assert.equal(E.especiePresente("ibex_de_cristal",{janela:0}),false);
 const l=[0,1,2].map(i=>E.especieIntent("lobo_de_geada",i,{alvo:"Kael"}));
 assert.match(l[0].aviso,/marca|presa/i);assert.equal(l[1].tipo,"heavy");assert.equal(l[2].tipo,"heavy");
 assert.ok(E.especieDefesaQuebra("lobo_de_geada","marcando")>0);
 assert.ok(E.especieDefesaQuebra("lobo_de_geada","primeiro_bote")>0);
 assert.equal(E.especieDefesaQuebra("lobo_de_geada","recuo"),0);
 const ib=[0,1,2].map(i=>E.especieIntent("ibex_de_cristal",i));
 assert.match(ib[0].aviso,/baixa a cabeça|investir/i);assert.equal(ib[1].tipo,"heavy");
 assert.ok(E.especieDanoRecebido("ibex_de_cristal",20,"pos_investida",{vulneravel:true})>20);
 assert.equal(E.especieDanoRecebido("ibex_de_cristal",20,"pos_investida",{}),20);
 for(const id of["lobo_de_geada","ibex_de_cristal"]){const e=E.especieDe(id);assert.equal(e.map,"vila");}
});
