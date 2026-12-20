import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const menu=readFileSync(new URL('../../src/game/combate/02-missoes-classes-e-combate.js',import.meta.url),'utf8');
const panel=readFileSync(new URL('../../src/game/ui/20-painel-e-hud.js',import.meta.url),'utf8');
test('r43: descrição da assinatura conta o status que ela aplica',()=>{
 assert.match(menu,/atordoa por 1 turno/); assert.match(menu,/causa lentidão/);
 assert.match(menu,/aplica veneno/); assert.match(menu,/Restaura até 18 de HP/);
 assert.match(panel,/aria-label="' \+\s*sigSk\.name \+ ": " \+ sigSk\.desc/);
});
