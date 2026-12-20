const assert=require('node:assert/strict');const test=require('node:test');const fs=require('node:fs');
test('MAP5 Coração: todo piso alcançável (portão D conta como passagem)',()=>{
 const src=fs.readFileSync('src/game/mundo/00-mapas-e-sprites.js','utf8');
 const block=src.match(/var MAP5 = \[(.*?)\];/s)[1];
 const rows=[...block.matchAll(/"([^"]+)"/g)].map(m=>m[1]);
 const solid=new Set(['T','W','C','F','o']);
 const walk=new Set();
 rows.forEach((r,y)=>[...r].forEach((c,x)=>{if(!solid.has(c))walk.add(x+','+y);}));
 const start='3,16'; const seen=new Set([start]); const stack=[start];
 while(stack.length){const[x,y]=stack.pop().split(',').map(Number);
  for(const n of[[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){const k=n.join(',');
   if(walk.has(k)&&!seen.has(k)){seen.add(k);stack.push(k);}}}
 const missing=[...walk].filter(k=>!seen.has(k));
 assert.deepEqual(missing,[],'tiles inalcançáveis: '+missing.join(' '));
});
