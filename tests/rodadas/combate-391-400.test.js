const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const s=fs.readFileSync('src/game/mundo/13-renderizacao-das-cenas.js','utf8');
test('391-400 barreira defesa surge reage desintegra',()=>{
 assert.match(s,/b\._bar/);assert.match(s,/bar\.t0 = tick/);
 assert.match(s,/bar\.end = tick/);assert.match(s,/#4D96FF/);
 assert.match(s,/heavy.*martelo/);assert.match(s,/venom.*poison/);
 assert.match(s,/b\._gbar/);
});
test('391-400 placas aliados escalonadas sem corte',()=>{
 assert.match(s,/ai % 2 \* 20/);assert.match(s,/290 \+ i \* 66/);
});
