const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const a=fs.readFileSync('src/game/arte/10-render-de-luz.js','utf8'),b=fs.readFileSync('src/game/arte/10-iluminacao-e-sprites.js','utf8');
test('r154 Costa com fontes fixas, nenhum mapa []',()=>{
 assert.doesNotMatch(a,/\[COSTA_MAP_ID\]: \[\]/); assert.match(a,/\[COSTA_MAP_ID\]: costa/);
 assert.ok((a.match(/add\(costa,/g)||[]).length>=5);});
test('r154 legado checa mapId da Costa antes das casas',()=>{
 assert.ok(b.indexOf('S.mapId === COSTA_MAP_ID')<b.indexOf('HOUSES.forEach'));});
