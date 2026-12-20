import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const menu=readFileSync(new URL('../../src/game/ui/21-menu.js',import.meta.url),'utf8');
const endgame=readFileSync(new URL('../../src/shared/regras/endgame.js',import.meta.url),'utf8');
test('r274: mochila cheia usa RESTORATIVE_CAP definido',()=>{
 assert.ok(!menu.includes('restorative_cap'));
 assert.ok(menu.includes('RESTORATIVE_CAP'));
});
test('r275: sub-aba ativa anuncia aria-current',()=>{
 assert.match(menu,/subtab-btn[\s\S]{0,220}aria-current/);
});
test('r276: epilogo sem plural entre parenteses',()=>{
 assert.ok(!endgame.includes('derrota(s)')&&!endgame.includes('fuga(s)'));
});
test('r273: custo de fragmentos so com fragmentos',()=>{
 assert.match(menu,/S\.fragments > 0[\s\S]{0,80}Fragmentos: 3 rerolam/);
});
