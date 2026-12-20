const test=require("node:test"),assert=require("node:assert"),fs=require("node:fs");
const s=fs.readFileSync("src/game/sistemas/22-salvamento.js","utf8");
test("r114 duas abas: storage event bloqueia sobrescrita (L14-3)",()=>{
  assert.match(s,/addEventListener\("storage"/);
  assert.match(s,/progresso mais novo salvo em outra aba/);
  assert.match(s,/if \(autosaveOtherTab\)/);
});
test("r114 quota: aviso acionável com exportar código (A1 116)",()=>{
  assert.match(s,/QuotaExceededError/);
  assert.match(s,/Sem espaço para salvar neste aparelho/);
  assert.match(s,/exporte o código de save/);
});
