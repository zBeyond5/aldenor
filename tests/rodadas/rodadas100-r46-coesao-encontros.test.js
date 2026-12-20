import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const solo=readFileSync(new URL('../../src/game/mundo/15-movimento-e-interacao.js',import.meta.url),'utf8');
const coop=readFileSync(new URL('../../src/coop/servidor/room.js',import.meta.url),'utf8');
test('r46: tabela de encontros coop igual à solo (só a taxa é metade)',()=>{
 for(const frag of ['r < 0.3 ? "slime" : r < 0.55 ? "goblin" : r < 0.8 ? "wolf"',
                    'r < 0.45 ? "slime" : r < 0.82 ? "goblin"'])
  { assert.ok(solo.includes(frag),'solo '+frag); assert.ok(coop.includes(frag),'coop '+frag); }
 assert.match(coop,/player\.level >= 2 \? "skeleton" : "goblin"/);
 assert.match(coop,/luaTaxaEncontroOf\(luaEclipseOf/); // r187 metade solo, eclipse denso
});
