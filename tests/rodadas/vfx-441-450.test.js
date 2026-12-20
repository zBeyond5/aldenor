const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const fx=fs.readFileSync('src/game/arte/08-efeitos-e-acessibilidade.js','utf8');
test('441-445 hierarquia anti-spam timing cor',()=>{
 assert.match(fx,/RR = e\.small \? 20 : 52/);
 assert.match(fx,/count: strong \? 12 : 5/);
 assert.match(fx,/FX\.celKey===ck&&cn-FX\.celAt<400/);
 assert.match(fx,/FX\.ambKey===ak&&an-FX\.ambAt<300/);
 assert.match(fx,/ringfx: 580, riser: 880/);
 assert.match(fx,/rgi % 5 \? cc/);});
test('446-449 rotulo painel titulo quieto',()=>{
 assert.match(fx,/"level" \? \(n\.big \? 11 : 10\) : n\.kind === "info" \? 9/);
 assert.match(fs.readFileSync('src/styles/07-motion-e-materiais.css','utf8'),/ald-fxshine 560ms/);
 assert.match(fs.readFileSync('src/title/02-titulo-cena.js','utf8'),/i < 14/);});
