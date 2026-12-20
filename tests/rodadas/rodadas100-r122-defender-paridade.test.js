const test=require("node:test"),assert=require("node:assert"),fs=require("node:fs");
test("r122 guarda so cai com golpe ou expira na acao seguinte (L34-1)",()=>{
  const core=fs.readFileSync("src/shared/regras/combat.js","utf8");
  const clears=core.match(/s\.defending = false/g)||[];
  assert.equal(clears.length,4); // 2 inicios de acao + 2 golpes (cap1/cap2)
  const leg=fs.readFileSync("src/game/combate/18-turnos-e-desfechos.js","utf8");
  assert.equal((leg.match(/b\.heroDefending = false/g)||[]).length,2);
  const coop=fs.readFileSync("src/game/coop/25-multiplayer-flag.js","utf8");
  assert.match(coop,/metade do 1º golpe recebido/);
  assert.doesNotMatch(coop,/metade do dano nesta rodada/);
});
