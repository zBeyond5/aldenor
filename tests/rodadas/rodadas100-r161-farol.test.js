const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const src=fs.readFileSync('src/game/mundo/00-mapas-e-sprites.js','utf8');
const rows=[...src.matchAll(/var MAP6 = \[([\s\S]*?)\];/g)][0][1].match(/"[^"]+"/g).map(s=>s.slice(1,-1));
test('r161 MAP6 30x20 alcançável (BFS) do pouso à lanterna/placa/saída',()=>{
 assert.equal(rows.length,20); rows.forEach(r=>assert.equal(r.length,30));
 const seen=new Set(['15,17']),q=[[15,17]];
 while(q.length){const[x,y]=q.pop();for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
  const nx=x+dx,ny=y+dy,k=nx+','+ny;
  if(nx<0||ny<0||nx>29||ny>19||seen.has(k)||'CWT'.includes(rows[ny][nx]))continue;
  seen.add(k);q.push([nx,ny]);}}
 for(const k of['15,18','14,17','15,4','2,2','27,2','2,17','27,17'])assert.ok(seen.has(k),k);
 assert.ok(seen.size>350,'salão aberto: '+seen.size);
});
test('r161 gate geografia: porta/placa anunciadas, pouso ≤2, feixe soft',()=>{
 const d=fs.readFileSync('src/game/mundo/16-dialogos-da-costa-e-de-eldrin.js','utf8');
 assert.match(d,/porta_farol/); assert.match(d,/placa_farol/);
 assert.match(src,/porta do Farol Partido — interior/);
 assert.match(src,/saída para a Costa do Naufrágio/);
 const c=fs.readFileSync('src/game/mundo/12-cenario-e-personagens.js','utf8');
 assert.match(c,/feixe girando soft/); assert.match(c,/prefReduceMotion \? -0\.6/);
 const camp=fs.readFileSync('src/coop/servidor/campaign.js','utf8');
 assert.match(camp,/to: "farol"/); assert.match(camp,/farolId, to: "costa"/);
});
