const test=require("node:test"),assert=require("node:assert"),fs=require("node:fs");
test("r112 aviso de build nova só com controller anterior",()=>{
  const tpl=fs.readFileSync("src/index.template.html","utf8");
  assert.match(tpl,/updatefound/); assert.match(tpl,/Nova versão do Aldenor/);
  assert.match(tpl,/hadController/);
});
test("r112 storage persistente pedido e estado visível (L18-1)",()=>{
  const s=fs.readFileSync("src/game/sistemas/22-salvamento.js","utf8");
  assert.match(s,/navigator\.storage\.persist\(\)/);
  assert.match(s,/Armazenamento protegido contra limpeza/);
  assert.match(s,/exporte o código de save/);
});
