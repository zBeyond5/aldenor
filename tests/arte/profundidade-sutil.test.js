"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", "..", f), "utf8");
test("pro e camada sobre o modelo: base integral antes do veu", () => {
  const terr = read("src/game/mundo/11-terreno-e-decoracao.js");
  const i = terr.indexOf("CAMADA sobre o modelo");
  assert.ok(i > 0);
  const seg = terr.slice(i, i + 1600);
  assert.ok(seg.indexOf("drawTile(x, y, t, true)") <
            seg.indexOf("artProCostaTile(x, y, t, M)"));
  assert.ok(seg.indexOf("drawTile(x, y, t, true)") <
            seg.indexOf("artProSurfaceTile(mapId, x, y, t, M)"));
  assert.ok(seg.indexOf("drawTile(x, y, t, true)") <
            seg.indexOf("artProCriptaTile(x, y, t, M)"));
  assert.ok(seg.indexOf("drawTile(x, y, t, true)") <
            seg.indexOf("artProMinasTile(mapId, x, y, t, M)"));
  assert.ok(seg.indexOf("drawTile(x, y, t, true)") <
            seg.indexOf("artProGaleriaTile(x, y, t, M)"));
  // polish volta no pro, exceto Costa/Farol/Cripta/Minas/Coracao/
  // Galeria (etapas 2-4: redesenhava moldura/ovais sobre a composicao)
  assert.match(terr, /mapId === GALERIA_MAP_ID\)\) &&\s*\n\s*!\(mapId === "vila"/);
});
test("componentes restaurados: tapete, sarcofago, pilar, viga, arco", () => {
  const art = read("src/game/arte/10b-art-assets.js");
  for (const s of ["TAPETE violeta ate o trono", "sarcofago",
                   "pilar restaurado", "viga de suporte + lanterna",
                   "arcos de saida do modelo base", "arco do modelo preservado"])
    assert.ok(art.includes(s), s);
  // sem veu retangular de tile inteiro no detalhe de chao da vila
  const gd = art.slice(art.indexOf("function artProGroundDetail"),
                       art.indexOf("function artProHouseDetail"));
  assert.ok(!gd.includes("artProPx(px, py, 16, 16"));
});
test("gate de olho registrado nas rotas", () => {
  assert.match(read("AGENTS.md"), /Gate de olho/);
  assert.match(read("docs/handoff/skills/aldenor_visual_qa/SKILL.md"),
               /Gate de olho/);
});
