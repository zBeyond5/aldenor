import test from 'node:test'; import assert from 'node:assert/strict'; import {execFileSync} from 'node:child_process';
test('r19: ferramentas das rodadas existem e passam na sintaxe',()=>{
 for(const f of['tools/provas/captura.mjs','tools/simulacoes/sim-lua-estreia.mjs','tools/auditoria/auditoria-contraste.mjs'])
  execFileSync('node',['--check',f]);
});
