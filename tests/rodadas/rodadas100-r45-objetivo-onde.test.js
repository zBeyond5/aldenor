import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../../src/game/ui/19-loja-objetivos-e-minimapa.js',import.meta.url),'utf8');
const d=readFileSync(new URL('../../src/game/ui/24-tela-inicial-e-retrato.js',import.meta.url),'utf8');
test('r45: detalhe do objetivo diz passos e direção',()=>{
 assert.match(s,/function objectiveWhere\(\)/);
 assert.match(s,/"nordeste"/); assert.match(s,/"sudoeste"/);
 assert.match(s,/outra região/); assert.match(s,/no local do objetivo/);
 assert.match(d,/objectiveText\(\) \+ " " \+ objectiveWhere\(\)/);
});
