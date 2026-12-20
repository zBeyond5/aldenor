import test from 'node:test'; import assert from 'node:assert/strict'; import {execFileSync} from 'node:child_process';
test('r49: nenhuma função morta em src/game',()=>{
 const out=execFileSync('node',['tools/auditoria/auditoria-morto.mjs'],{encoding:'utf8'});
 assert.match(out,/nenhuma função\/classe morta/);
});
