const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync('src/game/'+(JSON.parse(fs.readFileSync('src/manifest.json','utf8')).game.find(e=>e.endsWith('/'+f))||f),'utf8');
const fx=read('08-efeitos-e-acessibilidade.js'),coop=read('25-multiplayer-flag.js');
test('411-412 coop caido marcador + resgate anel',()=>{
 assert.match(coop,/411 caído/);assert.match(coop,/412 fim do resgate/);
 assert.match(coop,/p\.hp > 0\) return/);});
test('413-414 morte por familia + projetil por elemento',()=>{
 assert.match(fx,/function deathFx/);assert.match(fx,/amorfo: "#7FB069"/);
 assert.match(fx,/var PROJ_FX/);for(const k of['gelo','luz','sombra','flecha'])
  assert.ok(fx.includes(k+':'),k);
 assert.match(read('18-turnos-e-desfechos.js'),/deathFx\(foe\.key/);
 assert.match(read('18-turnos-e-desfechos.js'),/spawnProjectile\(elemC/);});
test('415-419 porta forja loja clima titulo',()=>{
 assert.match(read('10-iluminacao-e-sprites.js'),/415 porta\/teleporte/);
 assert.match(read('10-iluminacao-e-sprites.js'),/region === "costa"/);
 assert.match(read('06-estado-e-equipamentos.js'),/REFORJADO!/);
 assert.match(read('19-loja-objetivos-e-minimapa.js'),/417 loja/);
 assert.match(fs.readFileSync('src/styles/07-motion-e-materiais.css','utf8'),
  /ald-toast-shine/);
 assert.match(fs.readFileSync('src/title/02-titulo-cena.js','utf8'),
  /function drawEmbers/);});
