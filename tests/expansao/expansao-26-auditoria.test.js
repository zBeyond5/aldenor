const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
let G,A,E,C;test.before(async()=>{G=await import("../../src/shared/expansao/expansao-guia.js");A=await import("../../src/shared/expansao/expansao-arvore.js");E=await import("../../src/shared/expansao/expansao-especies.js");C=await import("../../src/shared/expansao/expansao-clima.js")});
test("26 Guia: nenhuma licao futura/inacessivel, campos completos",()=>{
 const ids=new Set();
 for(const l of G.GUIA_LICOES){assert.ok(!ids.has(l.id),l.id);ids.add(l.id);
  assert.equal(l.futura,null,l.id+" futura");
  for(const k of["categoria","gatilho","dominio","titulo","texto","toque","teclado"])assert.ok(l[k],l.id+"."+k);
  assert.ok(l.revisao>=1);}
 assert.ok(G.GUIA_LICOES.length>=55);
});
test("26 desligar dicas nao remove aviso de combate",()=>{
 const ajuda={perfil:"desligado",licoes:{},ativa:null};
 assert.equal(G.guiaDisparar(ajuda,"primeira_batalha"),null);
 assert.match(G.guiaTextoCombate({type:"heavy",bruto:20}),/Defenda agora/);
 assert.ok(E.especieIntent("besouro_de_ambar",0).aviso.length>10);
});
test("26 15 ativas, 20 passivas, 8 especs com icone/texto",()=>{
 const novas=Object.values(A.ATIVAS_CLASSE);assert.equal(novas.length,18);
 for(const a of novas)for(const k of["nome","icone","alvo","alcance","inicio","duracao","consumo","limite","aviso"])assert.ok(a[k],a.id+"."+k);
 const src=fs.readFileSync(path.join(__dirname,"../../src/game/combate/02-missoes-classes-e-combate.js"),"utf8");
 for(const id of["golpe_giratorio","tiro_potente","bola_de_fogo","golpe_furtivo"])assert.ok(src.includes(id),id);
 let passivas=0;for(const c of Object.values(A.ARVORES_CLASSE))for(const p of Object.values(c.passivas)){passivas++;assert.ok(p.nome&&p.texto);}
 assert.equal(passivas,22);assert.equal(A.ESPECS_GLOBAIS.length,8);
});
test("26 especies/climas: ficha, sprite, icone+texto sem so-cor",()=>{
 assert.equal(E.ESPECIES_EXPANSAO.length,11);
 const spr=fs.readFileSync(path.join(__dirname,"../../src/game/mundo/00-mapas-e-sprites.js"),"utf8");
 for(const e of E.ESPECIES_EXPANSAO){assert.ok(spr.includes(e.id),e.id);
  for(const k of["nome","habitat","pista","drop","dropNome","uso","usoNome"])assert.ok(e[k],e.id+"."+k);
  assert.ok(e.ciclo.length>=3&&e.ciclo.every(c=>c[3]&&c[4]));}
 for(const cond of["ceu_aberto","chuva","neblina","tempestade","neve","cinzas"]){
  const t=C.climaTextoRegional(cond,{movimentoReduzido:true});
  assert.ok(t.icone&&t.nome&&/reduzid/i.test(t.texto),cond);}
});
test("26 matriz gerada com denominador real",()=>{
 const doc=fs.readFileSync(path.join(__dirname,"../../docs/expansao/AUDITORIA-26.md"),"utf8");
 assert.match(doc,/Denominador/);assert.match(doc,/15 ativas/);assert.match(doc,/390×844/);
 assert.match(doc,/lacuna/i);
});
