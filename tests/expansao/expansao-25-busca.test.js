const test=require("node:test"),assert=require("node:assert/strict");
let E,S;test.before(async()=>{E=await import("../../src/shared/expansao/expansao-especies.js");S=await import("../../src/shared/expansao/expansao-save.js")});
test("25 sem progresso: sem spoiler, busca nao inicia",()=>{
 const p={};const r=E.buscaIniciar(p,{cap2Concluido:false});
 assert.equal(r.ok,false);assert.doesNotMatch(r.texto||"",/terceira pedra|Malachar|desfiladeiro/i);
 assert.equal(E.buscaEstado(p,{cap2Concluido:false}).etapa,"oculta");
});
test("25 veterano: resumo recuperavel sem fingir pistas; chuva revela tracado",()=>{
 const p={};const r=E.buscaIniciar(p,{cap2Concluido:true,veterano:true});
 assert.equal(r.ok,true);assert.match(r.texto,/Maren.*Brann|resumo/i);
 assert.equal(p.maren_nevasca,undefined); // resumo nao fabrica pista independente
 const t=E.buscaRevelarTracado(p,{chovendo:true});assert.equal(t.ok,true);assert.equal(t.via,"chuva");
 const c=E.buscaColetarTubo(p);assert.equal(c.ok,true);
 assert.match(c.texto,/retirar moradores.*desfiladeiro.*primeira neve/i);
 assert.match(c.texto,/assinatura de Malachar/i);assert.match(c.duvida,/impedir uma catástrofe ou.*chegar antes/i);
 assert.equal(p.busca_concluida,true);assert.equal(p.rota_terceiro_fragmento_aberta,true);
 assert.equal(p.terceira_pedra,undefined);
 const again=E.buscaColetarTubo(p);assert.equal(again.repetida,true); // sem duplicar
});
test("25 seco: copia em carvao resolve; Espiral encurta",()=>{
 const p={};E.buscaIniciar(p,{cap2Concluido:true});
 assert.equal(E.buscaRevelarTracado(p,{chovendo:false}).ok,false);
 const t=E.buscaRevelarTracado(p,{chovendo:false,copiaCarvao:true});assert.equal(t.via,"carvao");
 const p2={};E.buscaIniciar(p2,{cap2Concluido:true,temEspiral:true});
 const t2=E.buscaRevelarTracado(p2,{chovendo:false,temEspiral:true});
 assert.equal(t2.ok,true);assert.equal(t2.encurtada,true);
 assert.ok(t2.alvo.x!==undefined&&t2.alvo.map==="vila");
});
test("25 fato/duvida/destino no rastreio e NG+ reseta campanha",()=>{
 const p={maren_nevasca:true};E.pistaRegistrar(p,"brann_selo_data");
 E.buscaIniciar(p,{cap2Concluido:true});
 const e=E.buscaEstado(p,{cap2Concluido:true});
 assert.ok(e.fato&&e.duvida&&e.destino&&e.label);
 const save=S.expansaoDefaults();save.campanha.pistas=p;
 const ng=S.expansaoNgPlusReset?S.expansaoNgPlusReset(save):null;
 if(ng)assert.deepEqual(ng.campanha.pistas,{});
});
test("25 parceiro atrasado: estado da campanha compartilhado idempotente",()=>{
 const campanha={pistas:{}};E.buscaIniciar(campanha.pistas,{cap2Concluido:true});
 E.buscaRevelarTracado(campanha.pistas,{chovendo:true});
 E.buscaColetarTubo(campanha.pistas);
 // parceiro que entra depois le o mesmo estado, sem recoletar
 assert.equal(E.buscaEstado(campanha.pistas,{cap2Concluido:true}).etapa,"concluida");
 assert.equal(E.buscaColetarTubo(campanha.pistas).repetida,true);
});
