// r84 (playtest item 4): tempos de carga/telegraph maiores.
// Antes: windup 170ms, curva 34 ticks, delay inimigo 380ms,
// liberação 900ms. Depois: 300ms, 50 ticks, 520ms, 1150ms.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"); const path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", "..", p), "utf8");
test("windup 340ms player+mob, impacto no contato", () => {
  const s = read("src/game/arte/08-efeitos-e-acessibilidade.js");
  assert.match(s, /WINDUP_MS = 340, ENEMY_DELAY_MS = 560/);
  assert.match(s, /heroImpactAt = FX\.lastHeroAnimAt \+ WINDUP_MS \+ 80/);
  assert.match(s, /enemyImpactAt = now \+ delay \+ WINDUP_MS \+ 80/);
  assert.match(s, /t < 20.*antecipação 333 ms/);
  assert.match(s, /pAnim\.t >= 50/); assert.match(s, /eAnim\.t >= 50/);
});
test("reduzir movimento não paga o tempo novo; aperto fora da transição", () => {
  assert.match(read("src/game/combate/18-turnos-e-desfechos.js"),
    /prefReduceMotion \? 250 : 1150/);
  assert.match(read("src/game/mundo/14-loop-e-desempenho.js"), /!FX\.transition/);
  assert.match(read("src/game/arte/08-efeitos-e-acessibilidade.js"),
    /if \(prefReduceMotion\) \{ b\.pLunge = 0; FX\.heroImpactAt = 0; return; \}/);
});
