const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const src=fs.readFileSync('src/game/mundo/00-mapas-e-sprites.js','utf8');
const rows=[...src.matchAll(/var MAP2 = \[([\s\S]*?)\];/g)][0][1].match(/"[^"]+"/g).map(s=>s.slice(1,-1));
const marcos=[...src.match(/var MARCOS_CRIPTA = \[([\s\S]*?)\];/)[1].matchAll(/x: (\d+), y: (\d+), kind: "(\w+)"/g)].map(m=>({x:+m[1],y:+m[2],kind:m[3]}));
test('r172 Cripta sonda ≤30%, quadrantes, janela 12 col, 15% intacto',()=>{
 const all=marcos.concat([{x:15,y:3},{x:15,y:2},{x:14,y:18}]);
 let walk=0,far=0;
 for(let y=0;y<20;y++)for(let x=0;x<30;x++){if('CWT'.includes(rows[y][x]))continue;walk++;
  if(all.every(m=>Math.abs(x-m.x)+Math.abs(y-m.y)>6))far++;}
 assert.ok(100*far/walk<=30,100*far/walk);
 for(const [x0,y0] of [[0,0],[15,0],[0,10],[15,10]])
  assert.ok(marcos.some(m=>m.x>=x0&&m.x<x0+15&&m.y>=y0&&m.y<y0+10),'quadrante '+x0+','+y0);
 for(let x=0;x+11<30;x++) assert.ok(all.some(m=>m.x>=x&&m.x<=x+11),'janela '+x);
 assert.ok(new Set(marcos.map(m=>m.kind)).size>=5);
 assert.match(fs.readFileSync('src/game/mundo/15-movimento-e-interacao.js','utf8'),/gameRng\("encounters"\) < 0\.15/);
});
