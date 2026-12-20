const test=require("node:test"),assert=require("node:assert"),fs=require("node:fs");
test("r127 minimapa NPC por inicial e objetivo externo sinalizado",()=>{
  const s=fs.readFileSync("src/game/ui/19-loja-objetivos-e-minimapa.js","utf8");
  assert.match(s,/charAt\(0\)\.toUpperCase\(\)/);
  assert.match(s,/objetivo em outra região/);
});
