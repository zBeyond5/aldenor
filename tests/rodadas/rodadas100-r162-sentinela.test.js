const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const maps=fs.readFileSync('src/game/mundo/00-mapas-e-sprites.js','utf8');
function grid(name){const m=maps.match(new RegExp('var '+name+' = \\[([\\s\\S]*?)\\];'));
 return m[1].match(/"[^"]*"/g).map(s=>s.slice(1,-1).replace(/" \+ "/g,''));}
test('r162 silhueta distinta (gate anti-recolor leva82) e grade 16x16',()=>{
 const s=grid('SENTINELA_FAROL'); assert.equal(s.length,16);
 s.forEach(r=>assert.equal(r.length,16,r));
 for(const other of['HARPIA','BRIGAO','AFOGADO','ARQUEIRO','RAINHA']){
  const o=grid(other); let diff=0;
  for(let y=0;y<16;y++)for(let x=0;x<16;x++)if((s[y][x]==='.')!==(o[y][x]==='.'))diff++;
  assert.ok(diff>40,other+' diff '+diff);}
});
test('r162 ficha/telegraph/drop existentes, sem item novo',()=>{
 const m=fs.readFileSync('src/game/combate/02-missoes-classes-e-combate.js','utf8');
 assert.match(m,/sentinela_do_farol.*hp: 68, atk: 15, def: 2/);
 assert.match(m,/feixe_do_farol/);
 const c=fs.readFileSync('src/game/mundo/04-costa-e-minas.js','utf8');
 assert.match(c,/farol_sentinela.*map: FAROL_MAP_ID, farol: true/);
 assert.match(c,/sentinela_do_farol:.*anel_da_mare.*manto_da_mare/);
});
