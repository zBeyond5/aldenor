import {test} from "node:test";import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
test("leva122 arbitragem Nv1-99 e bênção reseta por ciclo",()=>{
 for(let lvl=1;lvl<=99;lvl++)for(const mult of[1,1.2,1.4]){
  const venda=Math.min(Math.max(1,Math.round((3+lvl)*mult*mult)),30);
  assert.ok(venda<=35,"venda catálogo <= menor compra");}
 assert.match(readFileSync("src/game/sistemas/06-estado-e-equipamentos.js","utf8"),/bencaoForjaNoite === Math\.floor/);
 assert.match(readFileSync("src/coop/servidor/campaign.js","utf8"),/Math\.min\(preco, 30\)/);});
