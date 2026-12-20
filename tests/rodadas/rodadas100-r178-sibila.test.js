const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
test('r178 Sibila rumor anti-spoiler minimapa coop',()=>{
 assert.match(fs.readFileSync('src/game/mundo/00-mapas-e-sprites.js','utf8'),/Sibila, a cartógrafa/);
 const m=fs.readFileSync('src/game/ui/19-loja-objetivos-e-minimapa.js','utf8');
 assert.match(m,/rumorDisponivel/); assert.match(m,/S\.visitedMaps\[p\.map\]/);
 assert.match(fs.readFileSync('src/coop/servidor/campaign.js','utf8'),/rumor\.bought/);
 assert.match(fs.readFileSync('src/game/mundo/15-movimento-e-interacao.js','utf8'),/Rumor confirmado/);
});
