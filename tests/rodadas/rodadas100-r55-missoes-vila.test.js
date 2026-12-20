import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../../src/game/ui/19-loja-objetivos-e-minimapa.js',import.meta.url),'utf8');
test('r55: linha secundária avisa missões da vila não aceitas no preparo',()=>{
 assert.match(s,/Missões na vila:/); assert.match(s,/S\.quests\[q3\.id\] === "none"/);
});
