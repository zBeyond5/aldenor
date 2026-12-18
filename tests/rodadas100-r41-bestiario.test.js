import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../src/game/21-menu.js',import.meta.url),'utf8');
test('r41: Bestiário em ordem de progressão, habitat nos não vistos',()=>{
 const base=s.indexOf('Object.keys(ENEMIES).sort');
 const tier2=s.indexOf('Costa do Naufrágio e Minas de Brasa');
 assert.ok(base>0 && tier2>base,'Cap I antes de Costa/Minas');
 assert.match(s,/BEST_HABITAT = \{ slime: "Arredores de Pedraverde"/);
 assert.match(s,/golem_sangue: "Lua Sangrenta"/);
 assert.match(s,/Pedraverde, Cripta e Lua Sangrenta/);
 assert.match(s,/Costa do Naufrágio e Minas de Brasa/);
});
