"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const art = fs.readFileSync(path.join(__dirname, "..", "..",
  "src/game/arte/10b-art-assets.js"), "utf8");

function rigFor(phaseName, lua) {
  const sandbox = {
    console, URLSearchParams, Promise, Image: class {},
    TILE: 16, COLS: 30, ROWS: 20, S: { mapId: "vila" },
    HOUSES: [], prefReduceMotion: false,
    hash2: () => 0.5, lowQuality: () => false,
    rectVisible: () => true, drawGroundShadow: () => {},
    TILE_LAYER: {}, STATIC_ENTS: {},
    CAM: { rx: 0, ry: 0, viewW: 180, viewH: 120 },
    ctx: { save() {}, restore() {}, drawImage() {}, fillRect() {} },
    fetch: () => Promise.reject(new Error("sem rede")),
    phase: () => phaseName,
    luaStatus: () => ({ ativa: !!lua }),
    window: { location: { search: "?art=pro-remaster&v=b" },
      localStorage: { getItem: () => null, setItem() {} } },
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(art + ";globalThis.__rig = artLightRig;", sandbox);
  return sandbox.__rig();
}

test("luz: uma fonte de verdade por horario, sombra sincronizada", () => {
  const dia = rigFor("Dia"), tarde = rigFor("Entardecer"),
    noite = rigFor("Noite"), lua = rigFor("Noite", true);
  /* direcao: dia/entardecer sombra p/ SE-E, noite/Lua p/ SW */
  assert.ok(dia.shadowX > 0 && dia.shadowY > 0);
  assert.ok(tarde.shadowX > dia.shadowX, "entardecer alonga");
  assert.ok(tarde.len > dia.len && tarde.len > noite.len);
  assert.ok(noite.shadowX < 0 && lua.shadowX < 0);
  /* intensidade/cor distintas e coerentes */
  assert.ok(dia.inten > noite.inten);
  assert.notEqual(dia.cor, tarde.cor);
  assert.notEqual(noite.cor, lua.cor);
  for (const r of [dia, tarde, noite, lua]) {
    assert.equal(r.shadowX, r.sx * r.len);
    assert.equal(r.shadowY, r.sy * r.len);
    assert.ok(r.sombra > 0.3 && r.sombra < 0.6);
  }
  /* consumidores leem o mesmo rig: tile, casa, heroi */
  assert.ok((art.match(/artLightRig\(\)/g) || []).length >= 3);
});
