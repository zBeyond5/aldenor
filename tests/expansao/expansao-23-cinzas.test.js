const test=require("node:test"),assert=require("node:assert/strict");
let E;test.before(async()=>{E=await import("../../src/shared/expansao/expansao-especies.js")});
test("23 cinzas minas: salamandra ventre, corvo imita so basico sem recursao",()=>{
 assert.equal(E.climaRegional({janela:1},"minas"),"cinzas");
 assert.equal(E.especiePresente("salamandra_de_fuligem",{janela:1}),true);
 assert.equal(E.especiePresente("corvo_da_forja",{janela:0}),false);
 const s=[0,1,2].map(i=>E.especieIntent("salamandra_de_fuligem",i));
 assert.match(s[0].aviso,/acumula|calor/i);assert.equal(s[1].tipo,"heavy");
 assert.ok(E.especieDanoRecebido("salamandra_de_fuligem",20,"ventre")>20);
 const c=E.especieIntent("corvo_da_forja",1,{ultimaAcao:"attack"});
 assert.match(c.aviso,/imitar seu último ataque básico/);
 const c2=E.especieIntent("corvo_da_forja",1,{ultimaAcao:"potion"});
 assert.match(c2.aviso,/investida comum/);assert.doesNotMatch(c2.aviso,/inventário|resgate|recompensa/i);
 for(const id of["salamandra_de_fuligem","corvo_da_forja"])assert.equal(E.especieDe(id).map,"minas_de_brasa");
});
test("23 Brann/Maren duas ordens conectam so com ambas",()=>{
 const a={};E.pistaRegistrar(a,"brann_selo_data");assert.equal(a.ordem_data_conectada,undefined);
 E.pistaRegistrar(a,"maren_nevasca");assert.equal(a.ordem_data_conectada,true);
 const b={};E.pistaRegistrar(b,"maren_nevasca");E.pistaRegistrar(b,"brann_selo_data");
 assert.equal(b.ordem_data_conectada,true);
});
