const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const art = fs.readFileSync("src/game/arte/10b-art-assets.js", "utf8");
const terr = fs.readFileSync("src/game/mundo/11-terreno-e-decoracao.js", "utf8");
test("sem quadriculacao: profundidade sem bevel/borda por tile", () => {
  const depth = art.slice(art.indexOf("function artProDepthTile"),
    art.indexOf("function artProSurfaceTile"));
  assert.ok(!depth.includes("laje/piso: bevel"));
  assert.ok(!depth.includes('artProPx(px, py, 2, 16'));
  assert.ok(depth.includes("borda real"));
});
test("superficie continua de pedra em todos biomas pro", () => {
  for (const m of ["cripta","minas_de_brasa","coracao_da_mina","galeria_inundada","interior_do_farol"])
    assert.ok(art.includes(m + ":"), m);
  assert.ok(terr.includes("artProSurfaceTile(mapId, x, y, t, M)"));
  assert.ok(art.includes("detalhe MACRO"));
});
