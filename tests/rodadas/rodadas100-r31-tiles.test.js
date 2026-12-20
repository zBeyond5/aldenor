const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');
const s=fs.readFileSync('src/game/mundo/11-terreno-e-decoracao.js','utf8');
test('r31: arvore tem 36 silhuetas deterministicas por bioma',()=>{
  assert.match(s,/var lean = Math\.floor\(hash2\(x, y, 71\) \* 3\) - 1/);
  assert.match(s,/var accent = hash2\(x, y, 73\)/);
  assert.match(s,/hash2\(x, y, 79\) > 0\.5/);
  // distribuicao do hash real sobre grade 40x40: os 3 leans aparecem
  const src09=fs.readFileSync('src/game/mundo/09-canvas-e-camera.js','utf8');
  const hash=new Function(src09.match(/function hash\(x, y\) \{[\s\S]*?\n    \}/)[0]+';return hash;')();
  let mx=0,above=0;for(let y=0;y<40;y++)for(let x=0;x<40;x++){const v=hash(x,y);mx=Math.max(mx,v);if(v>0.5)above++;}
  assert.ok(mx>0.9,'hash alcanca o topo: '+mx);
  assert.ok(above>600&&above<1000,'metade acima de 0.5: '+above);
  const leans=new Set(),acc=new Set();
  for(let y=0;y<40;y++)for(let x=0;x<40;x++){
    leans.add(Math.floor(hash(x*3+71*97,y*5+71*57)*3)-1);
    acc.add(hash(x*3+73*97,y*5+73*57)>0.5);}
  assert.equal(leans.size,3);assert.equal(acc.size,2);
});
test('r31: grama de Pedraverde ganha terceiro tom e tufo esparso',()=>{
  assert.match(s,/hash2\(x >> 1, y >> 1, 61\) > 0\.82 \? "#5F7F58"/);
  assert.match(s,/hash2\(x, y, 63\) > 0\.68/);
});
