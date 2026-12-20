import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../../src/game/mundo/11-terreno-e-decoracao.js',import.meta.url),'utf8');
test('r44: fora da vila alterna copa/floresta/clareira, anel de borda intacto',()=>{
 assert.match(s,/bh < 0\.62 \? "T" : bh < 0\.85 \? "f" : "\."/);
 assert.match(s,/x === -1 \|\| y === -1 \|\| x === COLS \|\| y === ROWS/);
});
