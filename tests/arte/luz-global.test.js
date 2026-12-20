"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const art = fs.readFileSync(path.join(__dirname, "..", "..",
  "src/game/arte/10b-art-assets.js"), "utf8");
const spr = fs.readFileSync(path.join(__dirname, "..", "..",
  "src/game/arte/10-iluminacao-e-sprites.js"), "utf8");

function luzEm(phaseName, x, y) {
  const sandbox = {
    console, URLSearchParams, Promise, Image: class {},
    TILE: 16, COLS: 30, ROWS: 20, S: { mapId: "vila" },
    HOUSES: [], prefReduceMotion: false,
    hash2: () => 0.5, lowQuality: () => false,
    rectVisible: () => true, drawGroundShadow: () => {},
    TILE_LAYER: {}, STATIC_ENTS: {},
    CAM: { rx: 0, ry: 0, viewW: 180, viewH: 120 },
    ctx: { save() {}, restore() {}, drawImage() {}, fillRect() {},
      beginPath() {}, ellipse() {}, fill() {} },
    fetch: () => Promise.reject(new Error("sem rede")),
    phase: () => phaseName, luaStatus: () => ({ ativa: false }),
    LIGHT_PROFILES: { janela: { radius: 30 }, tocha: { radius: 44 } },
    PIXEL_LIGHT_SOURCES: { vila: [
      { id: "janela", x: 100, y: 100, strength: 0.8, gate: "night" },
      { id: "tocha", x: 300, y: 100, strength: 0.96 }] },
    window: { location: { search: "?art=pro-remaster&v=b" },
      localStorage: { getItem: () => null, setItem() {} } },
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(art + ";globalThis.__luz = artGlobalLightAt;" +
    "globalThis.__cfg = ART_LIGHT_GLOBAL;", sandbox);
  return { luz: sandbox.__luz(x, y), cfg: sandbox.__cfg };
}

test("luz global: fonte local perto domina direcao e esquenta cor", () => {
  const longe = luzEm("Noite", 0, 300).luz;
  const perto = luzEm("Noite", 88, 100).luz; /* a oeste da janela */
  assert.ok(perto.local > longe.local);
  assert.ok(perto.fontes >= 1);
  assert.ok(perto.dx > 0, "reflexo aponta p/ a janela (leste)");
  assert.ok(perto.shadowX < 0, "sombra cai oposta a fonte");
  const [r, , b] = perto.cor.split(",").map(Number);
  assert.ok(r > b, "cor mista quente perto da janela");
});

test("luz global: sombra em gradiente, alpha contido, silhueta", () => {
  const { cfg } = luzEm("Dia", 0, 0);
  assert.ok(cfg.bandas >= 4, "varios tons de penumbra");
  assert.ok(cfg.sombraMax <= 0.35, "nao volta o bloco forte");
  assert.match(art, /artSoftShadow\(footX, footY, w, h \|\| w \* 1\.5\)/);
  assert.match(art, /artShadowFactors/);
  assert.match(spr, /artGlobalLightAt/);
  assert.match(spr, /spriteRim/);
});
