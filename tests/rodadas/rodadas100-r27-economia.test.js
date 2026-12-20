import test from 'node:test'; import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
test('r27: economia da primeira hora dentro do desenho, sem arbitragem',()=>{
 const out=execFileSync('node',['tools/simulacoes/sim-economia.mjs','5000'],{encoding:'utf8'});
 const battles=Number(out.match(/batalhas até nível 3: ([\d.]+)/)[1]);
 const gold=Number(out.match(/ouro acumulado \(inicial 20\): ([\d.]+)/)[1]);
 assert.ok(battles>4&&battles<9,'batalhas até nível 3: '+battles);
 // ouro até nível 3 + missões (65) paga espada+armadura (105) com folga
 assert.ok(gold+65>105,'ouro+missões: '+(gold+65));
 assert.match(out,/arbitragem compra→venda: nenhuma/);
});
