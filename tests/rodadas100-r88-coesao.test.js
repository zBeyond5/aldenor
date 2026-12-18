// r88 coesão: foco do deck, a11y do card, plural de turnos, tempos.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"); const path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
test("foco entra na página nova; card dialog+progressbar+foco", () => {
  const s = read("src/game/20-painel-e-hud.js");
  assert.match(s, /firstDeckBtn\.focus/);
  assert.match(s, /role="dialog" aria-label="Resumo da batalha"/);
  assert.match(s, /role="progressbar"/);
  assert.match(s, /postCardFocusedRef/);
});
test("sem turno(s) em nenhum arquivo do jogo", () => {
  for (const f of fs.readdirSync(path.join(__dirname, "..", "src/game")))
    assert.ok(!read("src/game/" + f).includes("turno(s)"), f);
});
