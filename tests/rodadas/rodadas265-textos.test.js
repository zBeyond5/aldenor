import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
test('r265: nomes proprios no Diario',()=>{
 const s=readFileSync(new URL('../../src/game/ui/21-menu.js',import.meta.url),'utf8');
 assert.doesNotMatch(s,/cerimônia de eldrin|fragmentos do amanhecer/);
});
