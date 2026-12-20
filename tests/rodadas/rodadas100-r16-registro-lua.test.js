import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
test('r16: Registro da Lua no Bestiário, derivado sem campo novo de save',()=>{
 const s=readFileSync(new URL('../../src/game/ui/21-menu.js',import.meta.url),'utf8');
 assert.match(s,/Registro da Lua Sangrenta/);
 assert.match(s,/Peças da Lua: ' \+ luaN \+ '\/12/);
 assert.match(s,/luaStatusOf\(S\.luaSangrenta, clockNow\(\)\)/);
 assert.match(s,/data-icon="lua:' \+ a/);
});
