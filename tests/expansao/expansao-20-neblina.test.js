const test=require("node:test"),assert=require("node:assert/strict");
let E;test.before(async()=>{E=await import("../../src/shared/expansao/expansao-especies.js")});
test("20 neblina costa: cao pegadas/alvo sem cor, mariposa reflexo/asa dupla",()=>{
 assert.equal(E.climaRegional({janela:1},"costa"),"neblina");
 assert.equal(E.especiePresente("cao_de_cerracao",{janela:1,atual:"chuva"}),true);
 assert.equal(E.especiePresente("cao_de_cerracao",{janela:0,atual:"ceu_aberto"}),false);
 const i=E.especieIntent("cao_de_cerracao",0,{alvo:"Kael"});
 assert.match(i.aviso,/Pegadas/);assert.match(i.aviso,/Kael ◆/);
 const m=[0,1].map(x=>E.especieIntent("mariposa_do_farol",x));
 assert.equal(m[0].estado,"reflexo");assert.match(m[0].aviso,/asa dupla/);
 assert.ok(E.especieDanoRecebido("mariposa_do_farol",20,"reflexo")<20);
 assert.ok(E.especieDanoRecebido("mariposa_do_farol",20,"verdadeiro")>20);
 for(const id of["cao_de_cerracao","mariposa_do_farol"]){const e=E.especieDe(id);
  assert.equal(e.map,"costa_do_naufragio");assert.ok(e.x>0&&e.y>0);}
});
test("20 pista Maren independente, sem terceira pedra",()=>{
 const p={};E.pistaRegistrar(p,"maren_nevasca");
 assert.equal(p.maren_nevasca,true);assert.equal(p.ordem_data_conectada,undefined);
 assert.equal(JSON.stringify(p).includes("terceira"),false);
});
