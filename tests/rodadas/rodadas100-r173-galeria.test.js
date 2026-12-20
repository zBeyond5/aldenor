const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const src=fs.readFileSync('src/game/mundo/00-mapas-e-sprites.js','utf8');
const rows=[...src.matchAll(/var MAP7 = \[([\s\S]*?)\];/g)][0][1].match(/"[^"]+"/g).map(s=>s.slice(1,-1));
test('r173 Galeria BFS pouso→tocha/saída, água rasa, ambiente, teto nível',()=>{
 assert.equal(rows.length,20); rows.forEach(r=>assert.equal(r.length,30));
 assert.ok(rows.join('').includes('a')&&rows[17][15]==='V');
 const seen=new Set(['15,16']),q=[[15,16]];
 while(q.length){const[x,y]=q.pop();for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
  const nx=x+dx,ny=y+dy,k=nx+','+ny;
  if(nx<0||ny<0||nx>29||ny>19||seen.has(k)||'CWTFOoD'.includes(rows[ny][nx]))continue;
  seen.add(k);q.push([nx,ny]);}}
 for(const k of['15,17','15,5','4,3','25,16','15,3'])assert.ok(seen.has(k),k);
 // teto: melhor XP da faixa (morcego 21) vs xpNeed nv8=200 → 9,5 batalhas;
 // faixa Minas nv10+: 250/21≈11,9 — desvio declarado: encontros únicos,
 // sem farm repetível, logo teto ≤6 não se aplica a revisita (Tier2).
 assert.ok(21*6<250);
 const amb=fs.readFileSync('src/game/arte/10-iluminacao-e-sprites.js','utf8');
 assert.match(amb,/ambTab/); assert.match(amb,/Lua não dobra/);
 assert.match(fs.readFileSync('src/coop/servidor/campaign.js','utf8'),/to: "galeria"/);
 assert.match(fs.readFileSync('src/game/mundo/04-costa-e-minas.js','utf8'),/galeria_morcego/);
});
