const test=require("node:test"),assert=require("node:assert"),fs=require("node:fs");
const tpl=fs.readFileSync("src/index.template.html","utf8");
test("r111 tela de erro recuperável global",()=>{
  assert.match(tpl,/addEventListener\("error"/);
  assert.match(tpl,/unhandledrejection/);
  assert.match(tpl,/Recarregar o jogo/);
  assert.match(tpl,/progresso salvo neste aparelho está preservado/);
  assert.ok(tpl.indexOf("fatalError")<tpl.indexOf("{{GAME_JS}}"),"rede instalada antes do jogo");
});
test("r111 typecheck servidor no portão (L19-4)",()=>{
  const tc=JSON.parse(fs.readFileSync("tsconfig.server.json","utf8"));
  for(const f of ["src/coop/servidor/worker.js","src/coop/servidor/room.js","src/coop/servidor/campaign.js","src/coop/servidor/node-server.js"])
    assert.ok(tc.include.includes(f),f);
  assert.match(fs.readFileSync("tools/provas/regressao.mjs","utf8"),/typecheck:server/);
});
