const test=require("node:test"),assert=require("node:assert"),fs=require("node:fs");
test("r124 mochila ordena exibicao sem tocar save; delta com seta",()=>{
  const s=fs.readFileSync("src/game/ui/21-menu.js","utf8");
  assert.match(s,/S\.inventory\.slice\(\)\.sort/);
  assert.match(s,/b\.rarity - a\.rarity/); assert.match(s,/▲\+/); assert.match(s,/▼/);
});
