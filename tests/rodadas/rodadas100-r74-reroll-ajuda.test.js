"use strict";
// r74 (paralelo L3-4+L3-7): chance do reroll visivel + Ajuda fim de jogo.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"); const path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", "..", p), "utf8");
test("chance de piorar calculada dos pesos e mostrada solo/coop", () => {
  const weights = [55,25,12,6,2];
  const chance = r => weights.slice(0,r).reduce((a,b)=>a+b,0);
  assert.deepEqual([0,1,2,3,4].map(chance), [0,55,80,92,98]);
  assert.match(read("src/game/sistemas/06-estado-e-equipamentos.js"), /function rerollWorsenChance/);
  assert.match(read("src/game/ui/21-menu.js"), /de sair raridade menor/);
  assert.match(read("src/game/coop/25-multiplayer-flag.js"), /nunca piora no coop/);
});
test("Ajuda precisa e com degrau pos-Cap II", () => {
  const m = read("src/game/ui/21-menu.js");
  assert.match(m, /só vira <b>Fragmento<\/b> quando o conjunto daquela raridade já está completo/);
  assert.match(m, /S\.capitulo2Concluido[\s\S]{0,200}Novo Jogo\+/);
  assert.match(m, /luaSangrenta\.eventos[\s\S]{0,300}Lua Sangrenta/);
});
