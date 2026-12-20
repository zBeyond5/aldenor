import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../../src/game/ui/19-loja-objetivos-e-minimapa.js',import.meta.url),'utf8');
const h=readFileSync(new URL('../../src/game/ui/20-painel-e-hud.js',import.meta.url),'utf8');
test('r52: objetivo manda treinar até o nível 4 antes do Malachar',()=>{
 assert.match(s,/S\.lvl < 4/); assert.match(s,/Treine na floresta até o nível 4/);
 assert.match(h,/Prepare-se para Malachar/);
});
