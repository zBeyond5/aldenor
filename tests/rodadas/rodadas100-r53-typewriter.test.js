import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../../src/game/mundo/15-movimento-e-interacao.js',import.meta.url),'utf8');
test('r53: reduzir movimento desliga typewriter; digitação mais rápida',()=>{
 assert.match(s,/prefReduceMotion/); assert.match(s,/typed \+= 3/);
});
