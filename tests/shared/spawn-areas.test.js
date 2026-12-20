const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
let E; test.before(async()=>{E=await import("../../src/shared/expansao/expansao-especies.js")});
const MAPAS=["vila","cripta","costa_do_naufragio","interior_do_farol","minas_de_brasa","coracao_da_mina","galeria_inundada"];
// grades reais do jogo, para medir a proporcao de cada bolsao
function grades(){
 const src=fs.readFileSync("src/game/mundo/00-mapas-e-sprites.js","utf8"),out={};
 for(const [id,nome] of [["vila","MAP"],["cripta","MAP2"],["costa_do_naufragio","MAP3"],
  ["interior_do_farol","MAP6"],["minas_de_brasa","MAP4"],["coracao_da_mina","MAP5"],
  ["galeria_inundada","MAP7"]]){
  const m=src.match(new RegExp("var "+nome+" = \\[([\\s\\S]*?)\\];"));
  out[id]=[...m[1].matchAll(/"([^"]+)"/g)].map(r=>r[1]);
 }
 return out;
}
test("spawn: todo mapa tem area, taxa e pool lutavel",()=>{
 for(const m of MAPAS){const a=E.AREAS_SPAWN.find(a=>a.map===m);assert.ok(a,m);
  assert.ok(a.taxa>0&&a.taxa<=0.25,m);assert.ok(a.comuns.length>=3,m);assert.ok(a.tiles.length,m);}
});
test("spawn: bolsao pequeno na proporcao do matagal, nunca o mapa inteiro",()=>{
 const g=grades();
 for(const m of MAPAS){
  const rows=g[m];let n=0;
  for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++)
   if(E.spawnAreaDe(m,x,y,rows[y][x]))n++;
  // matagal de Pedraverde: 44 de 600 tiles (~7%); bolsao entre 25 e 60
  assert.ok(n>=25&&n<=60,m+" tem "+n+" tiles de spawn");
 }
});
test("spawn: area so no bolsao dela, resto do mapa e acampamento fora",()=>{
 assert.ok(E.spawnAreaDe("vila",6,6,"f"));assert.equal(E.spawnAreaDe("vila",14,13,"#"),null);
 assert.ok(E.spawnAreaDe("cripta",4,10,"c"));assert.ok(E.spawnAreaDe("cripta",25,10,"c"));
 assert.equal(E.spawnAreaDe("cripta",15,10,"c"),null); // eixo do tapete
 assert.equal(E.spawnAreaDe("cripta",15,3,"c"),null); // Rei Esqueleto
 assert.ok(E.spawnAreaDe("costa_do_naufragio",15,10,"d"));
 assert.ok(E.spawnAreaDe("costa_do_naufragio",24,3,"r"));
 assert.equal(E.spawnAreaDe("costa_do_naufragio",4,15,"s"),null); // acampamento
 assert.equal(E.spawnAreaDe("costa_do_naufragio",24,14,"r"),null); // Maren
 assert.ok(E.spawnAreaDe("interior_do_farol",24,4,"r"));
 assert.ok(E.spawnAreaDe("interior_do_farol",4,15,"r"));
 assert.equal(E.spawnAreaDe("interior_do_farol",15,10,"r"),null); // meio do salao
 assert.equal(E.spawnAreaDe("interior_do_farol",15,17,"p"),null); // placa/saida
 assert.ok(E.spawnAreaDe("minas_de_brasa",20,10,"m"));
 assert.equal(E.spawnAreaDe("minas_de_brasa",3,15,"m"),null); // acampamento Brann
 assert.equal(E.spawnAreaDe("minas_de_brasa",12,10,"m"),null); // fora do bolsao
 assert.ok(E.spawnAreaDe("coracao_da_mina",15,9,"m"));
 assert.ok(E.spawnAreaDe("coracao_da_mina",26,14,"m"));
 assert.equal(E.spawnAreaDe("coracao_da_mina",15,15,"n"),null); // trilhos
 assert.ok(E.spawnAreaDe("galeria_inundada",11,8,"a"));
 assert.ok(E.spawnAreaDe("galeria_inundada",24,12,"a"));
 assert.equal(E.spawnAreaDe("galeria_inundada",11,12,"a"),null); // agua fora do bolsao
 assert.equal(E.spawnAreaDe("galeria_inundada",4,12,"m"),null); // piso seco
});
test("spawn: especie nova sai no matagal/area do clima dela",()=>{
 const ceu={atual:"ceu_aberto",janela:0};
 const v=E.spawnSorteio("vila",6,6,"f",ceu,0,0.1);
 assert.ok(["besouro_de_ambar","gaviao_do_meio_dia"].includes(v.key),v.key);
 const chuva=E.spawnSorteio("vila",6,6,"f",{atual:"chuva",janela:1},0,0.1);
 assert.equal(chuva.key,"ra_de_vidro");
 const neve=E.spawnSorteio("vila",6,6,"f",{atual:"ceu_aberto",janela:2},0,0.25);
 assert.ok(["lobo_de_geada","ibex_de_cristal"].includes(neve.key),neve.key);
 const neblina=E.spawnSorteio("costa_do_naufragio",15,10,"d",{janela:1},0,0.1);
 assert.ok(["cao_de_cerracao","mariposa_do_farol"].includes(neblina.key),neblina.key);
 const temp=E.spawnSorteio("costa_do_naufragio",15,10,"d",{janela:3},0,0.1);
 assert.ok(["caranguejo_para_raios","raia_de_vendaval"].includes(temp.key),temp.key);
 const cinzas=E.spawnSorteio("minas_de_brasa",20,10,"m",{janela:1},0,0.1);
 assert.ok(["salamandra_de_fuligem","corvo_da_forja"].includes(cinzas.key),cinzas.key);
 // fora da condicao, pool comum da regiao (tier2), nunca especie ausente
 const comum=E.spawnSorteio("costa_do_naufragio",15,10,"d",{janela:0},0,0.1);
 assert.equal(comum.tier,2);assert.ok(!E.ESPECIES_EXPANSAO.some(e=>e.id===comum.key));
});
test("spawn: taxa respeitada e fora do bolsao nunca sorteia",()=>{
 assert.equal(E.spawnSorteio("costa_do_naufragio",15,10,"d",{janela:1},0.99,0.1),null);
 assert.equal(E.spawnSorteio("costa_do_naufragio",4,15,"s",{janela:1},0,0.1),null);
 assert.equal(E.spawnSorteio("interior_do_farol",15,10,"r",{janela:1},0,0.1),null);
 assert.equal(E.spawnSorteio("cripta",15,10,"c",{janela:1},0,0.1),null);
 const g=grades();
 for(const m of MAPAS){ // um tile real de cada bolsao sorteia encontro
  const rows=g[m];let achou=null;
  outer:for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++)
   if(E.spawnAreaDe(m,x,y,rows[y][x])){achou=[x,y,rows[y][x]];break outer;}
  const r=E.spawnSorteio(m,achou[0],achou[1],achou[2],{atual:"ceu_aberto",janela:0},0,0.9);
  assert.ok(r&&r.key,m);}
});
test("spawn: cliente nao poe especie fisica nem bloqueia tile dela",()=>{
 const mov=fs.readFileSync("src/game/mundo/15-movimento-e-interacao.js","utf8");
 const cena=fs.readFileSync("src/game/mundo/12-cenario-e-personagens.js","utf8");
 assert.ok(!mov.includes("ESPECIES_EXPANSAO.some"),"bloqueio fisico");
 assert.ok(!cena.includes('add("especie"'),"entidade fisica");
 assert.ok(mov.includes("spawnSorteio"),"sorteio no passo");
 // Cripta: encontro legado tambem so dentro do bolsao
 assert.ok(mov.includes('spawnAreaDe("cripta", S.px, S.py, t)'),"cripta so no bolsao");
});
test("spawn: demarcacao pelo material da estrutura, sem mato na torre",()=>{
 const cena=fs.readFileSync("src/game/mundo/12-cenario-e-personagens.js","utf8");
 const arte=fs.readFileSync("src/game/arte/10b-art-assets.js","utf8");
 assert.ok(cena.includes("sh % 100 < 38"),"densidade sutil da marca");
 for(const m of ["vila","cripta","costa_do_naufragio","interior_do_farol","galeria_inundada"])
  assert.ok(cena.includes('e.ref === "'+m+'"'),"material "+m);
 // Farol tem ramo proprio (penas/poeira/teia) antes do ramo de alga
 const iFarol=cena.indexOf('e.ref === "interior_do_farol"');
 const iAlga=cena.indexOf('e.ref === "costa_do_naufragio"');
 assert.ok(iFarol>0&&iFarol<iAlga,"farol fora do ramo de alga");
 assert.ok(cena.slice(iFarol,iAlga).includes("#D8CFBB"),"penas do ninho");
 assert.ok(!cena.slice(iFarol,iAlga).includes("#5F7F6A"),"sem verde de mato na torre");
 assert.ok(arte.includes('terrain === "forest-floor" && artMode === "pro"'),
  "grama escura do matagal na B Pro");
});
