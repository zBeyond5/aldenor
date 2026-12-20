"use strict";
// r78 (paralelo L4-1): mar fora do mapa sem margem xadrez.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"); const path = require("node:path");
test("aguaVizinho trata fora do mapa da Costa como mar", () => {
  const s = fs.readFileSync(path.join(__dirname,"..","..","src/game/mundo/11-terreno-e-decoracao.js"),"utf8");
  assert.match(s, /function aguaVizinho[\s\S]{0,200}S\.mapId === COSTA_MAP_ID/);
  assert.doesNotMatch(s, /tileAt\(x[^)]*\) !== "W"/);
});
