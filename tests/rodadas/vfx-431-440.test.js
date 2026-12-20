const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync('src/game/'+(JSON.parse(fs.readFileSync('src/manifest.json','utf8')).game.find(e=>e.endsWith('/'+f))||f),'utf8');
test('431-435 agua tocha vegetacao passos',()=>{
 const fx=read('08-efeitos-e-acessibilidade.js');
 assert.match(fx,/ripple: 640, ember: 760, leaves: 980/);
 assert.match(fx,/function tileFx/);assert.match(fx,/function examineFx/);
 assert.match(read('12-cenario-e-personagens.js'),/432\/433/);
 assert.match(read('12-cenario-e-personagens.js'),/isTorchTile/);
 assert.match(read('15-movimento-e-interacao.js'),/434 esbarrar/);});
test('436-439 examinar bau portao lua',()=>{
 assert.match(read('15-movimento-e-interacao.js'),/436 examinar cripta/);
 assert.match(read('16-dialogos-da-costa-e-de-eldrin.js'),/437 bau casco/);
 assert.match(read('16-dialogos-da-costa-e-de-eldrin.js'),/437 bau mare/);
 assert.match(read('04-costa-e-minas.js'),/437 capataz/);
 assert.match(read('04-costa-e-minas.js'),/438 portao abre/);
 assert.match(read('04-costa-e-minas.js'),/433\/436 tocha galeria/);
 assert.match(read('06-estado-e-equipamentos.js'),/439 nascimento/);
 assert.match(read('06-estado-e-equipamentos.js'),/439 fim/);});
