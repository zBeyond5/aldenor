const test=require("node:test"),assert=require("node:assert"),fs=require("node:fs");
test("r118 pronta manda no objetivo em qualquer mapa (L29-1)",()=>{
  const s=fs.readFileSync("src/game/ui/19-loja-objetivos-e-minimapa.js","utf8");
  assert.match(s,/entregue a Maren/); assert.match(s,/entregue a Brann/);
  assert.match(s,/if \(side && !side\.ready && S\.mapId !== "vila"\) side = null/);
});
test("r118 diário chip pronta e ordenado (L29-2/4)",()=>{
  const s=fs.readFileSync("src/game/ui/21-menu.js","utf8");
  assert.ok((s.match(/Pronta para entregar/g)||[]).length>=3);
  assert.match(s,/chip\.ready/);
});
