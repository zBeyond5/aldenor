const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const fx=fs.readFileSync('src/game/arte/08-efeitos-e-acessibilidade.js','utf8');
const css=fs.readFileSync('src/styles/07-motion-e-materiais.css','utf8');
const hud=fs.readFileSync('src/styles/09-hud.css','utf8');
test('462-463 ambiente sem heranca e rotulo na cor do evento',()=>{
 assert.match(fx,/e\.color = null; e\.small = 0/);assert.match(fx,/pi<10/);
 assert.match(fx,/color: c, big: strong/);assert.match(fx,/n\.big \? 11 : 10/);});
test('464-466 dialogo mapa painel hierarquia',()=>{
 assert.match(hud,/translateY\(8px\)/);assert.match(hud,/ald-pop 240ms[^}]*50ms backwards/);
 assert.match(fs.readFileSync('src/game/ui/19-loja-objetivos-e-minimapa.js','utf8'),/tick % 66/);
 assert.match(css,/ald-fxshine/);assert.match(css,/\.fxshine\.fxweak/);
 assert.match(fs.readFileSync('src/game/ui/23-acoes-e-controles.js','utf8'),/panelFx\(tcor, null, !desbloqueou\)/);});
test('467-469 festival titulo timing mundo',()=>{
 assert.match(fs.readFileSync('src/game/mundo/13-renderizacao-das-cenas.js','utf8'),/ci2 < 16/);
 assert.match(fs.readFileSync('src/title/02-titulo-cena.js','utf8'),/t \* 0\.09/);
 assert.match(fx,/ringfx: 580, riser: 880/);assert.match(fx,/leaves: 980/);});
