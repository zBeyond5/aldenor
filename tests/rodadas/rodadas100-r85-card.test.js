// r85 (playtest item 5): card pós-batalha.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"); const path = require("node:path");
const { readCss } = require('../support/css.js');
const read = p => fs.readFileSync(path.join(__dirname, "..", "..", p), "utf8");
test("card solo: drops, barra XP com %, Continuar dissolve", () => {
  const s = read("src/game/ui/20-painel-e-hud.js");
  assert.match(s, /post-xp-fill/); assert.match(s, /CONTINUAR/);
  assert.match(readCss(), /@keyframes post-xp-grow/);
  assert.match(read("src/game/ui/23-acoes-e-controles.js"), /post-card-out/);
  assert.match(read("src/game/combate/18-turnos-e-desfechos.js"), /postBattleCard = \{/);
});
test("coop individual pelo settled; fuga/derrota sem card", () => {
  const s = read("src/game/coop/25-multiplayer-flag.js");
  assert.match(s, /present\.outcome === "won"/);
  assert.match(s, /settled\.perPlayer\[coop\.playerId\]/);
  assert.doesNotMatch(read("src/game/combate/18-turnos-e-desfechos.js"),
    /fuga.*postBattleCard|postBattleCard.*fuga/);
});
