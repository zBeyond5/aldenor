const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const src=fs.readFileSync('src/game/mundo/00-mapas-e-sprites.js','utf8');
const rows=n=>[...src.matchAll(new RegExp('var '+n+' = \\[([\\s\\S]*?)\\];','g'))][0][1].match(/"[^"]+"/g).map(s=>s.slice(1,-1));
const marcos=n=>[...src.match(new RegExp('var '+n+' = \\[([\\s\\S]*?)\\];'))[1].matchAll(/x: (\d+), y: (\d+), kind: "(\w+)"/g)].map(m=>({x:+m[1],y:+m[2],kind:m[3]}));
function sonda(map,marks){const r=rows(map);let walk=0,far=0;
 for(let y=0;y<20;y++)for(let x=0;x<30;x++){if('CWTFOoD'.includes(r[y][x]))continue;walk++;
  if(marks.every(m=>Math.abs(x-m.x)+Math.abs(y-m.y)>6))far++;}
 return 100*far/walk;}
test('r171 sonda Minas ≤25% Coração ≤20%, câmara com marco único',()=>{
 const mm=marcos('MARCOS_MINAS'),mc=marcos('MARCOS_CORACAO');
 const existM=[[6,3],[5,15],[19,3],[3,15],[7,15]].map(([x,y])=>({x,y}));
 const existC=[[3,14],[14,14],[15,8],[27,17],[12,2],[16,2]].map(([x,y])=>({x,y}));
 assert.ok(sonda('MAP4',mm.concat(existM))<=25,sonda('MAP4',mm.concat(existM)));
 assert.ok(sonda('MAP5',mc.concat(existC))<=20,sonda('MAP5',mc.concat(existC)));
 for(const [a,b] of [[1,7],[9,15],[17,22],[24,28]])
  assert.ok(mm.some(m=>m.x>=a&&m.x<=b),'câmara '+a);
 assert.ok(new Set(mm.map(m=>m.kind)).size>=5);
 assert.match(src,/portão da Galeria Inundada — Minas profundas/);
 assert.match(fs.readFileSync('src/game/mundo/12-cenario-e-personagens.js','utf8'),/drawMarco/);
});
