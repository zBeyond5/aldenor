import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
test('r268: sem plural com parenteses na UI',()=>{
 for(const f of ['21-menu.js','05-grafo-e-dialogos.js','18-turnos-e-desfechos.js']){
  const s=readFileSync(new URL('../src/game/'+f,import.meta.url),'utf8');
  assert.doesNotMatch(s,/missão\(ões\)|concluída\(s\)|poção\(ões\)|Fragmento\(s\)|vitória\(s\)|dia\(s\)/,f);
 }
});
