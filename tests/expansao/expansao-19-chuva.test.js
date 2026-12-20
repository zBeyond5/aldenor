const test=require("node:test"),assert=require("node:assert/strict");
let E;test.before(async()=>{E=await import("../../src/shared/expansao/expansao-especies.js")});
test("19 ra anuncia alvo fixo, salto defendivel, frasco sem cura extra",()=>{
 const i=E.especieIntent("ra_de_vidro",0,{alvo:"Kael"});
 assert.equal(i.estado,"inflando");assert.match(i.aviso,/Kael/);assert.match(i.aviso,/não muda/);
 assert.equal(E.especieIntent("ra_de_vidro",1,{alvo:"Kael"}).tipo,"heavy");
 assert.equal(E.especiePresente("ra_de_vidro",{atual:"chuva",janela:1}),true);
 assert.equal(E.especiePresente("ra_de_vidro",{atual:"ceu_aberto",janela:0}),false);
 const e=E.especieDe("ra_de_vidro");assert.notDeepEqual([e.x,e.y],[19,10]);
 const col={},bag={membrana_de_cristal:1},u=E.especieUsarDrop(bag,col,"ra_de_vidro");
 assert.equal(u.ok,true);assert.equal(u.curaInalterada,true);assert.equal(bag.frasco_mira_cristal,1);
});
test("19 Lia reage a chuva conforme Lamina",()=>{
 assert.match(E.liaChuvaFala(true,true),/Lâmina voltou/);
 assert.match(E.liaChuvaFala(false,true),/sem a Lâmina/);
 assert.equal(E.liaChuvaFala(true,false),null);
});
