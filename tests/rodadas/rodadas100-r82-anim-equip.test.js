// r82 (playtest item 2): animação com equipamentos.
// Antes: overlay de batalha sem pose (luvas/botas/anel/escudo
// estáticos sob o idle articulado), sem aura neon na batalha,
// flash só no corpo. Capturas r82-* revisadas (390x844).
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"); const path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", "..", p), "utf8");
test("batalha passa pose articulada ao overlay de equipamento", () => {
  const s = read("src/game/mundo/13-renderizacao-das-cenas.js");
  assert.match(s, /equipPose = idle \? \{ aL: idle\.backDx, aR: idle\.handDy/);
  assert.match(s, /drawEquipmentOverlay\(90 \+ \(b\.pLunge \|\| 0\), 298 \+ heroBob, 5, false,\s+equipPose, "side", heroSpr, false, null,/);
});
test("luva/anel da mão da arma seguem handDy; aura na batalha", () => {
  const s = read("src/game/mundo/12-cenario-e-personagens.js");
  assert.match(s, /typeof pose\.handDy === "number"/);
  assert.match(read("src/game/mundo/13-renderizacao-das-cenas.js"),
    /drawNeonAura\(90 \+ \(b\.pLunge \|\| 0\), 298 \+ heroBob, heroAuraRarity, false, 5\)/);
  assert.match(read("src/game/mundo/13-renderizacao-das-cenas.js"),
    /drawNeonAura\(90 \+ \(b\.pLunge \|\| 0\), 298 \+ heroBob, heroAuraRarity, true, 5\)/);
});
test("SpriteJuice por cima: squash antecipação + flash no equipamento", () => {
  const s = read("src/game/mundo/13-renderizacao-das-cenas.js");
  assert.match(s, /anticSquash/);
  assert.match(s, /equipPose, "side", heroSpr, true, null,/);
  assert.match(read("src/game/arte/01-animacoes-e-icones.js"), /backDx: backX - 2/);
});
