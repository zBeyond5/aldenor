import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('playtest: intencao abreviada na cena, deck enxuto, sem circulo amarelo nem pular',()=>{
 const cena=read('src/game/mundo/13-renderizacao-das-cenas.js'), painel=read('src/game/ui/20-painel-e-hud.js');
 assert.match(cena,/function intentShortText/);
 assert.match(cena,/cadeados " \+ it\.carga\.restante/);
 assert.doesNotMatch(cena,/rgba\(242,192,99,0\.85\)/);
 assert.doesNotMatch(painel,/Pular animação/);
 assert.match(painel,/intent-line sr-only/);
 assert.doesNotMatch(painel,/intent\.extra/);
});
