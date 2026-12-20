import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('playtest: intencao fonte funcional e cor por acao com marca',()=>{
 const cena=read('src/game/mundo/13-renderizacao-das-cenas.js');
 assert.match(cena,/attack:\{cor:"#FF7A6B"/);
 assert.match(cena,/defend:\{cor:"#5EA8FF",marca:"escudo"\}/);
 assert.match(cena,/heal:\{cor:"#6FE08A",marca:"cruz"\}/);
 assert.match(cena,/800 " \+ \(11\.5 \* fs2\) \+ "px 'Alegreya Sans'/);
 assert.match(cena,/Cinzel, 'Times New Roman', serif/); // nome do boss segue Cinzel
});
test('playtest: profundidade em todos os biomas de arena',()=>{
 const cena=read('src/game/mundo/13-renderizacao-das-cenas.js');
 assert.match(cena,/function battleDepth\(biome\)/);
 assert.equal((cena.match(/battleDepth\(biome\);/g)||[]).length,5) // etapa 7: farol pro troca a fileira de velas por clusters proprios;
 assert.match(cena,/velas em clusters junto as colunas, sem fileira/);
 for(const b of ['vila','floresta','costa','lago','minas','cripta','fortaleza','farol'])
   assert.ok(cena.includes('biome==="'+b+'"'),b);
 assert.match(cena,/m===3\) \{ \/\* brasas carmesim/);
});
