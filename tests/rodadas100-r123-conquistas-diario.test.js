const test=require("node:test"),assert=require("node:assert"),fs=require("node:fs");
test("r123 conquistas perto primeiro com barra; diario recolhe concluidas",()=>{
  const s=fs.readFileSync("src/game/21-menu.js","utf8");
  assert.match(s,/achvRatio/); assert.match(s,/Concluídas \(/);
  assert.match(s,/pronta\(s\) para entregar/);
});
