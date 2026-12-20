"use strict";
// r73 (paralelo L3-3): teto Lendario nas 3 superficies.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"); const path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", "..", p), "utf8");
test("solo, UI coop e servidor barram >=4", () => {
  assert.match(read("src/game/sistemas/06-estado-e-equipamentos.js"), /it\.rarity >= 4\) \{ S\.msg = "Este item já é Lendário/);
  assert.match(read("src/game/coop/25-multiplayer-flag.js"), /it\.rarity >= 4 \? "já é Lendário"/);
  assert.match(read("src/coop/servidor/campaign.js"), /it\.rarity >= 4\) return \{ error: "já é Lendário" \}/);
  assert.match(read("src/game/ui/21-menu.js"), /it\.rarity >= 4/);
});
