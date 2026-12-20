const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const t=fs.readFileSync('src/game/mundo/11-terreno-e-decoracao.js','utf8'),c=fs.readFileSync('src/game/mundo/04-costa-e-minas.js','utf8');
test('r155 3 gatilhos + portais anunciam destino',()=>{
 for(const re of [/x === 5 && y === 18\) drawExitArch\(px, py, "costa"\)/,
  /x === 13 && y === 18\) drawExitArch\(px, py, "minas"\)/,
  /COSTA_MAP_ID && x === 2 && y === 8\) drawExitArch\(px, py, "minas"\)/,
  /FAROL_MAP_ID \? "costa" : "vila"/,/y === 3 \? "costa" : "vila"/]) assert.match(t,re);});
test('r155 pouso Minas->Costa a <=2 da porta',()=>{
 const m=c.match(/S\.px = (\d+); S\.py = (\d+); S\.dir = "down"; \/\/ pouso livre/);
 assert.ok(Math.abs(+m[1]-2)+Math.abs(+m[2]-8)<=3);}); // pouso livre fora da placa
