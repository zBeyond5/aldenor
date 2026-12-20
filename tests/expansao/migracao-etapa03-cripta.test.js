"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", "..", f), "utf8");
const art = read("src/game/arte/10b-art-assets.js");
const terreno = read("src/game/mundo/11-terreno-e-decoracao.js");
const cenario = read("src/game/mundo/12-cenario-e-personagens.js");
const cenas = read("src/game/mundo/13-renderizacao-das-cenas.js");

test("etapa3 cripta: tile proprio, chao x parede, sem quadriculacao", () => {
  const cripta = art.slice(art.indexOf("function artProCriptaTile"),
    art.indexOf("function artProMarcoCripta"));
  assert.match(cripta, /PAREDE carvao-violeta, valor baixo/);
  assert.match(cripta, /PISO de pedra funeraria: valor medio/);
  assert.match(cripta, /pilar interno do mapa: coluna assentada/);
  assert.match(cripta, /fora\) \{ artProPx\(px, py, 16, 16, "#232028"\)/);
  assert.doesNotMatch(cripta, /fillRect\(px, py \+ 7, 16, 1\)/); // sem junta
  assert.match(terreno, /artProCriptaTile\(x, y, t, M\)/);
});

test("etapa3 componentes preservados: tapete ate o boss e cia", () => {
  const cripta = art.slice(art.indexOf("function artProCriptaTile"),
    art.indexOf("function artProMarcoCripta"));
  assert.match(cripta, /TAPETE vinho continuo da escada ATE O BOSS/);
  assert.match(cripta, /x === 15 && y >= 3 && y <= 17/);
  assert.match(cripta, /sarcofago do modelo no mesmo lugar/);
  assert.match(cripta, /velas do modelo no mesmo lugar/);
  assert.match(cripta, /ossos raros/);
  assert.match(cripta, /isTorchTile\(x, y\)/);
  assert.match(cripta, /escada de saida: luz do dia/);
  assert.match(cripta, /estrado do trono/);
});

test("etapa3 marcos semanticos + bau, so no pro", () => {
  for (const kind of ["sarcofago", "estatua", "grade", "velas", "tapete"])
    assert.match(art, new RegExp(`k === "${kind}"`), kind);
  assert.match(art, /function artProCryptChest/);
  assert.match(cenario, /artProMarcoCripta\(mk, px, py\)/);
  assert.match(cenario, /artProCryptChest\(S\.cryptChestOpen, px, py\)/);
});

test("etapa3 VFX tocha/vela/runa por horario, Lua carmesim", () => {
  assert.match(terreno, /cripta pro \(etapa 3\): chama viva/);
  assert.match(terreno, /faisca ~0,9s/);
  assert.match(terreno, /runa do trono: pulso contido, carmesim na Lua/);
  assert.match(terreno, /drawGlow\(px \+ 8, py \+ 6, 15/);
});

test("etapa3 arena cripta pro sem grade, baseline intacta", () => {
  assert.match(cenas, /Arena da Cripta B Pro \(etapa 3\)/);
  assert.match(cenas, /nichos laterais com sarcofago de efigie/);
  assert.match(cenas, /key \+= ":" \+/); // cache por artMode
  assert.match(cenas, /criptaPro/);
  // baseline continua com parede de pedra e tapete do modelo
  assert.match(cenas, /battleStoneWall\("#35324A"/);
  assert.match(cenas, /battleCarpet\(210, 320\)/);
});
