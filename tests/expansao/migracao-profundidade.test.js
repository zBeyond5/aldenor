"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", "..", f), "utf8");
test("profundidade pro: fundo/meio/primeiro plano + nevoa", () => {
  const art = read("src/game/arte/10b-art-assets.js");
  for (const fn of ["artProDepthTile", "artProDepthBackdrop",
    "artProDepthForeground", "artProCostaTile", "artProCostaPoint"])
    assert.match(art, new RegExp("function " + fn));
  assert.match(art, /artMode !== "pro"/);
  const scene = read("src/game/mundo/13-renderizacao-das-cenas.js");
  assert.match(scene, /artProDepthBackdrop\(now\)/);
  assert.match(scene, /artProDepthForeground\(now\)/);
});
test("costa reconstruida visual sem mudar grade", () => {
  const terr = read("src/game/mundo/11-terreno-e-decoracao.js");
  assert.match(terr, /artProCostaTile\(x, y, t, M\)/);
  assert.match(terr, /espuma estatica em crescente/);
  const ent = read("src/game/mundo/12-cenario-e-personagens.js");
  assert.match(ent, /artProCostaPoint\(e\.ref, px, py\)/);
});
