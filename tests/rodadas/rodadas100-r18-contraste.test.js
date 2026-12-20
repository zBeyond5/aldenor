import test from 'node:test'; import assert from 'node:assert/strict'; import {execFileSync} from 'node:child_process';
test('r18: contraste AA dos pares reais e nome Mítico presente',()=>{
 const out=execFileSync('node',['tools/auditoria/auditoria-contraste.mjs'],{encoding:'utf8'});
 assert.match(out,/pares de texto ≥4,5:1/);
 assert.match(out,/nome raridade 5/);
});
