import test from 'node:test'; import assert from 'node:assert/strict'; import {execFileSync} from 'node:child_process';
test('r264: sem identificador snake_case indefinido',()=>{
 assert.match(execFileSync('node',['tools/auditoria/auditoria-identificadores.mjs'],{encoding:'utf8'}),/OK/);
});
