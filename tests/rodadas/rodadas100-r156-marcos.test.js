const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const c=fs.readFileSync('src/game/mundo/12-cenario-e-personagens.js','utf8'),m=fs.readFileSync('src/game/ui/19-loja-objetivos-e-minimapa.js','utf8');
test('r156 torre do Farol desenhada na escada',()=>{assert.match(c,/drawFarolTower\(px, py\)/);assert.match(c,/function drawFarolTower/);});
test('r156 telhado fonte unica mundo=minimapa, casa meio assinatura',()=>{
 assert.match(c,/var roof = h\.roof;/); assert.doesNotMatch(c,/ROOF_COLORS/);
 assert.match(m,/g\.fillStyle = hs\.roof/); assert.match(c,/janela redonda \+ trepadeira/);});
