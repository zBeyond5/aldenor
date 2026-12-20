import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
test('r15: Golem HP 50 calibrado por simulação, fonte única solo/coop',()=>{
 const s=readFileSync(new URL('../../src/game/arte/01-animacoes-e-icones.js',import.meta.url),'utf8');
 assert.match(s,/golem_sangue: \{ name: "Golem de Sangue"[^}]*hp: 50,/);
 const sim=readFileSync(new URL('../../tools/simulacoes/sim-lua-estreia.mjs',import.meta.url),'utf8');
 assert.match(sim,/GHP\|\|50/);
});
