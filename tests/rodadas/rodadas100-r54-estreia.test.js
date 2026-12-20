import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../../src/game/mundo/15-movimento-e-interacao.js',import.meta.url),'utf8');
test('r54: primeira batalha garantida até o 12º passo de grama',()=>{
 assert.match(s,/S\.kills === 0/); assert.match(s,/_gramaEstreia >= 12/);
});
