const test=require("node:test"),assert=require("node:assert/strict");
let E;test.before(async()=>{E=await import("../../src/shared/expansao/expansao-especies.js")});
test("21 tempestade litoral: pinca carregada e rajada max 1 faixa",()=>{
 assert.equal(E.climaRegional({janela:3},"costa"),"tempestade");
 assert.equal(E.especiePresente("caranguejo_para_raios",{janela:3}),true);
 assert.equal(E.especiePresente("raia_de_vendaval",{janela:1}),false);
 const c=[0,1].map(i=>E.especieIntent("caranguejo_para_raios",i));
 assert.match(c[0].aviso,/pinça carregada/i);assert.equal(c[1].tipo,"heavy");
 const r=E.especieIntent("raia_de_vendaval",1);
 assert.equal(r.estado,"rajada");assert.equal(E.rajadaDistancia(0),1);
 assert.equal(E.rajadaDistancia(2),2);assert.equal(E.rajadaDistancia(1),2);
});
