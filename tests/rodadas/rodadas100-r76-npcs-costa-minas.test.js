"use strict";
// r76 (paralelo L3-8): sprites proprios Maren/Tomas/Lucia/Brann.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"); const path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", "..", p), "utf8");
test("4 sprites 16x16 distintos ligados no desenho", () => {
  const s = read("src/game/mundo/00-mapas-e-sprites.js");
  const grids = {};
  for (const n of ["MAREN_SPR","TOMAS_SPR","LUCIA_SPR","BRANN_SPR","VILLAGER"]) {
    const rows = [...s.match(new RegExp(n+" = \\[([\\s\\S]*?)\\];"))[1].matchAll(/"([^"]*)"/g)].map(m=>m[1]);
    assert.equal(rows.length, 16, n);
    assert.ok(rows.every(r=>r.length===16), n);
    grids[n] = rows.join("\n");
  }
  assert.equal(new Set(Object.values(grids)).size, 5);
  const d = read("src/game/mundo/12-cenario-e-personagens.js");
  for (const n of ["MAREN_SPR","TOMAS_SPR","LUCIA_SPR","BRANN_SPR"]) assert.match(d, new RegExp(n));
});
