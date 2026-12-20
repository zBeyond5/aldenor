import test from 'node:test'; import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process'; import fs from 'node:fs';
test('r22: auditoria de mapas — 5 mapas, todos os alvos alcançáveis',()=>{
 const out=execFileSync('node',['tools/auditoria/auditoria-mapas.mjs'],{encoding:'utf8'});
 assert.match(out,/OK: 5 mapas, \d+ alvos/);
 assert.match(out,/0 tiles órfãos/);
 for(const m of ['vila','cripta','costa','minas','coração'])
  assert.match(out,new RegExp(m+'\\): \\d+/\\d+ tiles alcançáveis'));
});
test('r22: validação do grafo modela o teleporte da escada do farol',()=>{
 const s=fs.readFileSync('src/game/mundo/05-grafo-e-dialogos.js','utf8');
 assert.match(s,/bfsTiles\(MAP3, 26, 6\)/);
 assert.match(s,/Topo do farol inalcançável/);
});
