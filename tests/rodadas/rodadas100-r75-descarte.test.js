"use strict";
// r75 (paralelo L3-5+L3-9): descarte solo/coop + inventario coop legivel.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"); const path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", "..", p), "utf8");
test("solo descarta com confirmacao e protecao de equipado", () => {
  assert.match(read("src/game/sistemas/06-estado-e-equipamentos.js"), /function discardItem[\s\S]{0,300}desequipe antes de descartar/);
  assert.match(read("src/game/ui/21-menu.js"), /Confirmar descarte/);
  assert.match(read("src/game/ui/23-acoes-e-controles.js"), /discardConfirmId === did\) discardItem/);
});
test("coop: botao, dois toques, servidor protege equipado, rotulo legivel", () => {
  const m = read("src/game/coop/25-multiplayer-flag.js");
  assert.match(m, /"inventory\.discard"/);
  assert.match(m, /coop\.discardConfirmId !== entry\.payload\.itemId/);
  assert.match(m, /rarNome \+ " Nv "/);
  assert.match(m, /b\.rarity - a\.rarity/);
  assert.match(read("src/coop/servidor/campaign.js"), /desequipe antes de descartar/);
});
