const test=require("node:test"),assert=require("node:assert"),fs=require("node:fs");
test("r117 voltar fecha camada, Escape usa a mesma regra",()=>{
  const s=fs.readFileSync("src/game/ui/23-acoes-e-controles.js","utf8");
  assert.match(s,/function closeTopLayer\(\)/);
  assert.match(s,/addEventListener\("popstate"/);
  assert.match(s,/history\.pushState\(\{ aldenor: 1 \}/);
  assert.match(s,/e\.code === "Escape" && closeTopLayer\(\)/);
});
