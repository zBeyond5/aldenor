const test=require('node:test');const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
test('r255: economia primeira hora estavel, sem arbitragem',()=>{
 const out=execFileSync('node',['tools/simulacoes/sim-economia.mjs','5000'],{encoding:'utf8'});
 assert.match(out,/arbitragem compra→venda: nenhuma/);
 const gold=Number(out.match(/ouro acumulado \(inicial 20\): ([\d.]+)/)[1]);
 assert.ok(gold>80&&gold<110,`ouro ${gold}`);
});
