const test=require("node:test"),assert=require("node:assert"),fs=require("node:fs");
test("r115 mensagens 429/413 acionáveis servidor+cliente",()=>{
  for(const f of ["server/worker.js","server/node-server.js","src/game/25-multiplayer-flag.js"]){
    const s=fs.readFileSync(f,"utf8");
    assert.match(s,/Muitas tentativas seguidas\. Aguarde/,f);
    assert.match(s,/Pedido grande demais/,f);
    assert.doesNotMatch(s,/"muitas tentativas"|"payload grande"/,f);
  }
  assert.match(fs.readFileSync("server/worker.js","utf8"),/retry-after/);
});
