"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const art = fs.readFileSync(path.join(__dirname, "..", "..",
  "src/game/arte/10b-art-assets.js"), "utf8");
const cena = fs.readFileSync(path.join(__dirname, "..", "..",
  "src/game/mundo/12-cenario-e-personagens.js"), "utf8");

test("sombra: silhueta real projetada, nao elipse", () => {
  assert.match(art, /function artProjectedShadow/);
  assert.match(art, /setTransform\(sc, 0, -f\.kx \* sc, -f\.ky \* sc/);
  assert.match(art, /source-in/); /* alfa do asset vira a sombra */
  assert.match(art, /destination-in/); /* fade por distancia */
  assert.match(art, /artShadowCache/); /* cache por asset/direcao */
  const proj = art.slice(art.indexOf("function artProjectedShadow"),
    art.indexOf("function artDrawProjected"));
  assert.doesNotMatch(proj, /ellipse/);
});

test("sombra: casa, arvore e personagem usam a silhueta", () => {
  assert.match(art, /artFrameShadow\(hname/);
  assert.match(art, /artFrameShadow\(tname/);
  assert.match(cena, /artCanvasShadow\(spriteCanvas\(npcMap/);
  assert.match(cena, /artCanvasShadow\(spr, cx \+ sway, footY\)/);
  /* cache estatico nao congela sombra de outro horario nem corta */
  assert.match(cena, /":remaster:" \+ artProTime\(\)/);
});
