"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", "..", f), "utf8");
const art = read("src/game/arte/10b-art-assets.js");
const cenas = read("src/game/mundo/13-renderizacao-das-cenas.js");

function loadArt(search, stored) {
  const store = { "aldenor.art": stored ?? null };
  const sandbox = {
    console, URLSearchParams, Promise, Image: class {},
    TILE: 16, COLS: 30, ROWS: 20,
    S: { mapId: "vila", chestOpen: false },
    HOUSES: [], prefReduceMotion: false,
    hash2: (x, y, s) => ((x * 31 + y * 17 + s * 13) % 100) / 100,
    lowQuality: () => false,
    rectVisible: () => true, drawGroundShadow: () => {},
    TILE_LAYER: {}, STATIC_ENTS: {},
    CAM: { rx: 0, ry: 0, viewW: 180, viewH: 120 },
    ctx: { save() {}, restore() {}, drawImage() {}, fillRect() {} },
    fetch: () => Promise.reject(new Error("sem rede")),
    window: {
      location: { search },
      localStorage: {
        getItem: (k) => store[k] ?? null,
        setItem: (k, v) => { store[k] = v; },
      },
    },
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(art + `
    ;globalThis.__art = { artMode: () => artMode, tier: () => artRemasterTier,
      on: artRemasterOn, hi: artRemasterHi, parse: artParseRemaster,
      resolve: artResolveMode, setMode: artSetMode };`, sandbox);
  return { art: sandbox.__art, store };
}

test("v01 rota: pro-remaster herda B Pro, tier a/b/c, sem persistir", () => {
  for (const v of ["a", "b", "c"]) {
    const { art: a, store } = loadArt(`?art=pro-remaster&v=${v}`, "hybrid");
    assert.equal(a.artMode(), "pro"); /* autoridade B Pro */
    assert.equal(a.tier(), v);
    assert.equal(store["aldenor.art"], "hybrid",
      "prova nunca vira padrão nem sobrescreve o guardado");
  }
  const semV = loadArt("?art=pro-remaster", null);
  assert.equal(semV.art.tier(), "b");
  assert.equal(semV.store["aldenor.art"], null);
  assert.equal(loadArt("?art=pro-remaster&v=lixo").art.tier(), "b");
  assert.equal(loadArt("?art=pro").art.tier(), null);
  assert.equal(loadArt("").art.tier(), null);
  /* a = atual sem overlay; b liga; c = b + subpixel */
  assert.equal(loadArt("?art=pro-remaster&v=a").art.on(), false);
  assert.equal(loadArt("?art=pro-remaster&v=b").art.on(), true);
  assert.equal(loadArt("?art=pro-remaster&v=b").art.hi(), false);
  assert.equal(loadArt("?art=pro-remaster&v=c").art.hi(), true);
  assert.equal(loadArt("?art=pro").art.resolve("?art=pro-remaster", "hybrid"),
    "pro");
});

test("v01 cenas: hooks só nas 3 provas, componentes preservados", () => {
  assert.match(art, /function artRemasterFestival\(now\)/);
  assert.match(art, /function artRemasterCosta\(now\)/);
  assert.match(art, /function artRemasterDragon\(g, ex, ey, es\)/);
  assert.match(art, /function artRemasterArenaFloor\(b, g\)/);
  /* festival/costa entram pela camada B Pro existente */
  assert.match(art, /artRemasterFestival\(now\);/);
  assert.match(art, /artRemasterCosta\(now\);/);
  /* batalha: piso sob o dragão + overlay mascarado pela silhueta */
  assert.match(cenas, /artRemasterArenaFloor\(b, g\)/);
  assert.match(cenas, /artRemasterDragon\(g, ex, ey, es\)/);
  assert.match(art, /artRemasterMap\(REM_DRAGON_OVERLAY, REM_DRAGON_PAL, ex, ey, es, g\.spr\)/);
  /* visual-20 r20: piso de arena em toda batalha (tom por bioma),
     overlay do dragao segue exclusivo via dragonPro */
  assert.match(art, /tom por bioma/);
  assert.match(art, /!g\.dragonPro/);
  /* mapas pixel autorais, não primitivas como arte principal */
  for (const m of ["REM_FEST_LANTERNA", "REM_FEST_GUIRLANDA",
    "REM_FEST_TAPETE", "REM_COSTA_CONCHA", "REM_DRAGON_OVERLAY"])
    assert.ok(art.includes(m), m);
});

test("v01 camada não toca regra: sem escrita em S, sem RNG, sem rede", () => {
  const trecho = art.slice(art.indexOf("V01 pro-remaster: 3 cenas"),
    art.indexOf("function artDrawAtmosphere"));
  assert.ok(trecho.length > 4000);
  assert.doesNotMatch(trecho, /S\.\w+\s*=[^=]/);
  assert.doesNotMatch(trecho, /Math\.random/);
  assert.doesNotMatch(trecho, /localStorage|fetch\(/);
  /* nenhuma propagação: overlay não entra em tile/atlas/UI */
  assert.doesNotMatch(trecho, /AssetManager|SpriteRegistry/);
});
