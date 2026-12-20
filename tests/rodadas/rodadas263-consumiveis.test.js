import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
test('r263: limite de consumiveis usa constante definida',()=>{
 const s=readFileSync(new URL('../../src/game/ui/20-painel-e-hud.js',import.meta.url),'utf8');
 assert.doesNotMatch(s,/battle_consumable_limit/);
 assert.match(s,/consLeft \+ \"\/\" \+ BATTLE_CONSUMABLE_LIMIT/);
});
