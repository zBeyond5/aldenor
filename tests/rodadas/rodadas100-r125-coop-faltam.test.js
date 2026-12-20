const test=require("node:test"),assert=require("node:assert"),fs=require("node:fs");
test("r125 coop diz quanto falta e compara ao equipar (L28-1/A2 125)",()=>{
  const s=fs.readFileSync("src/game/coop/25-multiplayer-flag.js","utf8");
  assert.doesNotMatch(s,/"sem ouro"|"sem fragmentos"/);
  assert.ok((s.match(/faltam "/g)||[]).length>=4);
  assert.match(s,/vs equipado/);
});
