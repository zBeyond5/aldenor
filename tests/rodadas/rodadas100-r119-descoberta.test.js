const test=require("node:test"),assert=require("node:assert"),fs=require("node:fs");
test("r119 props da Vila examináveis, rótulo=despacho (L30-3)",()=>{
  const a=fs.readFileSync("src/game/mundo/15-movimento-e-interacao.js","utf8");
  const b=fs.readFileSync("src/game/ui/24-tela-inicial-e-retrato.js","utf8");
  for(const k of ["well","sign","barrels","anvil","garden"]) assert.match(a,new RegExp(k+":"));
  assert.match(a,/villagePropAt\(f\)/); assert.match(b,/villagePropAt\(f\)/);
  assert.match(b,/Examinar " \+ PROP_TEXT/);
});
